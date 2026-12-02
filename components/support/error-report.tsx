"use client";

import { useTranslations } from "next-intl";
import { isSignedIn } from "@/api/auth-session";
import { usePathname } from "@/i18n/routing";
import type { UiError } from "@/lib/error-message";
import { SUPPORT_EMAIL, SUPPORT_EXTENSION } from "@/lib/support-contact";
import { screenOf, SUPPORT_FORM_PATH } from "@/lib/support-report";
import { ReportButton } from "./report-button";

/** Under an error with a reference: the report button, or how to reach support for someone who cannot sign in. */
export function ErrorReport({ error }: { error: UiError }) {
  const t = useTranslations("SupportReport");
  const screen = screenOf(usePathname());

  if (!error.requestId || screen === SUPPORT_FORM_PATH) return null;

  if (screen === "/login" || !isSignedIn()) {
    return (
      <span className="mt-1 block text-[12px] font-normal">
        {t.rich("contact", {
          email: SUPPORT_EMAIL,
          extension: SUPPORT_EXTENSION,
          link: (chunks) => (
            <a className="underline underline-offset-2" href={`mailto:${SUPPORT_EMAIL}`}>
              {chunks}
            </a>
          ),
        })}
      </span>
    );
  }

  return (
    <span className="mt-1 block">
      <ReportButton
        className="inline-flex items-center gap-1 rounded-[4px] text-[12px] font-bold underline underline-offset-2 hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
        iconClassName="size-3"
        report={{ errorCode: error.code, requestId: error.requestId }}
      />
    </span>
  );
}
