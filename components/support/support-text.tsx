import { splitLinks } from "@/lib/support-text";
import { textLink } from "./support-styles";

/** What a user wrote, as plain text: line breaks are kept and web addresses become links. */
export function SupportText({ text, className = "" }: { text: string; className?: string }) {
  return (
    <p className={`whitespace-pre-wrap break-words text-[14px] leading-6 text-[#2a2633] [overflow-wrap:anywhere] ${className}`}>
      {splitLinks(text).map((part, index) =>
        part.kind === "link" ? (
          <a className={textLink} href={part.href} key={index} rel="noopener noreferrer" target="_blank">
            {part.text}
          </a>
        ) : (
          part.text
        ),
      )}
    </p>
  );
}
