// The only file that talks to Claude. The SDK reads ANTHROPIC_API_KEY from the
// server's environment, so the key never passes through browser code.
import Anthropic, { AnthropicError } from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { AppError } from './errors.js';

const STOP_MESSAGES = {
  max_tokens: 'The answer was too long and got cut off. Shorten the inputs and try again.',
  schema_enforcement_failed: 'Claude sent an answer in the wrong format. Please try again.',
  refusal: 'Claude declined this request. Check the brief for anything sensitive and try again.',
};

export function createClaude({ model, apiKey = process.env.ANTHROPIC_API_KEY, baseURL }) {
  const configured = Boolean(apiKey);
  const client = configured ? new Anthropic({ apiKey, baseURL }) : null;

  async function generate({ system, prompt, schema, effort = 'medium', maxTokens = 20000 }) {
    if (!client) {
      throw new AppError(503, 'No API key is set on the server. Add it to the .env file, then restart.');
    }
    const format = betaZodOutputFormat(schema);
    let response;
    try {
      // Streaming keeps the connection busy, so a long answer can't time out. We read it only
      // when it is complete, and we parse it below, after checking that it wasn't cut off.
      const stream = client.beta.messages.stream({
        model,
        max_tokens: maxTokens,
        output_config: { effort, format: { type: format.type, schema: format.schema } },
        // If a safety filter wrongly declines a request, retry on another Claude model.
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        system,
        messages: [{ role: 'user', content: prompt }],
      });
      response = await stream.finalMessage();
    } catch (error) {
      throw toAppError(error);
    }

    if (response.stop_reason !== 'end_turn') {
      throw new AppError(
        502,
        STOP_MESSAGES[response.stop_reason] ?? 'Claude did not finish the answer. Please try again.',
      );
    }
    const text = response.content.findLast((block) => block.type === 'text')?.text ?? '';
    try {
      return { output: format.parse(text), model: response.model };
    } catch (error) {
      if (error instanceof SyntaxError || error instanceof AnthropicError) {
        throw new AppError(502, 'Claude sent an answer in the wrong format. Please try again.');
      }
      throw error;
    }
  }

  return { configured, model, generate };
}

function toAppError(error) {
  if (error instanceof Anthropic.AuthenticationError || error instanceof Anthropic.PermissionDeniedError) {
    return new AppError(502, 'The API key on the server was rejected. Check the .env file.');
  }
  if (error instanceof Anthropic.RateLimitError) {
    return new AppError(503, 'Claude is receiving too many requests. Wait a minute and try again.');
  }
  if (error instanceof Anthropic.APIConnectionError) {
    return new AppError(502, 'The server could not reach Claude. Check its internet connection.');
  }
  if (error instanceof Anthropic.APIError) {
    // Details go to the server log only.
    console.error(`Claude API error ${error.status}: ${error.message}`);
    return new AppError(502, 'Claude returned an error. The server log has the details.');
  }
  return error;
}
