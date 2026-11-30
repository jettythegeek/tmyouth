"use client";

import * as React from "react";
import { Camera, Loader2, User } from "@/components/icons";
import { createClient } from "@/lib/supabase/client";
import { updateAvatarAction } from "@/app/member/profile/actions";
import { ToastBanner } from "@/components/ui/ToastBanner";

const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);
const MAX_SIZE_BYTES = 5 * 1024 * 1024;

export interface AvatarUploadProps {
  userId: string;
  fullName: string;
  initialAvatarUrl?: string | null;
}

export function AvatarUpload({
  userId,
  fullName,
  initialAvatarUrl = null,
}: AvatarUploadProps) {
  const [avatarUrl, setAvatarUrl] = React.useState<string | null>(initialAvatarUrl);
  const [uploading, setUploading] = React.useState(false);
  const [feedback, setFeedback] = React.useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);
  const inputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setFeedback(null);

    if (!ALLOWED_TYPES.has(file.type)) {
      setFeedback({
        variant: "error",
        message: "Please select a JPEG, PNG, WebP, or GIF image.",
      });
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setFeedback({
        variant: "error",
        message: "Image must be 5 MB or smaller.",
      });
      return;
    }

    const rawExt = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const ext = ["jpg", "jpeg", "png", "webp", "gif"].includes(rawExt)
      ? rawExt
      : "jpg";
    const objectPath = `${userId}/avatar-${Date.now()}.${ext}`;

    setUploading(true);
    try {
      const supabase = createClient();
      const { error: uploadError } = await supabase.storage
        .from("public-media")
        .upload(objectPath, file, {
          contentType: file.type,
          upsert: false,
        });

      if (uploadError) {
        setFeedback({
          variant: "error",
          message: `Upload failed: ${uploadError.message}`,
        });
        return;
      }

      const { data: urlData } = supabase.storage
        .from("public-media")
        .getPublicUrl(objectPath);

      const publicUrl = urlData.publicUrl;
      const result = await updateAvatarAction(publicUrl, objectPath);

      if (result.status === "error") {
        setFeedback({ variant: "error", message: result.message });
        return;
      }

      setAvatarUrl(publicUrl);
      setFeedback({ variant: "success", message: result.message });
    } catch {
      setFeedback({
        variant: "error",
        message: "Unexpected error uploading image. Please try again.",
      });
    } finally {
      setUploading(false);
      if (inputRef.current) {
        inputRef.current.value = "";
      }
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-2xl border border-border bg-soft text-forest-dark">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarUrl}
              alt={`${fullName} avatar`}
              className="size-full object-cover"
            />
          ) : (
            <User className="size-8" aria-hidden="true" />
          )}
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              id="avatar-upload-input"
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleFileChange}
              disabled={uploading}
              className="peer sr-only"
            />
            <label
              htmlFor="avatar-upload-input"
              className={[
                "inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-forest/35 bg-surface px-4 py-2 text-sm font-semibold text-forest transition-colors hover:bg-soft peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-forest sm:w-auto",
                uploading ? "pointer-events-none opacity-60" : "",
              ].join(" ")}
            >
              {uploading ? (
                <Loader2 className="size-4 shrink-0 animate-spin" aria-hidden="true" />
              ) : (
                <Camera className="size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{uploading ? "Uploading photo..." : "Upload New Photo"}</span>
            </label>
          </div>
          <p className="text-xs text-muted">
            JPEG, PNG, WebP, or GIF up to 5 MB. Displayed on your profile and Digital Membership Card.
          </p>
        </div>
      </div>

      {feedback && (
        <ToastBanner variant={feedback.variant} message={feedback.message} />
      )}
    </div>
  );
}
