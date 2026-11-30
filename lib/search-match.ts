/**
 * Splits text into the parts that match a search and the parts that do not, for highlighting.
 *
 * Matching follows the API's glossary search (`immutable_unaccent` + `ILIKE`): case and accents are ignored, so
 * "thuat ngu" matches "Thuật ngữ". It only decides what to highlight; the API decides what is found.
 */
export type TextPart = {text: string; isMatch: boolean};

// Latin and Vietnamese accents. Japanese voicing marks are outside this range, so か does not match が.
const ACCENTS = /[̀-ͯ]/g;

function fold(text: string) {
  // đ has no decomposed form, so it is replaced by hand. NFC puts back what NFD split but ACCENTS kept.
  return text.normalize("NFD").replace(ACCENTS, "").normalize("NFC").toLowerCase().replace(/đ/g, "d");
}

export function splitBySearch(text: string, search: string): TextPart[] {
  const needle = fold(search.trim());

  // Folding changes lengths, so remember which part of the original each folded unit came from.
  let folded = "";
  const origins: Array<{start: number; end: number}> = [];
  let offset = 0;
  for (const character of text) {
    const end = offset + character.length;
    const units = fold(character);
    if (units.length === 0) {
      // A separate accent mark (decomposed text) belongs to the letter before it.
      const previous = origins[origins.length - 1];
      if (previous) previous.end = end;
    }
    for (let index = 0; index < units.length; index += 1) origins.push({start: offset, end});
    folded += units;
    offset = end;
  }

  const parts: TextPart[] = [];
  let copied = 0;
  for (let at = needle ? folded.indexOf(needle) : -1; at >= 0; at = folded.indexOf(needle, at + needle.length)) {
    const {start} = origins[at];
    const {end} = origins[at + needle.length - 1];
    if (start > copied) parts.push({text: text.slice(copied, start), isMatch: false});
    parts.push({text: text.slice(start, end), isMatch: true});
    copied = end;
  }
  if (copied < text.length) parts.push({text: text.slice(copied), isMatch: false});

  return parts;
}
