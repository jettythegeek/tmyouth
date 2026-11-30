"use client";

import * as React from "react";
import Link from "next/link";
import { useActionState } from "react";
import { ArrowRight, MessageCircle, Send } from "@/components/icons";
import {
  sendMarketplaceBuyerMessageAction,
  type MarketplaceActionState,
} from "@/app/marketplace/actions";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  Select,
  Textarea,
  ToastBanner,
  buttonStyles,
} from "@/components/ui";

export function MarketplaceMessageForm({
  businessId,
  businessName,
  slug,
  listings,
  selectedListingId = "",
  isLoggedIn,
  isOwner,
  defaultBuyerName = "",
}: {
  businessId: string;
  businessName: string;
  slug: string;
  listings: { id: string; title: string }[];
  selectedListingId?: string;
  isLoggedIn: boolean;
  isOwner: boolean;
  defaultBuyerName?: string;
}) {
  const [state, formAction, isPending] = useActionState<
    MarketplaceActionState | null,
    FormData
  >(sendMarketplaceBuyerMessageAction, null);

  if (isOwner) {
    return (
      <Card id="message-seller">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageCircle className="size-5 text-forest" aria-hidden="true" />
            <span>Buyer Messages</span>
          </CardTitle>
          <CardDescription>
            This is your business listing. Customer enquiries and purchase messages appear in your Marketplace Messages inbox with instant push alerts.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Link
            href="/member/messages"
            className={buttonStyles({
              variant: "primary",
              size: "sm",
              className: "w-full sm:w-auto",
            })}
          >
            <span>Open Marketplace Messages</span>
            <ArrowRight className="size-4 shrink-0" aria-hidden="true" />
          </Link>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card id="message-seller" className="border-forest/25">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MessageCircle className="size-5 text-forest" aria-hidden="true" />
          <span>Message Seller / Enquire to Buy</span>
        </CardTitle>
        <CardDescription>
          Interested in buying from {businessName}? Send an instant message — the business owner receives a push notification right away.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {state && (
          <ToastBanner
            variant={state.ok ? "success" : "error"}
            message={state.message}
            action={
              state.ok && isLoggedIn && state.conversationId ? (
                <Link
                  href={`/member/messages?thread=${state.conversationId}`}
                  className={buttonStyles({ variant: "outline", size: "sm" })}
                >
                  <span>View Thread</span>
                  <ArrowRight className="size-3.5 shrink-0" aria-hidden="true" />
                </Link>
              ) : undefined
            }
          />
        )}

        <form action={formAction} className="space-y-4">
          <input type="hidden" name="business_id" value={businessId} />
          <input type="hidden" name="slug" value={slug} />

          {listings.length > 0 && (
            <FormField
              id="buyer-msg-listing"
              label="Product or Service (Optional)"
            >
              <Select
                key={selectedListingId || "none"}
                name="listing_id"
                defaultValue={selectedListingId}
                placeholder="General enquiry about this business"
                options={listings.map((item) => ({
                  value: item.id,
                  label: item.title,
                }))}
              />
            </FormField>
          )}

          {!isLoggedIn && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField
                id="buyer-msg-name"
                label="Your Name"
                required
                error={state?.fieldErrors?.buyer_name}
              >
                <Input
                  name="buyer_name"
                  required
                  defaultValue={defaultBuyerName}
                  placeholder="e.g. Chinedu Okafor"
                  autoComplete="name"
                />
              </FormField>

              <FormField
                id="buyer-msg-contact"
                label="Phone, WhatsApp, or Email"
                required
                error={state?.fieldErrors?.buyer_contact}
              >
                <Input
                  name="buyer_contact"
                  required
                  placeholder="e.g. 0803 123 4567"
                />
              </FormField>
            </div>
          )}

          <FormField
            id="buyer-msg-subject"
            label="Subject (Optional)"
            error={state?.fieldErrors?.subject}
          >
            <Input
              name="subject"
              placeholder="e.g. Interested in ordering 2 units / Delivery to Phase 2"
            />
          </FormField>

          <FormField
            id="buyer-msg-body"
            label="Your Message"
            required
            hint={
              isLoggedIn
                ? "You'll receive a push alert and in-app notification when the seller replies."
                : "Sign in if you want two-way in-app chat with push alerts when the seller replies."
            }
            error={state?.fieldErrors?.message}
          >
            <Textarea
              name="message"
              rows={3}
              required
              placeholder={`Hi ${businessName}, I'd like to buy or enquire about...`}
            />
          </FormField>

          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
            <Button
              type="submit"
              variant="primary"
              loading={isPending}
              className="w-full sm:w-auto"
            >
              <Send className="size-4 shrink-0" aria-hidden="true" />
              <span>Send Message to Seller</span>
            </Button>

            {!isLoggedIn && (
              <Link
                href={`/login?next=/marketplace/${slug}`}
                className={buttonStyles({
                  variant: "ghost",
                  size: "sm",
                  className: "w-full sm:w-auto",
                })}
              >
                Sign in for 2-way chat
              </Link>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
