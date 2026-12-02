/**
 * Notification types shared with the API. The backend's `NotificationType` enum
 * (glossary-ai-backend/app/entities/models.py) is the source of truth; keep this list in sync with it.
 * Every type needs a message under `Notifications.<TYPE>` in messages/{en,vi,ja}.json, which
 * `yarn check:error-codes` enforces. A type this build does not know falls back to a generic message.
 */

import type { ErrorParams } from "./api-error";
import { stringParam, translationFailure } from "./notifications";
import type { NotificationResponse } from "./types";

export const NOTIFICATION_TYPES = [
  "GLOSSARY_SHARED",
  "GLOSSARY_SHARE_ACCEPTED",
  "GLOSSARY_SHARE_DECLINED",
  "GLOSSARY_PERMISSION_CHANGED",
  "TRANSLATION_COMPLETED",
  "TRANSLATION_FAILED",
  "SUPPORT_POST_CREATED",
  "SUPPORT_REPLY_ADDED",
  "SUPPORT_POST_CLAIMED",
  "SUPPORT_POST_RESOLVED",
  "SUPPORT_POST_NOT_PLANNED",
  "SUPPORT_POST_REOPENED",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export function isKnownNotificationType(type: string): type is NotificationType {
  return (NOTIFICATION_TYPES as readonly string[]).includes(type);
}

/** Translates a key under `Notifications`; next-intl's `useTranslations("Notifications")` fits. */
export type NotificationsTranslator = (key: string, values?: Record<string, string | number>) => string;

/** How many unread replies a notification stands for; they are grouped per post. */
function replyCount(item: NotificationResponse): number {
  const count = item.params.replyCount;
  return typeof count === "number" ? count : 1;
}

function messageKey(item: NotificationResponse): string {
  if (!isKnownNotificationType(item.type)) return "UNKNOWN";
  if (item.params.postVisible === false) return "postHidden";
  if (item.type === "SUPPORT_REPLY_ADDED" && replyCount(item) > 1) return "repliesAdded";
  return item.type;
}

/**
 * What the bell and the desktop notification say about `item`, in the translator's language: its sentence, and for
 * a failed translation, why it failed (`describeFailure` is `useDescribeError().describeFailureReason`).
 * `describeAlias` (`useSupportAlias()`) names an actor who wrote anonymously.
 */
export function notificationText(
  item: NotificationResponse,
  t: NotificationsTranslator,
  describeFailure: (code: string, params: ErrorParams) => string,
  describeAlias: (alias: string) => string,
): { message: string; reason: string | null } {
  const alias = stringParam(item, "actorAlias");
  const message = t(messageKey(item), {
    actorName: alias ? describeAlias(alias) : (stringParam(item, "actorName") ?? t("actorFallback")),
    glossaryName: stringParam(item, "glossaryName") ?? "",
    documentName: stringParam(item, "documentName") ?? t("documentFallback"),
    postTitle: stringParam(item, "postTitle") ?? t("postFallback"),
    replyCount: replyCount(item),
  });
  if (item.type !== "TRANSLATION_FAILED") return { message, reason: null };
  const failure = translationFailure(item);
  return { message, reason: describeFailure(failure.code, failure.params) };
}
