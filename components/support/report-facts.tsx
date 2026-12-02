import type { ReactNode } from "react";

export interface ReportFact {
  label: string;
  value: ReactNode;
  /** Takes the whole row of a narrow list. */
  isWide?: boolean;
}

/** What a report carries, read-only. Facts without a value are left out. */
export function ReportFacts({ facts, isNarrow = false }: { facts: ReportFact[]; isNarrow?: boolean }) {
  const shown = facts.filter(({ value }) => value !== null && value !== undefined && value !== "");

  return (
    <dl className={`grid gap-x-5 gap-y-3 text-[13px] ${isNarrow ? "grid-cols-2" : "sm:grid-cols-2 md:grid-cols-3"}`}>
      {shown.map(({ isWide, label, value }) => (
        <div className={`min-w-0 ${isNarrow && isWide ? "col-span-2" : ""}`} key={label}>
          <dt className="text-[11px] font-semibold uppercase text-[#676170]">{label}</dt>
          <dd className="mt-0.5 font-semibold leading-5 text-[#21175c] [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}
