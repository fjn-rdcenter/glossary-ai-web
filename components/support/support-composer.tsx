"use client";

import { ImagePlus } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, type ClipboardEvent, type DragEvent, type RefObject } from "react";
import type { SupportImageUploads } from "@/hooks/use-support-image-uploads";
import { SUPPORT_BODY_MAX, SUPPORT_IMAGE_MAX_BYTES, SUPPORT_IMAGE_TYPES, SUPPORT_MAX_IMAGES } from "@/lib/support-types";
import { AnonymityChoice, type AnonymityChoiceProps } from "./anonymity-choice";
import { ComposerImages } from "./composer-images";
import { fieldHint, fieldLabel, outlineButton, textField } from "./support-styles";

/** Text past this share of the limit shows how much is left. */
const COUNTER_FROM = SUPPORT_BODY_MAX * 0.9;

/** Text and images, for a new post, a reply, and editing either. The caller owns the text and sends it. */
export function SupportComposer({
  anonymity,
  disabled = false,
  hideLabel = false,
  images,
  label,
  onChange,
  onFocus,
  placeholder,
  rows = 4,
  textareaRef,
  value,
}: {
  /** Left out where the writer has no such choice. */
  anonymity?: AnonymityChoiceProps;
  disabled?: boolean;
  hideLabel?: boolean;
  images: SupportImageUploads;
  label: string;
  onChange: (value: string) => void;
  onFocus?: () => void;
  placeholder?: string;
  rows?: number;
  textareaRef?: RefObject<HTMLTextAreaElement | null>;
  value: string;
}) {
  const t = useTranslations("SupportComposer");
  const id = useId();
  const picker = useRef<HTMLInputElement>(null);
  const dragDepth = useRef(0);
  const [isDragging, setIsDragging] = useState(false);

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const files = Array.from(event.clipboardData.files).filter((file) => file.type.startsWith("image/"));
    // Copied from Word or Excel, text comes with a picture of itself: the text is what was meant.
    if (disabled || files.length === 0 || event.clipboardData.types.includes("text/plain")) return;
    event.preventDefault();
    images.add(files);
  };

  const carriesFiles = (event: DragEvent) => !disabled && event.dataTransfer.types.includes("Files");

  const endDrag = () => {
    dragDepth.current = 0;
    setIsDragging(false);
  };

  return (
    <div
      onDragEnter={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        dragDepth.current += 1;
        setIsDragging(true);
      }}
      onDragLeave={() => {
        if (dragDepth.current === 0) return;
        dragDepth.current -= 1;
        if (dragDepth.current === 0) setIsDragging(false);
      }}
      onDragOver={(event) => {
        if (carriesFiles(event)) event.preventDefault();
      }}
      onDrop={(event) => {
        if (!carriesFiles(event)) return;
        event.preventDefault();
        endDrag();
        images.add(Array.from(event.dataTransfer.files));
      }}
    >
      <label className={hideLabel ? "sr-only" : fieldLabel} htmlFor={id}>
        {label}
      </label>
      <div className={`relative ${hideLabel ? "" : "mt-1.5"}`}>
        <textarea
          aria-describedby={`${id}-images`}
          className={`${textField} block max-h-[50dvh] resize-y py-2.5 [field-sizing:content] ${isDragging ? "border-[#f06317] ring-2 ring-[#f06317]/25" : ""}`}
          id={id}
          maxLength={SUPPORT_BODY_MAX}
          onChange={(event) => onChange(event.target.value)}
          onFocus={onFocus}
          onPaste={handlePaste}
          placeholder={placeholder}
          readOnly={disabled}
          ref={textareaRef}
          rows={rows}
          style={{ minHeight: `${rows * 1.5 + 1.25}rem` }}
          value={value}
        />
        {isDragging ? (
          <span className="pointer-events-none absolute inset-1 grid place-items-center rounded-[6px] bg-[#fff7f1]/95 text-[13px] font-bold text-[#a8420a]">
            {t("dropHere")}
          </span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <button
          className={outlineButton}
          disabled={disabled || images.uploads.length >= SUPPORT_MAX_IMAGES}
          onClick={() => picker.current?.click()}
          type="button"
        >
          <ImagePlus aria-hidden="true" className="size-4" />
          {t("addImages")}
        </button>
        <span className={fieldHint} id={`${id}-images`}>
          {t("imageHint", { max: SUPPORT_MAX_IMAGES, maxMb: SUPPORT_IMAGE_MAX_BYTES / (1024 * 1024) })}
        </span>
        {value.length >= COUNTER_FROM ? (
          <span className={`${fieldHint} ml-auto tabular-nums`}>
            {value.length} / {SUPPORT_BODY_MAX}
          </span>
        ) : null}
        <input
          accept={SUPPORT_IMAGE_TYPES.join(",")}
          aria-hidden="true"
          className="hidden"
          multiple
          onChange={(event) => {
            images.add(Array.from(event.target.files ?? []));
            event.target.value = "";
          }}
          ref={picker}
          tabIndex={-1}
          type="file"
        />
      </div>

      <ComposerImages disabled={disabled} images={images} />

      {anonymity ? (
        <div className="mt-2.5">
          <AnonymityChoice {...anonymity} />
        </div>
      ) : null}
    </div>
  );
}
