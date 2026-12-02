"use client";

import { LoaderCircle } from "lucide-react";
import { useTranslations } from "next-intl";
import { useId, useRef, useState, type FormEvent } from "react";
import { ErrorDetails } from "@/components/error-details";
import { useDescribeError } from "@/hooks/use-describe-error";
import { useMountEffect } from "@/hooks/use-mount-effect";
import { useSupportImageUploads } from "@/hooks/use-support-image-uploads";
import { uiError, type UiError } from "@/lib/error-message";
import { SUPPORT_TITLE_MAX, type SupportImage } from "@/lib/support-types";
import { SupportComposer } from "./support-composer";
import { errorBox, fieldLabel, outlineButton, primaryButton, textField } from "./support-styles";

export interface EditedText {
  title?: string;
  body: string;
  imageIds: string[];
}

/** Edits a post (with its title) or a reply (without) in place. `onSave` throws when the API refuses. */
export function SupportEditForm({
  body: initialBody,
  images: initialImages,
  label,
  onCancel,
  onSave,
  title: initialTitle,
}: {
  body: string;
  images: SupportImage[];
  label: string;
  onCancel: () => void;
  onSave: (edited: EditedText) => Promise<void>;
  /** Only posts have one. */
  title?: string;
}) {
  const t = useTranslations("SupportPost");
  const { describeError } = useDescribeError();
  const id = useId();
  const [title, setTitle] = useState(initialTitle ?? "");
  const [body, setBody] = useState(initialBody);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<UiError | null>(null);
  const images = useSupportImageUploads(initialImages);
  const titleInput = useRef<HTMLInputElement>(null);
  const textarea = useRef<HTMLTextAreaElement>(null);
  const hasTitle = initialTitle !== undefined;

  useMountEffect(() => {
    const field = titleInput.current ?? textarea.current;
    field?.focus();
    field?.setSelectionRange(field.value.length, field.value.length);
  });

  const invalid = (): string | null => {
    if (hasTitle && !title.trim()) return t("titleRequired");
    if (!hasTitle && !body.trim() && images.imageIds.length === 0) return t("replyRequired");
    if (images.isUploading) return t("waitForImages");
    return images.hasFailed ? t("failedImages") : null;
  };

  const save = async (event: FormEvent) => {
    event.preventDefault();
    if (isSaving) return;
    const problem = invalid();
    if (problem) {
      setError(uiError(problem));
      if (hasTitle && !title.trim()) titleInput.current?.focus();
      return;
    }

    setIsSaving(true);
    setError(null);
    try {
      await onSave({ ...(hasTitle ? { title: title.trim() } : {}), body: body.trim(), imageIds: images.imageIds });
    } catch (saveError) {
      console.error("Failed to save an edit", saveError);
      setError(describeError(saveError, t("saveError")));
      setIsSaving(false);
    }
  };

  return (
    <form aria-label={label} className="space-y-3" onSubmit={(event) => void save(event)}>
      {hasTitle ? (
        <div>
          <label className={fieldLabel} htmlFor={`${id}-title`}>
            {t("titleLabel")}
          </label>
          <input
            className={`${textField} mt-1.5 h-11`}
            id={`${id}-title`}
            maxLength={SUPPORT_TITLE_MAX}
            onChange={(event) => setTitle(event.target.value)}
            readOnly={isSaving}
            ref={titleInput}
            required
            value={title}
          />
        </div>
      ) : null}
      <SupportComposer
        disabled={isSaving}
        hideLabel={!hasTitle}
        images={images}
        label={hasTitle ? t("bodyLabel") : label}
        onChange={setBody}
        textareaRef={textarea}
        value={body}
      />
      {error ? (
        <div className={errorBox} role="alert">
          <ErrorDetails error={error} />
        </div>
      ) : null}
      <div className="flex flex-wrap justify-end gap-2">
        <button className={outlineButton} disabled={isSaving} onClick={onCancel} type="button">
          {t("cancel")}
        </button>
        <button aria-disabled={isSaving} className={primaryButton} type="submit">
          {isSaving ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin" /> : null}
          {t("save")}
        </button>
      </div>
    </form>
  );
}
