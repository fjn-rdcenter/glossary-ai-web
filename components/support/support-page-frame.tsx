"use client";

import { ArrowLeft } from "lucide-react";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { DashboardFooter, DashboardHeader } from "@/app/[locale]/dashboard/dashboard-shell";
import { Link } from "@/i18n/routing";
import { SUPPORT_PATH } from "@/lib/support-report";
import { textButton } from "./support-styles";

export function SupportPageFrame({
  children,
  localePath,
  width = "wide",
}: {
  children: ReactNode;
  localePath: `dashboard/support${string}`;
  width?: "wide" | "form";
}) {
  return (
    <div className="login-shell relative isolate flex min-h-dvh flex-col overflow-x-clip text-[#1f2537]">
      <DashboardHeader activeNav="support" localePath={localePath} />
      <main
        className={`dashboard-page-body relative z-10 mx-auto w-full flex-1 px-4 pb-14 pt-8 sm:px-8 lg:px-10 lg:pt-10 ${width === "form" ? "max-w-[900px]" : "max-w-[1240px]"}`}
        data-dashboard-page="support"
      >
        {children}
      </main>
      <DashboardFooter />
    </div>
  );
}

export function BackToSupport() {
  const t = useTranslations("SupportPost");
  return (
    <Link className={textButton} href={SUPPORT_PATH}>
      <ArrowLeft aria-hidden="true" className="size-4" />
      {t("back")}
    </Link>
  );
}
