"use client";

import * as React from "react";
import { useFormStatus } from "react-dom";
import { Button, type ButtonProps } from "@/components/ui";

export interface ActionSubmitButtonProps
  extends Omit<ButtonProps, "type" | "loading"> {
  pendingLabel?: string;
  confirmMessage?: string;
}

export function ActionSubmitButton({
  children,
  pendingLabel,
  confirmMessage,
  disabled,
  onClick,
  ...props
}: ActionSubmitButtonProps) {
  const { pending } = useFormStatus();

  const handleClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    if (confirmMessage && !window.confirm(confirmMessage)) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  };

  return (
    <Button
      type="submit"
      loading={pending}
      disabled={disabled || pending}
      onClick={handleClick}
      {...props}
    >
      {pending && pendingLabel ? pendingLabel : children}
    </Button>
  );
}
