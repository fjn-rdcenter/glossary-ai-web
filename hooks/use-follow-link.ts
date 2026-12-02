"use client";

import { useLocale } from "next-intl";
import { useCallback } from "react";
import { useRouter } from "@/i18n/routing";

/**
 * Open `path` through a click on a real link rather than straight through the router: a page that guards against
 * leaving (the translate page) catches link clicks, cancels them and asks first. An uncaught click navigates in-app.
 */
export function useFollowLink() {
  const router = useRouter();
  const locale = useLocale();

  return useCallback(
    (path: string) => {
      const link = document.createElement("a");
      link.href = `${process.env.NEXT_PUBLIC_BASE_PATH}/${locale}${path}`;
      link.hidden = true;
      link.addEventListener("click", (event) => {
        if (event.defaultPrevented) return;
        event.preventDefault();
        router.push(path);
      });
      document.body.append(link);
      link.click();
      link.remove();
    },
    [locale, router],
  );
}
