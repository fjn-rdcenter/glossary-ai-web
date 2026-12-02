"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useState, type FormEvent } from "react";
import { ErrorDetails } from "@/components/error-details";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useReturnFocus } from "@/hooks/use-return-focus";
import type { UiError } from "@/lib/error-message";
import { SUPPORT_REASON_MAX } from "@/lib/support-types";
import { dialogContent, errorBox, fieldLabel, outlineButton, primaryButton, textField } from "./support-styles";

/** Closes a post as not planned, which always says why. */
export function NotPlannedDialog({
  error,
  isBusy,
  onConfirm,
  onOpenChange,
  open,
}: {
  error: UiError | null;
  isBusy: boolean;
  onConfirm: (reason: string) => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
}) {
  const t = useTranslations("SupportOperator");
  const tPost = useTranslations("SupportPost");
  const id = useId();
  const returnFocus = useReturnFocus();
  const [reason, setReason] = useState("");
  const [isMissing, setIsMissing] = useState(false);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!reason.trim()) {
      setIsMissing(true);
      document.getElementById(`${id}-reason`)?.focus();
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <Dialog onOpenChange={(next) => (isBusy ? undefined : onOpenChange(next))} open={open}>
      <DialogContent {...returnFocus} className={`${dialogContent} sm:max-w-[520px]`} showCloseButton={false}>
        <form className="grid gap-4" noValidate onSubmit={submit}>
          <DialogHeader>
            <DialogTitle className="text-[#21175c]">{t("notPlannedTitle")}</DialogTitle>
            <DialogDescription className="text-[#5f5968]">{t("notPlannedDescription")}</DialogDescription>
          </DialogHeader>
          <div>
            <label className={fieldLabel} htmlFor={`${id}-reason`}>
              {t("reason")}
            </label>
            <textarea
              aria-describedby={isMissing ? `${id}-error` : undefined}
              aria-invalid={isMissing}
              className={`${textField} mt-1.5 block min-h-28 resize-y py-2.5`}
              disabled={isBusy}
              id={`${id}-reason`}
              maxLength={SUPPORT_REASON_MAX}
              onChange={(event) => {
                setReason(event.target.value);
                setIsMissing(false);
              }}
              required
              rows={4}
              value={reason}
            />
            <p aria-live="polite" className="mt-1 text-[12px] text-[#b42318]" id={`${id}-error`}>
              {isMissing ? t("reasonRequired") : null}
            </p>
          </div>
          {error ? (
            <div className={errorBox} role="alert">
              <ErrorDetails error={error} />
            </div>
          ) : null}
          <DialogFooter>
            <button className={outlineButton} disabled={isBusy} onClick={() => onOpenChange(false)} type="button">
              {tPost("cancel")}
            </button>
            <button className={primaryButton} disabled={isBusy} type="submit">
              {isBusy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
              {t("notPlanned")}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
