"use client";

import * as React from "react";
import { ImagePlus, Loader2, X } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import { ToastBanner } from "@/components/ui/ToastBanner";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export interface ListingImageUploadProps {
  idPrefix: string;
  userId: string;
  initialImages?: string[];
  disabled?: boolean;
  maxImages?: number;
  label?: string;
  hint?: string;
  error?: string;
  onUploadingChange?: (uploading: boolean) => void;
}

export function ListingImageUpload({
  idPrefix,
  userId,
  initialImages = [],
  disabled = false,
  maxImages = 4,
  label = "Picture(s)",
  hint,
  error,
  onUploadingChange,
}: ListingImageUploadProps) {
  const [images, setImages] = React.useState<string[]>(initialImages);
  const [uploading, setUploading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<string | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const setUploadingState = (next: boolean) => {
    setUploading(next);
    onUploadingChange?.(next);
  };

  const handleFilesChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const fileList = event.target.files;
    if (!fileList || fileList.length === 0) return;

    setFeedback(null);
    const remainingSlots = Math.max(0, maxImages - images.length);
    if (remainingSlots === 0) {
      setFeedback(`You can upload up to ${maxImages} pictures per listing.`);
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    const files = Array.from(fileList).slice(0, remainingSlots);
    const validFiles: File[] = [];

    for (const file of files) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setFeedback("Only JPEG, PNG, WebP, or GIF images are supported.");
        continue;
      }
      if (file.size > MAX_SIZE_BYTES) {
        setFeedback("Each image must be 5 MB or smaller.");
        continue;
      }
      validFiles.push(file);
    }

    if (validFiles.length === 0) {
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    setUploadingState(true);
    try {
      const supabase = createClient();
      const uploadedUrls: string[] = [];

      for (const file of validFiles) {
        const rawExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const ext = ["jpg", "jpeg", "png", "webp", "gif"].includes(rawExt)
          ? rawExt
          : "jpg";
        const randomSuffix = Math.random().toString(36).slice(2, 8);
        const objectPath = `${userId}/listings/${Date.now()}-${randomSuffix}.${ext}`;

        const { error: uploadError } = await supabase.storage
          .from("public-media")
          .upload(objectPath, file, {
            contentType: file.type,
            upsert: false,
          });

        if (uploadError) {
          setFeedback(`Upload failed: ${uploadError.message}`);
          continue;
        }

        const { data: urlData } = supabase.storage
          .from("public-media")
          .getPublicUrl(objectPath);

        if (urlData.publicUrl) {
          uploadedUrls.push(urlData.publicUrl);
        }
      }

      if (uploadedUrls.length > 0) {
        setImages((prev) =>
          Array.from(new Set([...prev, ...uploadedUrls])).slice(0, maxImages),
        );
      }
    } catch {
      setFeedback("Unexpected error uploading image. Please try again.");
    } finally {
      setUploadingState(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  const handleRemove = (urlToRemove: string) => {
    setImages((prev) => prev.filter((url) => url !== urlToRemove));
  };

  const handleMakeCover = (index: number) => {
    setImages((prev) => {
      if (index <= 0 || index >= prev.length) return prev;
      const copy = [...prev];
      const [chosen] = copy.splice(index, 1);
      return [chosen, ...copy];
    });
  };

  const inputId = `${idPrefix}_images_input`;
  const canAddMore = !disabled && images.length < maxImages;

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <label
          htmlFor={inputId}
          className="block text-sm font-semibold text-ink"
        >
          {label}
        </label>
        <span className="text-xs text-muted">
          {images.length}/{maxImages} uploaded
        </span>
      </div>

      {images.map((url) => (
        <input key={url} type="hidden" name="images" value={url} />
      ))}

      {images.length > 0 && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {images.map((url, idx) => (
            <div
              key={url}
              className="group relative overflow-hidden rounded-xl border border-border bg-soft"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={url}
                alt={`Listing picture ${idx + 1}`}
                className="h-28 w-full object-cover"
              />
              {idx === 0 ? (
                <span className="absolute top-1.5 left-1.5 rounded-full bg-forest px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                  Cover
                </span>
              ) : (
                !disabled && (
                  <button
                    type="button"
                    onClick={() => handleMakeCover(idx)}
                    className="absolute bottom-1.5 left-1.5 rounded-full bg-black/70 px-2 py-0.5 text-[10px] font-semibold text-white transition-colors hover:bg-black cursor-pointer"
                  >
                    Make Cover
                  </button>
                )
              )}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => handleRemove(url)}
                  aria-label={`Remove picture ${idx + 1}`}
                  className="absolute top-1.5 right-1.5 inline-flex size-6 items-center justify-center rounded-full bg-black/70 text-white transition-colors hover:bg-[#b42318] cursor-pointer"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ))}
        </div>
      )}

      {canAddMore && (
        <div className="flex flex-wrap items-center gap-3">
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFilesChange}
            disabled={uploading || disabled}
            className="peer sr-only"
          />
          <label
            htmlFor={inputId}
            className={[
              "inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-forest/45 bg-canvas px-4 py-2.5 text-sm font-semibold text-forest transition-colors hover:bg-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest sm:w-auto",
              uploading ? "pointer-events-none opacity-60" : "",
            ].join(" ")}
          >
            {uploading ? (
              <Loader2
                className="size-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
            ) : (
              <ImagePlus className="size-4 shrink-0" aria-hidden="true" />
            )}
            <span>
              {uploading
                ? "Uploading picture..."
                : images.length > 0
                  ? "Add Another Picture"
                  : "Upload Picture"}
            </span>
          </label>
          <p className="text-xs text-muted">
            {hint ??
              `JPEG, PNG, WebP, or GIF up to 5 MB each (max ${maxImages}).`}
          </p>
        </div>
      )}

      {feedback && <ToastBanner variant="error" message={feedback} />}
      {error && (
        <p role="alert" className="text-sm font-medium text-[#b42318]">
          {error}
        </p>
      )}
    </div>
  );
}
