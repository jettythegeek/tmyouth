"use client";

import * as React from "react";
import { useActionState } from "react";
import { Send } from "@/components/icons";
import { replyMarketplaceConversationAction } from "@/app/member/messages/actions";
import { INITIAL_ACTION_STATE } from "./actionTypes";
import { ActionFeedback } from "./ActionFeedback";
import { Button, Textarea } from "@/components/ui";

export function MarketplaceReplyForm({
  conversationId,
  placeholder = "Type your reply...",
}: {
  conversationId: string;
  placeholder?: string;
}) {
  const formRef = React.useRef<HTMLFormElement>(null);
  const [state, formAction, isPending] = useActionState(
    replyMarketplaceConversationAction,
    INITIAL_ACTION_STATE,
  );

  React.useEffect(() => {
    if (state.status === "success") {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form ref={formRef} action={formAction} className="space-y-3">
      <input type="hidden" name="conversation_id" value={conversationId} />
      <ActionFeedback state={state} />
      <Textarea
        name="body"
        rows={2}
        required
        placeholder={placeholder}
        aria-label="Reply message"
      />
      <Button type="submit" size="sm" loading={isPending} className="w-full sm:w-auto">
        <Send className="size-3.5 shrink-0" aria-hidden="true" />
        <span>Send Reply</span>
      </Button>
    </form>
  );
}
