"use client";

import {ArrowRight} from "lucide-react";
import {useTranslations} from "next-intl";
import {type ReactNode, useState} from "react";
import {useMountEffect} from "@/hooks/use-mount-effect";
import {getMovedSiteUrl} from "@/lib/moved-site";

const REDIRECT_AFTER_SECONDS = 10;

function MovedSiteNotice({targetUrl}: {targetUrl: string}) {
  const t = useTranslations("MovedSite");
  const [secondsLeft, setSecondsLeft] = useState(REDIRECT_AFTER_SECONDS);

  useMountEffect(() => {
    // Counted from a deadline: a hidden tab runs its timers late.
    const deadline = Date.now() + REDIRECT_AFTER_SECONDS * 1000;
    const timer = window.setInterval(() => {
      const left = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setSecondsLeft(left);

      if (left === 0) {
        window.clearInterval(timer);
        // `replace`, so that Back does not return to the old address and redirect again.
        window.location.replace(targetUrl);
      }
    }, 250);

    return () => window.clearInterval(timer);
  });

  return (
    <main className="flex min-h-dvh items-center justify-center bg-[#f6f4f9] px-4 py-10 text-[#1f2537]">
      <section
        aria-labelledby="moved-site-title"
        className="w-full max-w-[520px] rounded-[12px] border border-[#dcd7e4] bg-white px-6 py-8 text-center shadow-[0_18px_48px_rgba(33,23,92,0.12)] sm:px-10"
      >
        <img
          alt="GlossaryAI"
          className="mx-auto h-10 w-auto"
          src={`${process.env.NEXT_PUBLIC_BASE_PATH}/glossaryai-logo-with-text.svg`}
        />
        <h1 id="moved-site-title" className="mt-6 text-[22px] font-bold leading-tight text-[#21175c]">
          {t("title")}
        </h1>
        <p className="mt-3 text-[14px] leading-[22px] text-[#555064]">{t("description")}</p>

        <p className="mt-5 text-[12px] font-bold uppercase text-[#746f7c]">{t("newAddress")}</p>
        <p className="mt-1 break-all rounded-[7px] bg-[#f0edf4] px-3 py-2 text-[14px] font-semibold text-[#21175c]">
          {new URL(targetUrl).host}
        </p>

        <a
          className="mt-6 inline-flex h-11 items-center justify-center gap-2 rounded-[7px] bg-[#21175c] px-5 text-[14px] font-bold text-white shadow-sm transition-colors hover:bg-[#f06317]"
          href={targetUrl}
        >
          {t("goNow")}
          <ArrowRight aria-hidden="true" className="size-4" />
        </a>
        <p className="mt-3 text-[13px] text-[#716b79]">{t("countdown", {seconds: secondsLeft})}</p>
      </section>
    </main>
  );
}

/**
 * Shows a "we have moved" notice, then redirects to `GLOSSARYAI_WEBAPP_NEW_SITE_URL`, when the app is opened at a
 * host listed in `GLOSSARYAI_WEBAPP_REDIRECT_HOSTS`. Otherwise, or with either variable empty, it only renders `children`.
 * Both are read at build time.
 */
export function MovedSiteGate({children}: {children: ReactNode}) {
  const [targetUrl, setTargetUrl] = useState<string | null>(null);

  // Only the browser knows which address was typed; a reverse proxy may hide it from the server.
  useMountEffect(() => {
    setTargetUrl(
      getMovedSiteUrl(
        window.location,
        // Written out in full: Next.js only inlines `process.env.*` references it can see.
        {
          newSiteUrl: process.env.GLOSSARYAI_WEBAPP_NEW_SITE_URL,
          redirectHosts: process.env.GLOSSARYAI_WEBAPP_REDIRECT_HOSTS,
        },
        process.env.NEXT_PUBLIC_BASE_PATH ?? "",
      ),
    );
  });

  // The notice replaces the app, so nothing on the old address keeps running behind it.
  return targetUrl ? <MovedSiteNotice targetUrl={targetUrl} /> : children;
}
