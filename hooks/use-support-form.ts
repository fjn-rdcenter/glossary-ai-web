"use client";

import { useRef, useState } from "react";
import { getStoredUsername } from "@/api/auth-session";
import { readLastAnonymous } from "@/lib/support-anonymity";
import {
  defaultVisibility,
  draftKey,
  findDraft,
  isWorthKeeping,
  readDrafts,
  removeDraft,
  saveDraft,
  type SupportPostFields,
} from "@/lib/support-drafts";
import type { SupportCategory, SupportReportInput } from "@/lib/support-types";
import { useMountEffect } from "./use-mount-effect";

interface FormState {
  report: SupportReportInput | null;
  fields: SupportPostFields;
  isRestored: boolean;
  /** Goes up when the user starts over, to start the whole form over with it. */
  version: number;
}

function freshFields(): SupportPostFields {
  return {
    category: "bug",
    visibility: defaultVisibility("bug"),
    visibilityChosen: false,
    title: null,
    body: "",
    anonymous: readLastAnonymous(),
    allowFileAccess: true,
  };
}

/** The new post's fields. Every edit is kept as a draft, which the form starts from the next time it is opened. */
export function useSupportForm(requestedReport: SupportReportInput | null) {
  const [state, setState] = useState<FormState | null>(null);
  const current = useRef<FormState | null>(null);

  const set = (next: FormState) => {
    current.current = next;
    setState(next);
  };

  // Drafts are in browser storage, which the server does not have.
  useMountEffect(() => {
    const draft = findDraft(readDrafts(getStoredUsername()), requestedReport);
    set(
      draft
        ? { report: draft.report, fields: { ...freshFields(), ...draft.fields }, isRestored: true, version: 0 }
        : { report: requestedReport, fields: freshFields(), isRestored: false, version: 0 },
    );
  });

  const keepDraft = () => {
    const form = current.current;
    if (!form) return;
    const { fields, report } = form;
    if (isWorthKeeping(fields)) saveDraft(getStoredUsername(), { key: draftKey(report), report, fields });
    else dropDraft();
  };

  const dropDraft = () => {
    if (current.current) removeDraft(getStoredUsername(), draftKey(current.current.report));
  };

  const change = (values: Partial<SupportPostFields>) => {
    const form = current.current;
    if (!form) return;
    set({ ...form, fields: { ...form.fields, ...values } });
    keepDraft();
  };

  const changeCategory = (category: SupportCategory) => {
    const isChosen = current.current?.fields.visibilityChosen;
    change(isChosen ? { category } : { category, visibility: defaultVisibility(category) });
  };

  const startOver = () => {
    dropDraft();
    set({ report: requestedReport, fields: freshFields(), isRestored: false, version: (current.current?.version ?? 0) + 1 });
  };

  return { form: state, change, changeCategory, dropDraft, keepDraft, startOver };
}
