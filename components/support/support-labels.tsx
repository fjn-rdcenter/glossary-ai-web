"use client";

import { Globe, Lock } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { useSupportAlias } from "@/hooks/use-support-alias";
import { formatRelativeTime } from "@/lib/notifications";
import type { SupportCategory, SupportStatus, SupportVisibility, SupportWriter } from "@/lib/support-types";

const BADGE = "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-bold leading-4";

const CATEGORY_TONES: Record<SupportCategory, string> = {
  bug: "bg-[#fff0ee] text-[#a5271d]",
  feature: "bg-[#eef4ff] text-[#3538cd]",
  other: "bg-[#f0eff3] text-[#5d5967]",
};

const STATUS_TONES: Record<SupportStatus, string> = {
  new: "bg-[#eee9fb] text-[#4a3696]",
  in_progress: "bg-[#fff5df] text-[#93430a]",
  resolved: "bg-[#e8f8ef] text-[#087443]",
  not_planned: "bg-[#f0eff3] text-[#5d5967]",
};

export function CategoryBadge({ category }: { category: SupportCategory }) {
  const t = useTranslations("SupportLabels");
  return <span className={`${BADGE} ${CATEGORY_TONES[category]}`}>{t(`category.${category}`)}</span>;
}

export function StatusBadge({ status }: { status: SupportStatus }) {
  const t = useTranslations("SupportLabels");
  return <span className={`${BADGE} ${STATUS_TONES[status]}`}>{t(`status.${status}`)}</span>;
}

export function VisibilityBadge({ visibility }: { visibility: SupportVisibility }) {
  const t = useTranslations("SupportLabels");
  const Icon = visibility === "private" ? Lock : Globe;
  return (
    <span className={`${BADGE} border border-[#d8d2e1] bg-white text-[#5f5968]`}>
      <Icon aria-hidden="true" className="size-3" />
      {t(`visibility.${visibility}`)}
    </span>
  );
}

/** The writer's name as the viewer may know it: an operator, and the writer, also see the name behind an alias. */
export function WriterName({ showAuthor = true, writer }: { showAuthor?: boolean; writer: SupportWriter }) {
  const t = useTranslations("SupportLabels");
  const aliasName = useSupportAlias();
  const name = writer.alias ? aliasName(writer.alias) : writer.name || t("deletedUser");

  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
      <span className="min-w-0 break-words font-bold text-[#21175c]">{name}</span>
      {writer.alias && writer.realName != null ? (
        <span className="font-medium text-[#5f5968]">
          <span className="sr-only">{t("realName")}: </span>({writer.realName || t("deletedUser")})
        </span>
      ) : null}
      {writer.isOperator ? <span className={`${BADGE} bg-[#21175c] text-white`}>{t("operator")}</span> : null}
      {writer.isAuthor && showAuthor ? <span className={`${BADGE} bg-[#fff1e8] text-[#a8420a]`}>{t("author")}</span> : null}
      {writer.isMe ? <span className={`${BADGE} bg-[#f0edf4] text-[#5f5968]`}>{t("me")}</span> : null}
    </span>
  );
}

/** "5 minutes ago", with the full date on hover. */
export function SupportTime({ iso, className }: { iso: string; className?: string }) {
  const locale = useLocale();
  const date = new Date(iso);
  const full = Number.isNaN(date.getTime())
    ? undefined
    : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);

  return (
    <time className={className} dateTime={iso} title={full}>
      {formatRelativeTime(iso, locale)}
    </time>
  );
}
