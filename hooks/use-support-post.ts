"use client";

import { useRef, useState } from "react";
import { SupportService } from "@/api";
import { isAbortError, isApiError } from "@/lib/api-error";
import type { UiError } from "@/lib/error-message";
import type { SupportPostDetail, SupportReply } from "@/lib/support-types";
import { useDescribeError } from "./use-describe-error";
import { useEventStream } from "./use-event-stream";
import { useMountEffect } from "./use-mount-effect";

/**
 * One post and what is done to it. An action replaces the post with the one the API returned; one that the API
 * refuses fetches it again, because the post on screen is then out of date (someone else took it on, closed it...).
 * Mount it with the post's id as the key.
 */
export function useSupportPost(postId: string, loadErrorTitle: string) {
  const { describeError } = useDescribeError();
  const [post, setPost] = useState<SupportPostDetail | null>(null);
  const [loadError, setLoadError] = useState<UiError | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ action: string; error: UiError } | null>(null);
  // Bumped by everything that sets the post, so that a slow fetch cannot put an older post back.
  const generation = useRef(0);
  const isBusy = useRef(false);
  const hasPost = useRef(false);

  const load = async (silent = false) => {
    const current = ++generation.current;
    if (!silent) setIsLoading(true);
    try {
      const loaded = await SupportService.getPost(postId);
      if (current !== generation.current) return;
      hasPost.current = true;
      setPost(loaded);
      setLoadError(null);
    } catch (error) {
      if (current !== generation.current || isAbortError(error)) return;
      const isGone = isApiError(error) && error.status === 404;
      // A silent fetch may have replaced the first one, which then must not fail unseen.
      if (silent && hasPost.current && !isGone) return;
      console.error("Failed to load a support post", error);
      hasPost.current = false;
      setPost(null);
      setLoadError(describeError(error, loadErrorTitle));
    } finally {
      if (current === generation.current) setIsLoading(false);
    }
  };

  /** Shows a change the API confirmed, over any fetch still on its way. */
  const apply = (change: (post: SupportPostDetail) => SupportPostDetail) => {
    generation.current += 1;
    setIsLoading(false);
    setPost((current) => (current ? change(current) : current));
  };

  /** True when `action` succeeded. Otherwise the error is on screen, under `title`. */
  const run = async (name: string, title: string, action: () => Promise<SupportPostDetail | void>): Promise<boolean> => {
    if (isBusy.current) return false;
    isBusy.current = true;
    setBusy(name);
    setActionError(null);
    try {
      const updated = await action();
      if (updated) apply(() => updated);
      return true;
    } catch (error) {
      if (isAbortError(error)) return false;
      console.error("A support action failed", error);
      setActionError({ action: name, error: describeError(error, title) });
      if (isApiError(error) && error.status >= 400 && error.status < 500) void load(true);
      return false;
    } finally {
      isBusy.current = false;
      setBusy(null);
    }
  };

  /** A reply the API returned: shown at once, then the post is fetched for what else it changed. */
  const showReply = (reply: SupportReply) => {
    apply((current) => {
      const isNew = !current.replies.some((other) => other.id === reply.id);
      return {
        ...current,
        replyCount: current.replyCount + (isNew ? 1 : 0),
        replies: isNew
          ? [...current.replies, reply]
          : current.replies.map((other) => (other.id === reply.id ? reply : other)),
      };
    });
    void load(true);
  };

  /** A reply the API has deleted. */
  const showReplyDeleted = (replyId: string) => {
    apply((current) => ({
      ...current,
      replyCount: Math.max(0, current.replyCount - 1),
      replies: current.replies.map((reply) =>
        reply.id === replyId
          ? { ...reply, isDeleted: true, writer: null, body: "", quote: null, images: [], canEdit: false, canDelete: false }
          : reply,
      ),
    }));
    void load(true);
  };

  useMountEffect(() => {
    void load();
    return () => {
      generation.current += 1;
    };
  });

  // Every support notification comes with a ping, so the post catches up while it is on screen.
  useEventStream({ onNotification: () => void load(true) });

  return {
    post,
    loadError,
    isLoading,
    busy,
    actionError,
    reload: () => void load(),
    refresh: () => void load(true),
    clearError: () => setActionError(null),
    apply,
    run,
    showReply,
    showReplyDeleted,
  };
}

export type SupportPostController = ReturnType<typeof useSupportPost>;
