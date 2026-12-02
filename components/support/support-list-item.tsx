"use client";

import { MessageSquare, ThumbsUp, UserCheck } from "lucide-react";
import { useTranslations } from "next-intl";
import { HighlightedText } from "@/components/highlighted-text";
import { Link } from "@/i18n/routing";
import { supportPostPath } from "@/lib/support-report";
import type { SupportPostSummary } from "@/lib/support-types";
import { CategoryBadge, StatusBadge, SupportTime, VisibilityBadge, WriterName } from "./support-labels";

/** A post in the list. The title's link covers the whole row. */
export function SupportListItem({
  post,
  search,
  showHandler,
}: {
  post: SupportPostSummary;
  search: string;
  showHandler: boolean;
}) {
  const t = useTranslations("SupportList");
  const tLabels = useTranslations("SupportLabels");

  return (
    <li className="content-reveal relative border-b border-[#e7e2eb] bg-[#fffdfc] px-4 py-4 transition-colors last:border-b-0 focus-within:bg-[#fff7f2] hover:bg-[#fff7f2] sm:px-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <CategoryBadge category={post.category} />
            <StatusBadge status={post.status} />
            {post.visibility === "private" ? <VisibilityBadge visibility="private" /> : null}
          </div>
          <h2 className="mt-2 text-[15px] font-bold leading-6 text-[#21175c] [overflow-wrap:anywhere]">
            <Link
              className="after:absolute after:inset-0 focus-visible:outline-none after:focus-visible:ring-2 after:focus-visible:ring-inset after:focus-visible:ring-[#f06317]/60"
              href={supportPostPath(post.id)}
            >
              <HighlightedText search={search} text={post.title} />
            </Link>
          </h2>
          {post.excerpt ? (
            <p className="mt-1 line-clamp-2 text-[13px] leading-5 text-[#5f5968] [overflow-wrap:anywhere]">
              <HighlightedText search={search} text={post.excerpt} />
            </p>
          ) : null}
          <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-5 text-[#676170]">
            <WriterName showAuthor={false} writer={post.writer} />
            <span aria-hidden="true">&middot;</span>
            <span>
              {t("lastActivity")} <SupportTime iso={post.lastActivityAt} />
            </span>
          </p>
        </div>

        <ul className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] font-semibold text-[#5f5968] sm:max-w-[220px] sm:flex-col sm:items-end">
          <li className="inline-flex items-center gap-1.5">
            <MessageSquare aria-hidden="true" className="size-4" />
            {t("replies", { count: post.replyCount })}
          </li>
          {post.visibility === "public" ? (
            <li className={`inline-flex items-center gap-1.5 ${post.upvoted ? "text-[#a8420a]" : ""}`}>
              <ThumbsUp aria-hidden="true" className="size-4" />
              {t("upvotes", { count: post.upvoteCount })}
            </li>
          ) : null}
          {showHandler ? (
            <li className="inline-flex min-w-0 items-center gap-1.5">
              <UserCheck aria-hidden="true" className="size-4 shrink-0" />
              <span className="truncate">{post.handler ? post.handler.name || tLabels("deletedUser") : t("unassigned")}</span>
            </li>
          ) : null}
        </ul>
      </div>
    </li>
  );
}
