import { SUPPORT_ANONYMOUS_STORAGE_KEY } from "./storage-keys";
import type { SupportPostDetail, SupportWriter } from "./support-types";

export function readLastAnonymous(): boolean {
  try {
    return localStorage.getItem(SUPPORT_ANONYMOUS_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

export function rememberAnonymous(anonymous: boolean) {
  try {
    localStorage.setItem(SUPPORT_ANONYMOUS_STORAGE_KEY, String(anonymous));
  } catch {
    // Only a default for next time.
  }
}

/** The identity the viewer last wrote under in this post, or null when they have not written in it. */
export function lastIdentityInPost(post: Pick<SupportPostDetail, "writer" | "replies">): SupportWriter | null {
  const own = post.replies.map((reply) => reply.writer).filter((writer) => writer?.isMe);
  return own.at(-1) ?? (post.writer.isMe ? post.writer : null);
}

/** Whether a reply starts out anonymous: as the viewer last wrote in this post, else as they last wrote anywhere. */
export function defaultAnonymous(post: Pick<SupportPostDetail, "writer" | "replies">): boolean {
  const last = lastIdentityInPost(post);
  return last ? last.alias !== null : readLastAnonymous();
}
