/**
 * Support ("Góp ý & Hỗ trợ"): the API's requests and responses. The source of truth is the Support section of
 * glossary-ai-backend/app/entities/schemas.py; docs/support-api.md at the workspace root lists the routes.
 */

import type { ErrorParams } from "./api-error";
import type { StatusEnum } from "./types";

export type SupportCategory = "bug" | "feature" | "other";
export type SupportStatus = "new" | "in_progress" | "resolved" | "not_planned";
export type SupportVisibility = "private" | "public";
export type SupportTab = "public" | "mine" | "handling";
export type SupportSort = "activity" | "upvotes";
export type SupportFileKind = "source" | "translation";

export const SUPPORT_TITLE_MAX = 200;
export const SUPPORT_BODY_MAX = 10_000;
export const SUPPORT_REASON_MAX = 2_000;
export const SUPPORT_MAX_IMAGES = 5;
export const SUPPORT_IMAGE_MAX_BYTES = 5 * 1024 * 1024;
export const SUPPORT_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"] as const;

export interface SupportMe {
  /** False for an operator whose request comes from an address outside the allow-list. */
  isOperator: boolean;
  /** False for every member of the operator list, wherever the request comes from. */
  canBeAnonymous: boolean;
}

export interface SupportOperator {
  id: string;
  name: string;
}

/** Who wrote a post or a reply, as far as the viewer may know. Never carries an id or a username. */
export interface SupportWriter {
  /** Null when the writer is anonymous. */
  name: string | null;
  /** An alias key ("rabbit.quirky", see `SupportAliases` in messages); null when the writer is not anonymous. */
  alias: string | null;
  /** An anonymous writer's name, for operators and the writer themselves only. */
  realName: string | null;
  isOperator: boolean;
  /** The post's author, writing under the same identity as the post. */
  isAuthor: boolean;
  isMe: boolean;
}

export interface SupportImage {
  id: string;
  contentType: string;
  size: number;
  width: number;
  height: number;
}

export interface SupportQuote {
  replyId: string;
  /** Null when the quoted reply was deleted, like `excerpt`. */
  writer: SupportWriter | null;
  excerpt: string | null;
}

/** A deleted reply stays in the thread with `isDeleted` and no writer, body, quote or images. */
export interface SupportReply {
  id: string;
  isDeleted: boolean;
  writer: SupportWriter | null;
  body: string;
  quote: SupportQuote | null;
  images: SupportImage[];
  createdAt: string; // datetime
  editedAt: string | null; // datetime
  canEdit: boolean;
  canDelete: boolean;
}

/** The job as it was when the post was written, except what `*Available` says about now. */
export interface SupportReportJob {
  id: string;
  fileName: string;
  fileType: string;
  sourceLanguage: string;
  targetLanguage: string;
  status: StatusEnum;
  errorCode: string | null;
  errorParams: ErrorParams | null;
  isTranslateImage: boolean;
  keepSource: boolean;
  startedAt: string; // datetime
  completedAt: string | null; // datetime
  /** False once the file is deleted. */
  sourceAvailable: boolean;
  translationAvailable: boolean;
}

export interface SupportReportGlossary {
  id: string;
  name: string;
  ownerName: string;
  /** False once the glossary is deleted. */
  isAvailable: boolean;
  /** The viewer may read its terms now. */
  canOpen: boolean;
}

export interface SupportReportContext {
  job: SupportReportJob | null;
  glossaries: SupportReportGlossary[];
  errorCode: string | null;
  requestId: string | null;
  screen: string | null;
  allowFileAccess: boolean;
  /** The viewer may open the job's source document and translation now. */
  canOpenFiles: boolean;
}

/** What the viewer may do to the post now. Show or hide controls from this; do not repeat the rules. */
export interface SupportPostActions {
  canEdit: boolean;
  canDelete: boolean;
  canMakePrivate: boolean;
  canUpvote: boolean;
  canReplyAnonymously: boolean;
  /** Includes taking over from another operator. */
  canClaim: boolean;
  canResolve: boolean;
  canMarkNotPlanned: boolean;
  canReopen: boolean;
  canChangeCategory: boolean;
  canSetFileAccess: boolean;
}

export interface SupportPostSummary {
  id: string;
  category: SupportCategory;
  status: SupportStatus;
  visibility: SupportVisibility;
  title: string;
  excerpt: string;
  writer: SupportWriter;
  handler: SupportOperator | null;
  /** Deleted replies do not count. */
  replyCount: number;
  upvoteCount: number;
  upvoted: boolean;
  createdAt: string; // datetime
  lastActivityAt: string; // datetime
}

export interface SupportPostDetail extends SupportPostSummary {
  body: string;
  images: SupportImage[];
  editedAt: string | null; // datetime
  closedAt: string | null; // datetime
  notPlannedReason: string | null;
  muted: boolean;
  replies: SupportReply[];
  /** Null for everyone except the author and the operators. */
  reportContext: SupportReportContext | null;
  actions: SupportPostActions;
}

export interface SupportPage<T> {
  items: T[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

export interface SupportPostListParams {
  tab: SupportTab;
  category?: SupportCategory;
  status?: SupportStatus;
  /** Only on the handling tab: "unassigned", "me" or an operator's id. */
  handler?: string;
  search?: string;
  sort?: SupportSort;
  page?: number;
  size?: number;
}

/** What the report button knows. The server fills in the rest of the report context from the job. */
export interface SupportReportInput {
  jobId?: string;
  errorCode?: string;
  requestId?: string;
  screen?: string;
}

export interface SupportPostCreate {
  category: SupportCategory;
  visibility: SupportVisibility;
  title: string;
  body: string;
  anonymous: boolean;
  imageIds: string[];
  /** Bug reports only. */
  report?: SupportReportInput;
  /** Only with `report.jobId`. */
  allowFileAccess?: boolean;
}

/** Fields left out stay as they are. */
export interface SupportPostUpdate {
  title?: string;
  body?: string;
  imageIds?: string[];
}

/** A reply needs a body or at least one image. */
export interface SupportReplyCreate {
  body: string;
  anonymous: boolean;
  quotedReplyId?: string;
  imageIds: string[];
}

export interface SupportReplyUpdate {
  body?: string;
  imageIds?: string[];
}

export interface SupportGlossaryTerm {
  id: string;
  glossaryId: string;
  source: string | null;
  target: string | null;
}
