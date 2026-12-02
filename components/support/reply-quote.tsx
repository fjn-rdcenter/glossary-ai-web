"use client";

import { X } from "lucide-react";
import { useTranslations } from "next-intl";
import type { SupportQuote } from "@/lib/support-types";
import { WriterName } from "./support-labels";

const FRAME = "border-l-[3px] border-[#c9bfda] bg-[#f7f5f9] py-1.5 pl-3 pr-2 text-left text-[12px] leading-5";

/** What a reply answers: a short excerpt that leads back to it. */
export function ReplyQuote({ onJump, quote }: { onJump: (replyId: string) => void; quote: SupportQuote }) {
  const t = useTranslations("SupportPost");

  return (
    <button
      className={`${FRAME} mt-2 block w-full rounded-r-[5px] transition-colors hover:bg-[#fff1e8] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21175c]`}
      onClick={() => onJump(quote.replyId)}
      title={t("jumpToQuoted")}
      type="button"
    >
      <span className="sr-only">{t("jumpToQuoted")}: </span>
      {quote.writer ? <WriterName writer={quote.writer} /> : null}
      <span className="line-clamp-2 text-[#5f5968] [overflow-wrap:anywhere]">
        {quote.excerpt === null ? <em>{t("deleted")}</em> : quote.excerpt || t("imageOnly")}
      </span>
    </button>
  );
}

/** The quote a reply being written will carry. */
export function DraftQuote({ excerpt, onRemove, writer }: { excerpt: string; onRemove: () => void; writer: SupportQuote["writer"] }) {
  const t = useTranslations("SupportPost");

  return (
    <div className={`${FRAME} mb-2.5 flex items-start gap-2 rounded-r-[5px]`}>
      <div className="min-w-0 flex-1">
        <span className="sr-only">{t("quoting")} </span>
        {writer ? <WriterName writer={writer} /> : null}
        <p className="line-clamp-2 text-[#5f5968] [overflow-wrap:anywhere]">{excerpt || t("imageOnly")}</p>
      </div>
      <button
        aria-label={t("removeQuote")}
        className="grid size-7 shrink-0 place-items-center rounded-full text-[#5f5968] hover:bg-[#e9e4f0] hover:text-[#21175c] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21175c]"
        onClick={onRemove}
        title={t("removeQuote")}
        type="button"
      >
        <X aria-hidden="true" className="size-3.5" />
      </button>
    </div>
  );
}
