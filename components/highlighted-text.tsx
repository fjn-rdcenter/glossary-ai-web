import {splitBySearch} from "@/lib/search-match";

/** `text` with every occurrence of `search` marked. */
export function HighlightedText({text, search}: {text: string; search: string}) {
  return splitBySearch(text, search).map((part, index) =>
    part.isMatch ? (
      <mark className="rounded-[3px] bg-[#ffe08a] text-inherit" key={index}>
        {part.text}
      </mark>
    ) : (
      part.text
    ),
  );
}
