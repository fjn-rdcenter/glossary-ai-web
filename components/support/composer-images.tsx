"use client";

import { LoaderCircle, RotateCcw, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { ErrorDetails } from "@/components/error-details";
import type { SupportImageUpload, SupportImageUploads } from "@/hooks/use-support-image-uploads";
import { useSupportImageUrl } from "@/hooks/use-support-image-url";
import { SUPPORT_MAX_IMAGES } from "@/lib/support-types";

const ROUND_BUTTON =
  "grid size-7 place-items-center rounded-full border border-[#d8d2e1] bg-white text-[#21175c] transition-colors hover:border-[#f06317] hover:text-[#f06317] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21175c] disabled:opacity-50";

function UploadItem({
  disabled,
  index,
  onRemove,
  onRetry,
  upload,
}: {
  disabled?: boolean;
  index: number;
  onRemove: () => void;
  onRetry: () => void;
  upload: SupportImageUpload;
}) {
  const t = useTranslations("SupportComposer");
  // Only an image that was already there has no local preview.
  const { url } = useSupportImageUrl(upload.file ? null : (upload.image?.id ?? null));
  const label = t("imageLabel", { index });
  const previewUrl = upload.previewUrl ?? url;
  const isUploading = !upload.image && !upload.error;

  return (
    <li className={`relative flex w-full items-start gap-3 rounded-[7px] border p-2 sm:w-[calc(50%-0.25rem)] ${upload.error ? "border-[#f4b4ae] bg-[#fff4f2]" : "border-[#ddd7e7] bg-[#fbfafc]"}`}>
      <span className="grid size-16 shrink-0 place-items-center overflow-hidden rounded-[5px] bg-[#f0edf4]">
        {previewUrl ? <img alt={label} className="size-full object-cover" src={previewUrl} /> : null}
      </span>
      <span className="min-w-0 flex-1 py-0.5 text-[12px] leading-5">
        <span className="block truncate font-semibold text-[#302a3a]">{upload.file?.name ?? label}</span>
        {isUploading ? (
          <span className="mt-1 flex items-center gap-2 text-[#676170]">
            <LoaderCircle aria-hidden="true" className="size-3.5 animate-spin" />
            <progress
              aria-label={t("uploading", { index })}
              className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-[#e5dfec] [&::-webkit-progress-value]:bg-[#f06317] [&::-moz-progress-bar]:bg-[#f06317]"
              max={1}
              value={upload.progress}
            />
            <span aria-hidden="true">{Math.round(upload.progress * 100)}%</span>
          </span>
        ) : null}
        {upload.error ? (
          <span className="block text-[#b42318]" role="alert">
            <ErrorDetails error={upload.error} />
          </span>
        ) : null}
        {upload.image && upload.file ? <span className="text-[#087443]">{t("uploaded")}</span> : null}
      </span>
      <span className="flex shrink-0 gap-1">
        {upload.canRetry ? (
          <button aria-label={t("retryImage", { index })} className={ROUND_BUTTON} disabled={disabled} onClick={onRetry} title={t("retryImage", { index })} type="button">
            <RotateCcw aria-hidden="true" className="size-3.5" />
          </button>
        ) : null}
        <button aria-label={t("removeImage", { index })} className={ROUND_BUTTON} disabled={disabled} onClick={onRemove} title={t("removeImage", { index })} type="button">
          <X aria-hidden="true" className="size-3.5" />
        </button>
      </span>
    </li>
  );
}

/** The images a composer holds, with how each upload is going. */
export function ComposerImages({ disabled, images }: { disabled?: boolean; images: SupportImageUploads }) {
  const t = useTranslations("SupportComposer");

  return (
    <>
      {images.uploads.length > 0 ? (
        <ul className="mt-2.5 flex flex-wrap gap-2">
          {images.uploads.map((upload, index) => (
            <UploadItem
              disabled={disabled}
              index={index + 1}
              key={upload.key}
              onRemove={() => images.remove(upload.key)}
              onRetry={() => images.retry(upload.key)}
              upload={upload}
            />
          ))}
        </ul>
      ) : null}
      <p aria-live="polite" className="text-[12px] leading-5 text-[#b42318]">
        {images.isLimitReached ? t("limitReached", { max: SUPPORT_MAX_IMAGES }) : null}
      </p>
    </>
  );
}
