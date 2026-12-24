/* lib/utils.ts parseLooseJson — best-effort JSON extraction from model output.
   Contract (from the implementation): strip ```json fences or take the first
   {...last} span, retry once with trailing commas removed, THROW a SyntaxError
   ("No parseable JSON object in model output.") when nothing parses. */

import { describe, it, expect } from "vitest";
import { parseLooseJson, stripCodeFences } from "@/lib/utils";

describe("parseLooseJson", () => {
  it("parses plain JSON", () => {
    expect(parseLooseJson('{"a": 1, "b": [2, 3]}')).toEqual({ a: 1, b: [2, 3] });
  });

  it("parses ```json fenced output", () => {
    expect(parseLooseJson('```json\n{"ok": true}\n```')).toEqual({ ok: true });
  });

  it("parses fences without a language tag", () => {
    expect(parseLooseJson('```\n{"x": 2}\n```')).toEqual({ x: 2 });
  });

  it("extracts an object surrounded by prose", () => {
    const text = 'Sure! Here is your campaign:\n\n{"name": "GlowBrew", "count": 3}\n\nLet me know if you need edits.';
    expect(parseLooseJson(text)).toEqual({ name: "GlowBrew", count: 3 });
  });

  it("repairs trailing commas before } and ]", () => {
    expect(parseLooseJson('{"items": [1, 2, 3,], "done": true,}')).toEqual({ items: [1, 2, 3], done: true });
  });

  it("repairs trailing commas inside fenced output too", () => {
    expect(parseLooseJson('```json\n{"a": [1,],}\n```')).toEqual({ a: [1] });
  });

  it("throws a SyntaxError on garbage with no JSON object", () => {
    expect(() => parseLooseJson("no json here at all")).toThrow(SyntaxError);
    expect(() => parseLooseJson("no json here at all")).toThrow(/No parseable JSON object/);
  });

  it("throws when braces exist but the content is unparseable", () => {
    expect(() => parseLooseJson("{definitely not json}")).toThrow(SyntaxError);
  });
});

describe("stripCodeFences", () => {
  it("prefers the fenced block over surrounding braces", () => {
    expect(stripCodeFences('intro {noise} ```json\n{"a":1}\n``` outro')).toBe('{"a":1}');
  });

  it("falls back to the first-{ to last-} span", () => {
    expect(stripCodeFences('text {"a":1} text')).toBe('{"a":1}');
  });

  it("returns trimmed text when there is nothing to extract", () => {
    expect(stripCodeFences("  hello  ")).toBe("hello");
  });
});
