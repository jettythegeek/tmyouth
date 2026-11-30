"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/ui";

export interface ActionSubmitButtonProps extends Omit<ButtonProps, "type" | "loading"> {
  pendingLabel?: string;
}

export function ActionSubmitButton({
  children,
  pendingLabel,
  disabled,
  ...props
}: ActionSubmitButtonProps) {
  const { pending } = useFormStatus();

  return (
    <Button
      type="submit"
      loading={pending}
      disabled={disabled || pending}
      {...props}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
