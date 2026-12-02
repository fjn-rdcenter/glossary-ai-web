"use client";

import { useRef, useState } from "react";
import { SupportService } from "@/api";
import { ApiError, isAbortError } from "@/lib/api-error";
import type { UiError } from "@/lib/error-message";
import {
  SUPPORT_IMAGE_MAX_BYTES,
  SUPPORT_IMAGE_TYPES,
  SUPPORT_MAX_IMAGES,
  type SupportImage,
} from "@/lib/support-types";
import { useDescribeError } from "./use-describe-error";
import { useMountEffect } from "./use-mount-effect";

export interface SupportImageUpload {
  key: string;
  /** Null for an image the post or reply already had. */
  file: File | null;
  previewUrl: string | null;
  progress: number;
  /** Set once it is on the server. */
  image: SupportImage | null;
  error: UiError | null;
  /** The upload failed, rather than the file being one that is never accepted. */
  canRetry: boolean;
}

function checkImage(file: File): ApiError | null {
  if (!(SUPPORT_IMAGE_TYPES as readonly string[]).includes(file.type)) {
    return new ApiError({ status: 415, code: "SUPPORT_IMAGE_TYPE_NOT_ALLOWED", message: file.type });
  }
  if (file.size > SUPPORT_IMAGE_MAX_BYTES) {
    const maxMb = SUPPORT_IMAGE_MAX_BYTES / (1024 * 1024);
    return new ApiError({ status: 413, code: "SUPPORT_IMAGE_TOO_LARGE", message: String(file.size), params: { maxMb } });
  }
  return null;
}

/** The images of one composer: each uploads as soon as it is added, and fails or is removed on its own. */
export function useSupportImageUploads(initial: SupportImage[] = []) {
  const { describeError } = useDescribeError();
  const [uploads, setUploads] = useState<SupportImageUpload[]>(() =>
    initial.map((image) => ({ key: image.id, file: null, previewUrl: null, progress: 1, image, error: null, canRetry: false })),
  );
  const [isLimitReached, setIsLimitReached] = useState(false);
  const current = useRef(uploads);
  const controllers = useRef(new Map<string, AbortController>());
  const previewUrls = useRef(new Set<string>());
  const nextKey = useRef(0);

  const update = (change: (uploads: SupportImageUpload[]) => SupportImageUpload[]) => {
    current.current = change(current.current);
    setUploads(current.current);
  };

  const patch = (key: string, values: Partial<SupportImageUpload>) =>
    update((uploads) => uploads.map((upload) => (upload.key === key ? { ...upload, ...values } : upload)));

  const release = (upload: SupportImageUpload) => {
    controllers.current.get(upload.key)?.abort();
    controllers.current.delete(upload.key);
    if (upload.previewUrl) {
      URL.revokeObjectURL(upload.previewUrl);
      previewUrls.current.delete(upload.previewUrl);
    }
  };

  const send = async (key: string, file: File) => {
    const controller = new AbortController();
    controllers.current.set(key, controller);
    patch(key, { error: null, canRetry: false, progress: 0 });
    try {
      const image = await SupportService.uploadImage(file, controller.signal, (progress) => {
        if (!controller.signal.aborted) patch(key, { progress });
      });
      if (!controller.signal.aborted) patch(key, { image, progress: 1 });
    } catch (error) {
      if (controller.signal.aborted || isAbortError(error)) return;
      console.error("Failed to upload a support image", error);
      patch(key, { error: describeError(error), canRetry: true });
    } finally {
      controllers.current.delete(key);
    }
  };

  const add = (files: File[]) => {
    const room = Math.max(0, SUPPORT_MAX_IMAGES - current.current.length);
    setIsLimitReached(files.length > room);

    const added = files.slice(0, room).map((file): SupportImageUpload => {
      const invalid = checkImage(file);
      const previewUrl = invalid ? null : URL.createObjectURL(file);
      if (previewUrl) previewUrls.current.add(previewUrl);
      nextKey.current += 1;
      const error = invalid ? describeError(invalid) : null;
      return { key: `new-${nextKey.current}`, file, previewUrl, progress: 0, image: null, error, canRetry: false };
    });
    update((uploads) => [...uploads, ...added]);
    added.forEach((upload) => {
      if (!upload.error) void send(upload.key, upload.file as File);
    });
  };

  const remove = (key: string) => {
    const upload = current.current.find((candidate) => candidate.key === key);
    if (!upload) return;
    release(upload);
    setIsLimitReached(false);
    update((uploads) => uploads.filter((candidate) => candidate.key !== key));
  };

  const retry = (key: string) => {
    const file = current.current.find((upload) => upload.key === key)?.file;
    if (file) void send(key, file);
  };

  const clear = () => {
    current.current.forEach(release);
    setIsLimitReached(false);
    update(() => []);
  };

  useMountEffect(() => {
    const running = controllers.current;
    const urls = previewUrls.current;
    return () => {
      running.forEach((controller) => controller.abort());
      urls.forEach((url) => URL.revokeObjectURL(url));
    };
  });

  return {
    uploads,
    isLimitReached,
    imageIds: uploads.flatMap((upload) => (upload.image ? [upload.image.id] : [])),
    isUploading: uploads.some((upload) => !upload.image && !upload.error),
    hasFailed: uploads.some((upload) => upload.error !== null),
    add,
    remove,
    retry,
    clear,
  };
}

export type SupportImageUploads = ReturnType<typeof useSupportImageUploads>;
