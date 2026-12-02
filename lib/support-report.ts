/** What the report button and the post form share: which failures are reportable, and the form's address. */

import type { StatusEnum } from "./types";
import type { SupportReportInput, SupportStatus } from "./support-types";

export const SUPPORT_PATH = "/dashboard/support";
export const SUPPORT_FORM_PATH = `${SUPPORT_PATH}/new`;

export function supportPostPath(postId: string): string {
  return `${SUPPORT_PATH}/${encodeURIComponent(postId)}`;
}

/** Who can do something about a failure, which decides the main button: retry or report. */
export type FailureGroup = "user" | "temporary" | "system" | "unreadable";

const TEMPORARY_CODES = new Set([
  "NETWORK_ERROR",
  "TIMEOUT",
  "SERVICE_UNAVAILABLE",
  "RATE_LIMITED",
  "TRANSLATION_TIMEOUT",
  "LLM_UNAVAILABLE",
  "OCR_UNAVAILABLE",
  "AUTH_DIRECTORY_UNAVAILABLE",
]);
const SYSTEM_CODES = new Set(["INTERNAL_ERROR", "UNKNOWN_ERROR", "TRANSLATION_FAILED"]);

export function failureGroup(code: string | null | undefined): FailureGroup {
  if (!code || SYSTEM_CODES.has(code)) return "system";
  if (TEMPORARY_CODES.has(code)) return "temporary";
  if (code === "DOCUMENT_UNREADABLE") return "unreadable";
  return "user";
}

/**
 * What a failed translation lets the user report, or null when there is nothing but a failure of their own to fix.
 * A request that failed is reported as such even when there is a job: the job itself may be fine.
 */
export function reportOfFailure(run: {
  jobId?: string;
  failure?: { code?: string; requestId?: string };
}): Omit<SupportReportInput, "screen"> | null {
  if (run.failure?.requestId) return { errorCode: run.failure.code, requestId: run.failure.requestId };
  return run.jobId ? { jobId: run.jobId } : null;
}

/** Failed jobs, and finished ones whose translation is wrong. Not cancelled or running ones. */
export function isReportableJob(status: StatusEnum): boolean {
  return status === "failed" || status === "completed";
}

export function isOpenStatus(status: SupportStatus): boolean {
  return status === "new" || status === "in_progress";
}

// --- The form's address ---

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
/** The API's limits for the report's fields. */
const CODE_MAX = 64;
const REQUEST_ID_MAX = 64;
const SCREEN_MAX = 300;

/** The new-post form, filled in from `report`. Everything is in the address, so it survives a full page load. */
export function supportFormPath(report: SupportReportInput): string {
  const params = new URLSearchParams();
  if (report.jobId) params.set("job", report.jobId);
  if (report.errorCode) params.set("code", report.errorCode);
  if (report.requestId) params.set("request", report.requestId);
  if (report.screen) params.set("screen", report.screen);
  return `${SUPPORT_FORM_PATH}?${params}`;
}

/** The report in the form's address, or null for a post that reports nothing in particular. */
export function parseReport(params: URLSearchParams): SupportReportInput | null {
  const jobId = params.get("job") ?? "";
  const report: SupportReportInput = {};
  if (UUID.test(jobId)) report.jobId = jobId;
  if (params.get("code")) report.errorCode = params.get("code")!.slice(0, CODE_MAX);
  if (params.get("request")) report.requestId = params.get("request")!.slice(0, REQUEST_ID_MAX);
  if (!report.jobId && !report.errorCode && !report.requestId) return null;
  if (params.get("screen")) report.screen = params.get("screen")!.slice(0, SCREEN_MAX);
  return report;
}

/** `/dashboard/history/` and `/dashboard/history` are one screen. */
export function screenOf(pathname: string): string {
  return pathname.replace(/(.)\/+$/, "$1");
}

const LANGUAGE_TAGS: Record<string, string> = { vn: "vi", jp: "ja" };

export function languageTag(language: string): string {
  const code = language.trim().toLowerCase();
  return LANGUAGE_TAGS[code] ?? code;
}
