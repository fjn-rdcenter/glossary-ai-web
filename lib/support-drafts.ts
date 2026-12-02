/**
 * Posts that were not sent: the form writes one on every edit, so it outlives a failed send and leaving the page.
 * Drafts are kept per account, and per thing reported. Images are not part of a draft.
 */

import { getSupportDraftsStorageKey } from "./storage-keys";
import type { SupportCategory, SupportReportInput, SupportVisibility } from "./support-types";

const MAX_DRAFTS = 5;

export interface SupportPostFields {
  category: SupportCategory;
  visibility: SupportVisibility;
  /** The user picked the visibility, so the category no longer changes it. */
  visibilityChosen: boolean;
  /** Null until the user edits it: the form then shows the title it proposes. */
  title: string | null;
  body: string;
  anonymous: boolean;
  allowFileAccess: boolean;
}

export interface SupportDraft {
  key: string;
  report: SupportReportInput | null;
  fields: SupportPostFields;
}

/** Bug reports are private and the others public, unless the user chooses otherwise. */
export function defaultVisibility(category: SupportCategory): SupportVisibility {
  return category === "bug" ? "private" : "public";
}

/** Whether there is anything the user would miss. */
export function isWorthKeeping(fields: SupportPostFields): boolean {
  return Boolean(fields.title?.trim() || fields.body.trim());
}

/** Two drafts about the same thing are one draft. */
export function draftKey(report: SupportReportInput | null): string {
  if (report?.jobId) return `job:${report.jobId}`;
  if (report?.requestId) return `request:${report.requestId}`;
  if (report?.errorCode) return `code:${report.errorCode}`;
  return "post";
}

/** Newest first. */
export function putDraft(drafts: SupportDraft[], draft: SupportDraft): SupportDraft[] {
  return [draft, ...drafts.filter((other) => other.key !== draft.key)].slice(0, MAX_DRAFTS);
}

/** The draft about `report`; a form opened for nothing in particular takes the newest one, whatever it is about. */
export function findDraft(drafts: SupportDraft[], report: SupportReportInput | null): SupportDraft | null {
  if (!report) return drafts[0] ?? null;
  return drafts.find((draft) => draft.key === draftKey(report)) ?? null;
}

function isDraft(value: unknown): value is SupportDraft {
  if (value === null || typeof value !== "object") return false;
  const { key, fields } = value as Partial<SupportDraft>;
  return typeof key === "string" && fields?.title !== undefined && typeof fields.body === "string";
}

export function readDrafts(username: string | null): SupportDraft[] {
  if (!username) return [];
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(getSupportDraftsStorageKey(username)) ?? "[]");
    return Array.isArray(stored) ? stored.filter(isDraft) : [];
  } catch {
    return [];
  }
}

function writeDrafts(username: string | null, drafts: SupportDraft[]) {
  if (!username) return;
  try {
    const key = getSupportDraftsStorageKey(username);
    if (drafts.length === 0) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(drafts));
  } catch (error) {
    console.warn("Could not keep the draft", error);
  }
}

export function saveDraft(username: string | null, draft: SupportDraft) {
  writeDrafts(username, putDraft(readDrafts(username), draft));
}

export function removeDraft(username: string | null, key: string) {
  writeDrafts(username, readDrafts(username).filter((draft) => draft.key !== key));
}
