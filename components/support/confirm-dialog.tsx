"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { ErrorDetails } from "@/components/error-details";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useReturnFocus } from "@/hooks/use-return-focus";
import type { UiError } from "@/lib/error-message";
import { errorBox } from "./support-styles";

/** Asks before an action that cannot be undone. The caller closes it when the action has succeeded. */
export function ConfirmDialog({
  confirmLabel,
  description,
  error,
  fallbackFocus,
  isBusy,
  onConfirm,
  onOpenChange,
  open,
  title,
}: {
  confirmLabel: string;
  description: string;
  error?: UiError | null;
  /** What gets the focus afterwards if the button that asked is gone. */
  fallbackFocus?: () => HTMLElement | null;
  isBusy: boolean;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
  open: boolean;
  title: string;
}) {
  const t = useTranslations("SupportPost");
  const returnFocus = useReturnFocus(fallbackFocus);

  return (
    <AlertDialog onOpenChange={(next) => (isBusy ? undefined : onOpenChange(next))} open={open}>
      <AlertDialogContent {...returnFocus} className="rounded-[8px] border-[#d8d2e1] bg-white sm:max-w-[460px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-[#21175c]">{title}</AlertDialogTitle>
          <AlertDialogDescription className="text-[#5f5968]">{description}</AlertDialogDescription>
        </AlertDialogHeader>
        {error ? (
          <div className={errorBox} role="alert">
            <ErrorDetails error={error} />
          </div>
        ) : null}
        <AlertDialogFooter>
          <AlertDialogCancel
            className="rounded-[6px] border-[#d5d0dc] bg-white text-[#5f5968] hover:border-[#21175c] hover:text-[#21175c]"
            disabled={isBusy}
          >
            {t("cancel")}
          </AlertDialogCancel>
          <AlertDialogAction
            className="rounded-[6px] bg-[#b42318] text-white hover:bg-[#d13b22]"
            disabled={isBusy}
            onClick={(event) => {
              event.preventDefault();
              onConfirm();
            }}
          >
            {isBusy ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
