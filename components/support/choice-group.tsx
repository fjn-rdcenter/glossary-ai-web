"use client";

import { useId, type ReactNode } from "react";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { fieldLabel } from "./support-styles";

export interface Choice<T extends string> {
  value: T;
  label: string;
  hint?: ReactNode;
}

/** A few exclusive choices, all visible, as cards. */
export function ChoiceGroup<T extends string>({
  choices,
  disabled,
  label,
  onChange,
  value,
}: {
  choices: Choice<T>[];
  disabled: boolean;
  label: string;
  onChange: (value: T) => void;
  value: T;
}) {
  const id = useId();

  return (
    <div>
      <p className={fieldLabel} id={id}>
        {label}
      </p>
      <RadioGroup
        aria-labelledby={id}
        className={`mt-1.5 grid gap-2 ${choices.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}
        disabled={disabled}
        onValueChange={(next) => {
          const choice = choices.find((candidate) => candidate.value === next);
          if (choice) onChange(choice.value);
        }}
        value={value}
      >
        {choices.map((choice) => (
          <label
            className={`flex cursor-pointer items-start gap-2.5 rounded-[7px] border px-3 py-2.5 transition-colors hover:bg-[#f7f4ff] ${choice.value === value ? "bg-[#f7f4ff] ring-2 ring-[#21175c]" : "bg-white"}`}
            htmlFor={`${id}-${choice.value}`}
            key={choice.value}
          >
            <RadioGroupItem
              aria-describedby={choice.hint ? `${id}-${choice.value}-hint` : undefined}
              className="mt-0.5 border-[#8f84ad] text-[#21175c]"
              id={`${id}-${choice.value}`}
              value={choice.value}
            />
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold leading-5 text-[#302a3a]">{choice.label}</span>
              {choice.hint ? (
                <span className="block text-[12px] leading-[18px] text-[#676170]" id={`${id}-${choice.value}-hint`}>
                  {choice.hint}
                </span>
              ) : null}
            </span>
          </label>
        ))}
      </RadioGroup>
    </div>
  );
}
