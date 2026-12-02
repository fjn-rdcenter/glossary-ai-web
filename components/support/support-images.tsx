"use client";

import { ImageOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { useReturnFocus } from "@/hooks/use-return-focus";
import { useSupportImageUrl } from "@/hooks/use-support-image-url";
import type { SupportImage } from "@/lib/support-types";

const FRAME = "block h-28 max-w-full overflow-hidden rounded-[7px] border border-[#ddd7e7] bg-[#f7f5f9]";
const THUMBNAIL_HEIGHT = 112;
const THUMBNAIL_MAX_WIDTH = 220;

function thumbnailWidth(image: SupportImage): number {
  const width = image.height > 0 ? (image.width / image.height) * THUMBNAIL_HEIGHT : THUMBNAIL_HEIGHT;
  return Math.round(Math.min(THUMBNAIL_MAX_WIDTH, Math.max(72, width)));
}

function SupportThumbnail({ image, label, openLabel }: { image: SupportImage; label: string; openLabel: string }) {
  const t = useTranslations("SupportPost");
  const { url, failed } = useSupportImageUrl(image.id);
  const returnFocus = useReturnFocus();
  const [isOpen, setIsOpen] = useState(false);
  const width = thumbnailWidth(image);

  if (failed) {
    return (
      <span className={`${FRAME} grid place-items-center content-center gap-1 px-3 text-center text-[11px] text-[#676170]`} style={{ width: Math.max(width, 120) }}>
        <ImageOff aria-hidden="true" className="mx-auto size-5" />
        {t("imageUnavailable")}
      </span>
    );
  }
  if (!url) return <Skeleton className="h-28 max-w-full rounded-[7px]" style={{ width }} />;

  return (
    <>
      <button
        aria-haspopup="dialog"
        aria-label={openLabel}
        className={`${FRAME} cursor-zoom-in transition hover:border-[#f06317] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#21175c]`}
        onClick={() => setIsOpen(true)}
        style={{ width }}
        type="button"
      >
        <img alt={label} className="size-full object-cover" src={url} />
      </button>
      <Dialog onOpenChange={setIsOpen} open={isOpen}>
        <DialogContent {...returnFocus} className="max-h-[calc(100dvh-2rem)] w-auto max-w-[calc(100vw-2rem)] gap-0 overflow-auto rounded-[8px] border-[#d8d2e1] bg-white p-3 pt-11 sm:max-w-[min(1200px,calc(100vw-2rem))]">
          <DialogTitle className="sr-only">{label}</DialogTitle>
          <DialogDescription className="sr-only">{label}</DialogDescription>
          <img alt={label} className="mx-auto max-h-[calc(100dvh-7rem)] max-w-full object-contain" src={url} />
        </DialogContent>
      </Dialog>
    </>
  );
}

/** The images of a post or a reply. */
export function SupportImages({ images, className = "" }: { images: SupportImage[]; className?: string }) {
  const t = useTranslations("SupportPost");
  if (images.length === 0) return null;

  return (
    <ul className={`flex flex-wrap gap-2 ${className}`}>
      {images.map((image, index) => (
        <li className="max-w-full" key={image.id}>
          <SupportThumbnail
            image={image}
            label={t("imageLabel", { index: index + 1 })}
            openLabel={t("openImage", { index: index + 1 })}
          />
        </li>
      ))}
    </ul>
  );
}
