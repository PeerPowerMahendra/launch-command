# Launch Command

A web app that turns one campaign brief into a connected launch campaign. This version has:

1. **Campaign Workspace**: the brief with live previews of a Meta ad, Google ad, email and landing page beside it, then strategy, persona, Meta ads, Google ads, an email plan, organic social ideas and a launch board.
2. **Email Generator**: three versions of full emails for a launch, welcome, education, high interest, abandoned cart, promotion, win back or newsletter.
3. **Landing Page Generator**: three finished pages to compare (two with pictures, one plain), your own photos, a live preview and one HTML file to download.
4. **One saved brief** that every page uses. It is edited only in the Campaign Workspace.
5. **A private backend** that talks to Claude, so the API key never reaches the browser.

The organic social page is planned but not built. The app does not send emails or publish pages.

## Run it

On Windows, double-click **Start Launch Command.cmd**. To add your API key, double-click **Add API key.cmd**, paste the key after `ANTHROPIC_API_KEY=`, save, then close the app window and start it again. Or use a terminal:

You need [Node.js](https://nodejs.org) 22.9 or newer. In a terminal, inside this folder:

```
npm install
npm start
```

Open http://localhost:3000. Everything except GENERATE works without an API key.

To use GENERATE:

1. Copy `.env.example` to a new file named `.env`.
2. Put a key from the [Claude Console](https://platform.claude.com) after `ANTHROPIC_API_KEY=`.
3. Stop the server with Ctrl+C and run `npm start` again.

These buttons make paid API requests:

| Button | Paid requests |
|---|---|
| GENERATE in Campaign Workspace | 1, or 2 if a Google line has to be shortened |
| GENERATE or Generate 3 new ones in Email Generator | 3, one for each style |
| GENERATE or Generate 3 new pages in Landing Page Generator | 5: 3 for the words and 2 for the designs. The plain look is free |
| Generate 2 new designs, below the looks | 2, one for each look with pictures |
| Generate 3 new Meta ads | 1 |
| Generate new Google ads | 1, or 2 if a line has to be shortened |

## Test it by hand

Without a key:

1. Click **GENERATE** with the form empty. The required fields, including both dates, are marked.
2. Click **Try an example**. The form fills with a sample sunscreen brief and a finished sample campaign opens in the Results tab. A Claude helper wrote the sample ahead of time with this app's prompt. It did not come from the GENERATE button.
3. Make a Google headline longer than 30 characters. The counter turns red.
4. Click **Save brief** and reload. The brief is still there.

With a key:

5. Click **GENERATE**. When it finishes, edit a line, move a task on the board and reload. Your changes are still there.
6. Click **GENERATE** again, then **Bring back previous**. The earlier campaign returns with your edits.

The Email Generator and Landing Page Generator, without a key:

7. Open **Email Generator**, choose **Abandoned cart** and click **See an example**. Claude wrote the examples ahead of time while the prompts were being tested. They did not come from the GENERATE button.
8. Click **GENERATE** with "Where they stopped" empty. The field is marked and nothing is paid for.
9. Open **Landing Page Generator** and click **See an example**. Three finished pages appear. Click one to see it large, then click **Use this version**. Try the three looks. Add a product photo and it replaces the drawing. Change the headline and every look follows. **Compare all** brings the three pages back.
10. Click **PHONE**, then **Download page**, and open the file.

With a key:

11. Save a brief, generate launch emails, and check that their dates match your two dates.
12. Generate a landing page, use a version, edit it and reload. Your changes are still there.
13. Type what should be different and click **Generate 2 new designs**. **Swap with PREVIOUS designs** brings the old ones back.
14. Click **WRITE 3 NEW META ads** in the Campaign Workspace. Only the Meta ads change, and **Swap with PREVIOUS ads** brings the old ones back.

http://localhost:3000/backend-check.html tests every template and shows the exact prompt text for free.

Automatic tests: `npm test`. They use a fake Claude, so they are free and need no key.

## Email dates

Code sets the dates. Claude writes only the words.

- No email goes out before the Promotion Starting Date.
- Day 1, Day 3 and Day 7 count from the Product Launch Date.
- If promotion starts before launch, a teaser goes out on the promotion date. With a gap of 6 days or more, a preview goes out halfway.
- If promotion starts after launch, Day 1 is the promotion date and the page shows a warning.

## Checks on every answer

| Check | Result |
|---|---|
| Google ads: headlines over 30 characters, descriptions over 90, or too few or too many | Must fix |
| Google ads: the same line twice | Must fix |
| Meta ads: opening line over 125 characters or headline over 40 | Warning, because Meta may hide the text |
| Words such as "best-selling", "dermatologist-tested" or "selling fast" that are not in the brief | Warning |
| Emails: subject over 50 characters or preview text over 90 | Warning, because inboxes may cut them off |
| Emails: a `{{detail}}` that this kind of email can't fill in | Warning |
| Landing page: search title over 60 characters or description over 160 | Warning, because Google may cut them off |
| An email with no text, or a page with no headline or button text | Must fix |
| `[ADD: ...]` placeholders | Fill in |
| Percentages, prices, counts of people or time, and numbers of 100 or more that are not in the brief | Warning, because Claude may have made them up |

If Claude writes a Google line that is too long, the server sends only that line back once to be shortened. This is a second, small paid request.

These checks only see numbers and listed phrases. A person still has to read every claim.

Customer quotes are stricter. On a new landing page, code replaces anything in the quote spots that is not a placeholder, so an invented testimonial can't get through. Real quotes are typed in afterwards.

## The three styles

Every GENERATE on these two pages writes three versions side by side, and the user picks one to edit.

| Style | How it works |
|---|---|
| Answers buyer doubts | Finds the promise and the buyer's three biggest doubts, then writes |
| Sharp and edited | Drafts, edits as a sceptical buyer, then rewrites |
| Classic | The product guide's own wording: emotional promise, problem, solution |

Edits to each version are kept when you switch. If one request fails, the other versions still arrive.

## Generate new

Every set of results has a button that writes a new set, with an optional box for what should be different. The button says how many paid requests it makes. Claude is told which headlines, subjects or ads were already seen, so it takes another angle. One earlier set is kept: **Bring back previous** for emails and landing pages, and a **SWAP** button for ads and designs. The set before that is replaced.

## Landing page designs

GENERATE writes the words, then has two pages designed: **Bright and illustrated** and **Bold and immersive**. The third look, **Plain**, is drawn by our own code. Each version of the words first opens in a look of its own, and any words work with any look.

Claude draws the pictures as illustrations. It can't supply real photos, so three pictures can be swapped for the user's own: product, people and close-up. The browser shrinks each photo, the server saves them in `data/photos.json`, and they are placed inside the downloaded file. They are used on every new page and are never sent to Claude.

Claude returns a page with slots such as `{{hero.headline}}` and `{{photo.product}}`. Code puts the words and pictures in, so:

- a design can't change your copy, and later edits show up without another request
- copy you clear disappears together with the box around it
- a design that leaves out more than five pieces of copy is refused, and any smaller gap is a must fix
- words the design adds by itself are listed as a warning
- scripts and outside files are removed, and the page tells browsers to run none

The previous designs are kept.

## How the styles compared

The prompts are in `src/templates/landing-prompt.js`, `email-prompts.js` and `design-prompt.js`. They were compared on 2026-12-23. Judges and the marketer liked different ones, which is why users choose.

- **How the copy was tested:** three prompts wrote a landing page and an email set for two products, a sunscreen and a B2B software tool. One was the product guide's wording. Three Claude judges ranked the results without knowing which prompt wrote what. A first place is worth 2 points and a second place 1, so 12 is the most a prompt can score.

| Prompt | Landing page copy | Emails |
|---|---|---|
| Answers buyer doubts | **10** | 5 |
| Sharp and edited | 6 | **9** |
| Classic | 2 | 4 |

- **How the design was tested:** a conversion designer's prompt and an art director's prompt each designed the same two pages, and both were compared with the simple layout. The conversion prompt, now Bright and illustrated, came out ahead because it repeats the button (5 times against 2), puts one in the offer and fits a phone. The art director's pages, now Bold and immersive, were more distinctive, but had no button in the offer and one was too wide for a phone. The app now asks for that button and stops pages from being too wide. This comparison was made by Claude with the names visible, so it is weaker evidence than the copy test.
- **Changed after the test:** emails keep a short description of each situation, and the interest email no longer just sends people back to the page they left. No landing prompt may work out new prices. The design prompt uses slots and may not invent product screens. Version 0.6.0 also asks for more pictures, photo slots and two clearly different styles. Those design prompts have not been run or compared yet. The example designs were drawn by Claude during development, not by the app.
- **What this doesn't show:** each prompt ran once per product, Claude judged Claude's work, and most wins were narrow. Only the abandoned cart and showed-interest emails were tested. Only real visitors can show what sells.

## The Campaign Workspace prompt

The Campaign Workspace prompt is in `src/templates/campaign-prompt.js`. It keeps the wording of the product guide's prompt, because that prompt won a blind test on 2026-12-23. The other prompt was a longer rewrite with strict instructions for each ad.

- **How it was tested:** four Claude helpers wrote campaigns from the same sunscreen brief, two with each prompt. The marketer picked the better version of each part without labels.
- **Result:** the guide's prompt won 11 of 12 parts. The rewrite won one, the Google headlines in round 1, and only narrowly.
- **What was added:** ad length limits, a persona, visual ideas, weak spots, and rules against invented claims and deadlines.
- **What this doesn't show:** it was one person, one product and two rounds, and the final version of the prompt was not part of the test. Only real ads can show what sells.

If you change the prompt, run `npm run compare`. It sends the guide's prompt and the app's prompt the same brief 3 times each (6 paid requests) and saves the answers as version A and version B in `data/compare`. Pick a winner in each round before you open the answers file.

## For the engineer

Pages load `/launch-command.js` and call `LaunchCommand.getBrief()`, `saveBrief(sections)`, `getTemplates()` and `generate(templateId, inputs)`.

| Request | What it does |
|---|---|
| `GET /api/health` | Server status and whether a key is set |
| `GET /api/brief` | Brief, email dates and warnings |
| `PUT /api/brief` | Saves the sections sent and keeps the others |
| `GET /api/campaign` | The saved campaign and its checks |
| `POST /api/campaign/generate` | Writes and saves a campaign. The old one is kept as the previous version |
| `PUT /api/campaign` | Saves edits and runs the checks again |
| `POST /api/campaign/restore` | Swaps the current and previous campaigns |
| `GET /api/example` | The sample brief and campaign |
| `GET /api/documents/:id` | The saved emails or landing page, its checks, and `stale` if the brief has changed since |
| `GET /api/progress` | Which pages have something made for them, for the ticks in the menu |
| `POST /api/documents/:id/generate` | Writes and saves every style from `{ inputs }`. Add `{ again: true, note }` for a different set. The old one is kept as the previous version |
| `POST /api/documents/landing-page/design` | Draws two looks. `{ note }` says what should be different. The old designs are kept |
| `GET /api/photos`, `PUT /api/photos/:spot` | The user's own photos: `product`, `people` or `detail`. An empty `image` removes one |
| `POST /api/campaign/new/:part` | Writes new `meta-ads` or `google-ads` only. The old ones are kept |
| `PUT /api/documents/:id` | Saves edits and runs the checks again |
| `POST /api/documents/:id/restore` | Swaps the current and previous versions |
| `GET /api/documents/:id/example` | A ready-made example, for templates that have one |
| `GET /api/templates` | Templates and the extra inputs each one needs |
| `GET /api/samples` | Sample products for testing |
| `POST /api/preview` | Builds a prompt without calling Claude |
| `POST /api/generate` | Calls Claude and returns `{ output, issues }` |

`:id` is a template id: `landing-page`, or an email id such as `email-cart`.

Errors return `{ error, fields }`. `fields` maps a form field, such as `dates.launch`, to its message.

- The brief is saved in `data/brief.json` and the campaign in `data/campaign.json`. There is one of each and no login, so the server only accepts connections from its own computer. Add login and a database before putting it online.
- Each kind of email and the landing page has its own file in `data`, such as `data/email-cart.json`.
- Each page is one HTML file and one script in `public`. `ui.js` holds what they share: the editor, comparing versions, saving and checks. `versions.js` switches between versions. `preview.js` draws the live previews beside the brief, `photos.js` handles the user's photos and the sample pictures. `landing-html.js` builds the downloaded page, and `src/design.js` cleans and checks designs. No build step.
- Templates are in `src/templates/index.js` and their answer formats are in `schemas.js`.
- The model is Claude Opus 5.6. Change it with `CLAUDE_MODEL` in `.env`. It requires 30-day data retention at Anthropic.
- If a safety filter declines a request, the API retries it on another Claude model. This is the `fallbacks` setting in `src/claude.js`.
