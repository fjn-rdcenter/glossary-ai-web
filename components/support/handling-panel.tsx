"use client";

import { Ban, CircleCheck, LoaderCircle, RotateCcw, UserCheck, type LucideIcon } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { SupportService } from "@/api";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import type { SupportPostController } from "@/hooks/use-support-post";
import { SUPPORT_CATEGORIES } from "@/lib/support-list-params";
import type { SupportCategory, SupportPostDetail } from "@/lib/support-types";
import { NotPlannedDialog } from "./not-planned-dialog";
import { StatusBadge, SupportTime } from "./support-labels";
import { card, outlineButton, primaryButton, selectContent, selectTrigger } from "./support-styles";
import { SupportText } from "./support-text";

function ActionButton({
  icon: Icon,
  isBusy,
  isPrimary = false,
  label,
  onClick,
}: {
  icon: LucideIcon;
  isBusy: boolean;
  isPrimary?: boolean;
  label: string;
  onClick: () => void;
}) {
  return (
    <button aria-busy={isBusy} className={`${isPrimary ? primaryButton : outlineButton} w-full`} onClick={onClick} type="button">
      {isBusy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : <Icon aria-hidden="true" className="size-4" />}
      {label}
    </button>
  );
}

/** Where the handling stands, and the steps the viewer may take: the operators' and the author's. */
export function HandlingPanel({
  announce,
  controller,
  post,
}: {
  announce: (message: string) => void;
  controller: SupportPostController;
  post: SupportPostDetail;
}) {
  const t = useTranslations("SupportOperator");
  const tLabels = useTranslations("SupportLabels");
  const { actions, handler } = post;
  const { actionError, busy, clearError, run } = controller;
  const handlerName = handler ? handler.name || tLabels("deletedUser") : null;
  const [isAskingReason, setIsAskingReason] = useState(false);

  const act = async (name: string, title: string, done: string, action: () => Promise<SupportPostDetail>) => {
    const succeeded = await run(name, title, action);
    if (succeeded) announce(done);
    return succeeded;
  };

  const claim = () =>
    act("claim", t("claimError"), t("claimed"), () => SupportService.claim(post.id, handler?.id ?? null));
  const resolve = () => act("resolve", t("resolveError"), t("resolved"), () => SupportService.resolve(post.id));
  const reopen = () => act("reopen", t("reopenError"), t("reopened"), () => SupportService.reopen(post.id));
  const changeCategory = (category: SupportCategory) =>
    act("category", t("categoryError"), t("categoryChanged"), () => SupportService.changeCategory(post.id, category));
  const markNotPlanned = async (reason: string) => {
    const title = t("notPlannedError");
    if (await act("not-planned", title, t("markedNotPlanned"), () => SupportService.markNotPlanned(post.id, reason))) {
      setIsAskingReason(false);
    }
  };

  const hasSteps = actions.canClaim || actions.canResolve || actions.canMarkNotPlanned || actions.canReopen;

  return (
    <section aria-labelledby="support-handling-title" className={`${card} p-4 sm:p-5`}>
      <h2 className="text-[14px] font-bold text-[#21175c]" id="support-handling-title">
        {t("title")}
      </h2>
      <dl className="mt-3 space-y-2.5 text-[13px]">
        <div className="flex items-center justify-between gap-3">
          <dt className="text-[#676170]">{t("status")}</dt>
          <dd>
            <StatusBadge status={post.status} />
          </dd>
        </div>
        <div className="flex items-center justify-between gap-3">
          <dt className="shrink-0 text-[#676170]">{t("handler")}</dt>
          <dd className="min-w-0 truncate font-semibold text-[#21175c]">{handlerName ?? t("noHandler")}</dd>
        </div>
        {post.closedAt ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="text-[#676170]">{t("closedAt")}</dt>
            <dd className="font-semibold text-[#21175c]">
              <SupportTime iso={post.closedAt} />
            </dd>
          </div>
        ) : null}
        {actions.canChangeCategory ? (
          <div className="flex items-center justify-between gap-3">
            <dt className="shrink-0 text-[#676170]" id="support-category-label">
              {t("category")}
            </dt>
            <dd className="min-w-0 flex-1">
              <Select
                onValueChange={(value) => {
                  const category = SUPPORT_CATEGORIES.find((candidate) => candidate === value);
                  if (category && category !== post.category) void changeCategory(category);
                }}
                value={post.category}
              >
                <SelectTrigger aria-labelledby="support-category-label support-category-value" className={selectTrigger}>
                  <span className="truncate" id="support-category-value">
                    {tLabels(`category.${post.category}`)}
                  </span>
                </SelectTrigger>
                <SelectContent className={selectContent}>
                  {SUPPORT_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {tLabels(`category.${category}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </dd>
          </div>
        ) : null}
      </dl>

      {post.notPlannedReason ? (
        <div className="mt-3 rounded-[7px] bg-[#f7f5f9] px-3 py-2.5">
          <p className="text-[11px] font-semibold uppercase text-[#676170]">{t("reason")}</p>
          <SupportText className="mt-1 text-[13px] leading-5" text={post.notPlannedReason} />
        </div>
      ) : null}

      {hasSteps ? (
        <div className="mt-4 space-y-2">
          {actions.canClaim ? (
            <ActionButton
              icon={UserCheck}
              isBusy={busy === "claim"}
              isPrimary={handler === null}
              label={handlerName ? t("takeOver", { name: handlerName }) : t("claim")}
              onClick={() => void claim()}
            />
          ) : null}
          {actions.canResolve ? (
            <ActionButton icon={CircleCheck} isBusy={busy === "resolve"} label={t("resolve")} onClick={() => void resolve()} />
          ) : null}
          {actions.canMarkNotPlanned ? (
            <ActionButton
              icon={Ban}
              isBusy={busy === "not-planned"}
              label={t("notPlanned")}
              onClick={() => {
                clearError();
                setIsAskingReason(true);
              }}
            />
          ) : null}
          {actions.canReopen ? (
            <ActionButton icon={RotateCcw} isBusy={busy === "reopen"} isPrimary label={t("reopen")} onClick={() => void reopen()} />
          ) : null}
        </div>
      ) : null}

      {/* Mounted while it is open, so each time starts from an empty reason. */}
      {isAskingReason ? (
        <NotPlannedDialog
          error={actionError?.action === "not-planned" ? actionError.error : null}
          isBusy={busy === "not-planned"}
          onConfirm={(reason) => void markNotPlanned(reason)}
          onOpenChange={setIsAskingReason}
          open
        />
      ) : null}
    </section>
  );
}
