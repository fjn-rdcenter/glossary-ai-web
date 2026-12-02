"use client";

import { useTranslations } from "next-intl";
import { useId, type ReactNode } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { fieldHint } from "./support-styles";

export interface AnonymityChoiceProps {
  checked: boolean;
  disabled?: boolean;
  label: ReactNode;
  onChange: (anonymous: boolean) => void;
}

/** Whether to write under an alias. Only shown where the writer may. */
export function AnonymityChoice({ checked, disabled, label, onChange }: AnonymityChoiceProps) {
  const t = useTranslations("SupportComposer");
  const id = useId();

  return (
    <div className="flex items-start gap-2.5">
      <Checkbox
        aria-describedby={`${id}-hint`}
        checked={checked}
        className="mt-0.5 border-[#8f84ad] data-[state=checked]:border-[#21175c] data-[state=checked]:bg-[#21175c]"
        disabled={disabled}
        id={id}
        onCheckedChange={(value) => onChange(value === true)}
      />
      <div className="min-w-0">
        <label aria-live="polite" className="block cursor-pointer text-[13px] font-semibold text-[#302a3a]" htmlFor={id}>
          {label}
        </label>
        <p className={fieldHint} id={`${id}-hint`}>
          {t("operatorsSeeName")}
        </p>
      </div>
    </div>
  );
}
