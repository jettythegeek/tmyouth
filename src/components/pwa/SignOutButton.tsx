"use client";

import * as React from "react";
import { LogOut } from "@/components/icons";
import { Button } from "@/components/ui";
import { clearPrivateServiceWorkerCache } from "./pwa-utils";

export function SignOutButton() {
  return (
    <form
      action="/auth/signout"
      method="post"
      onSubmit={() => {
        clearPrivateServiceWorkerCache();
      }}
    >
      <Button type="submit" variant="danger">
        <LogOut className="size-4" aria-hidden="true" />
        <span>Sign Out</span>
      </Button>
    </form>
  );
}
