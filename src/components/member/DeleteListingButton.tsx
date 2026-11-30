"use client";

import * as React from "react";
import { Trash2 } from "@/components/icons";
import { deleteBusinessListingAction } from "@/app/member/listings/actions";
import { Button } from "@/components/ui/Button";

export function DeleteListingButton({ listingId }: { listingId: string }) {
  const [errorMsg, setErrorMsg] = React.useState<string | null>(null);
  const [isPending, startTransition] = React.useTransition();

  const handleDelete = () => {
    setErrorMsg(null);
    startTransition(async () => {
      const res = await deleteBusinessListingAction(listingId);
      if (!res.ok) {
        setErrorMsg(res.message || "Unable to delete listing.");
      }
    });
  };

  return (
    <div className="space-y-1">
      <Button
        type="button"
        variant="danger"
        size="sm"
        loading={isPending}
        onClick={handleDelete}
        className="w-full sm:w-auto"
      >
        <Trash2 className="size-4 shrink-0" aria-hidden="true" />
        <span>Delete Listing</span>
      </Button>
      {errorMsg && (
        <p role="alert" className="text-xs text-[#b42318]">
          {errorMsg}
        </p>
      )}
    </div>
  );
}
