/** Finds the links in plain text. No React, so it can be exercised on its own. */

export type TextPart = { kind: "text"; text: string } | { kind: "link"; text: string; href: string };

// Stops at whitespace, quotes, angle brackets and full-width punctuation, none of which belong to a pasted URL.
const URL_PATTERN = /https?:\/\/[^\s<>"'`“”‘’「」『』【】（）、。，！？；：]+/gi;
const TRAILING_PUNCTUATION = /[.,;:!?…*_~]$/;
const CLOSING_BRACKETS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

function count(text: string, char: string): number {
  return text.split(char).length - 1;
}

/** Drops the punctuation of the sentence around a URL: a final stop, or a bracket that the URL does not open. */
function trimUrl(url: string): string {
  let trimmed = url;
  for (;;) {
    const last = trimmed.at(-1) ?? "";
    const opening = CLOSING_BRACKETS[last];
    const isLooseBracket = opening !== undefined && count(trimmed, last) > count(trimmed, opening);
    if (!isLooseBracket && !TRAILING_PUNCTUATION.test(trimmed)) return trimmed;
    trimmed = trimmed.slice(0, -1);
  }
}

function toHref(url: string): string | null {
  try {
    const parsed = new URL(url);
    const isWeb = parsed.protocol === "http:" || parsed.protocol === "https:";
    return isWeb && parsed.hostname ? parsed.href : null;
  } catch {
    return null;
  }
}

/** The text as it was written, cut into plain parts and http/https links. */
export function splitLinks(text: string): TextPart[] {
  const parts: TextPart[] = [];
  let position = 0;

  for (const match of text.matchAll(URL_PATTERN)) {
    const url = trimUrl(match[0]);
    const href = toHref(url);
    if (!href) continue;
    if (match.index > position) parts.push({ kind: "text", text: text.slice(position, match.index) });
    parts.push({ kind: "link", text: url, href });
    position = match.index + url.length;
  }

  if (position < text.length) parts.push({ kind: "text", text: text.slice(position) });
  return parts;
}
