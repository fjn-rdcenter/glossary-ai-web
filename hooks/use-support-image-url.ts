"use client";

import { useState } from "react";
import { SupportService } from "@/api";
import { isAbortError } from "@/lib/api-error";
import { useKeyedMountEffect } from "./use-keyed-mount-effect";

/** A blob URL for an image of a post, revoked with the component. No id, no request. */
export function useSupportImageUrl(imageId: string | null) {
  const [loaded, setLoaded] = useState<{ imageId: string; url: string | null } | null>(null);

  useKeyedMountEffect(imageId, () => {
    const id = imageId as string;
    const controller = new AbortController();
    let url: string | null = null;

    SupportService.getImage(id, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setLoaded({ imageId: id, url });
      })
      .catch((error) => {
        if (controller.signal.aborted || isAbortError(error)) return;
        console.error("Failed to load a support image", error);
        setLoaded({ imageId: id, url: null });
      });

    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  });

  const current = loaded?.imageId === imageId ? loaded : null;
  return { url: current?.url ?? null, failed: current !== null && current.url === null };
}
