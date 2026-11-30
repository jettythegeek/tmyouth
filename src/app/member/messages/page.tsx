import Link from "next/link";
import { MessageCircle, Store } from "@/components/icons";
import { requireAuth } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { formatDateTime } from "@/lib/format";
import type { Database } from "@/types/database";
import { MemberPageHeader } from "@/components/member/MemberPageHeader";
import { MarketplaceReplyForm } from "@/components/member/MarketplaceReplyForm";
import { PushNotificationManager } from "@/components/pwa/PushNotificationManager";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  StatusBadge,
  buttonStyles,
} from "@/components/ui";
import { toggleMarketplaceConversationStatusAction } from "./actions";

type MessageRow = Database["public"]["Tables"]["marketplace_messages"]["Row"];

export default async function MemberMessagesPage({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string; tab?: string }>;
}) {
  const [ctx, sp] = await Promise.all([
    requireAuth("/member/messages"),
    searchParams,
  ]);
  const supabase = await createClient();

  const { data: conversations } = await supabase
    .from("marketplace_conversations")
    .select("*")
    .or(`seller_id.eq.${ctx.user.id},buyer_id.eq.${ctx.user.id}`)
    .order("last_message_at", { ascending: false })
    .limit(50);

  const allConversations = conversations ?? [];
  const businessIds = Array.from(
    new Set(allConversations.map((c) => c.business_id)),
  );
  const conversationIds = allConversations.map((c) => c.id);

  const [{ data: businesses }, { data: messages }] = await Promise.all([
    businessIds.length > 0
      ? supabase
          .from("businesses")
          .select("id, name, slug")
          .in("id", businessIds)
      : Promise.resolve({ data: [] }),
    conversationIds.length > 0
      ? supabase
          .from("marketplace_messages")
          .select("*")
          .in("conversation_id", conversationIds)
          .order("created_at", { ascending: true })
      : Promise.resolve({ data: [] }),
  ]);

  const bizMap = new Map(
    (businesses ?? []).map((b) => [b.id, { name: b.name, slug: b.slug }]),
  );

  const messagesByThread = new Map<string, MessageRow[]>();
  for (const msg of messages ?? []) {
    const list = messagesByThread.get(msg.conversation_id) ?? [];
    list.push(msg);
    messagesByThread.set(msg.conversation_id, list);
  }

  const activeThreadId =
    typeof sp.thread === "string" &&
    allConversations.some((c) => c.id === sp.thread)
      ? sp.thread
      : allConversations[0]?.id ?? null;

  // Clear unread counter for the active thread the user is currently viewing
  if (activeThreadId) {
    const activeConv = allConversations.find((c) => c.id === activeThreadId);
    if (activeConv) {
      if (
        activeConv.seller_id === ctx.user.id &&
        activeConv.seller_unread_count > 0
      ) {
        await supabase
          .from("marketplace_conversations")
          .update({ seller_unread_count: 0 })
          .eq("id", activeConv.id);
        activeConv.seller_unread_count = 0;
      } else if (
        activeConv.buyer_id === ctx.user.id &&
        activeConv.buyer_unread_count > 0
      ) {
        await supabase
          .from("marketplace_conversations")
          .update({ buyer_unread_count: 0 })
          .eq("id", activeConv.id);
        activeConv.buyer_unread_count = 0;
      }
    }
  }

  const activeTab = sp.tab === "buying" || sp.tab === "selling" ? sp.tab : "all";
  const filteredConversations = allConversations.filter((c) => {
    if (activeTab === "selling") return c.seller_id === ctx.user.id;
    if (activeTab === "buying") return c.buyer_id === ctx.user.id;
    return true;
  });

  const sellingCount = allConversations.filter(
    (c) => c.seller_id === ctx.user.id,
  ).length;
  const buyingCount = allConversations.filter(
    (c) => c.buyer_id === ctx.user.id,
  ).length;

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <MemberPageHeader
        title="Marketplace Messages"
        description="Chat directly with buyers and youth business owners across Trademore Estate. Replies trigger instant push notifications."
        breadcrumbs={[
          { label: "Dashboard", href: "/member/dashboard" },
          { label: "Marketplace Messages" },
        ]}
        actions={
          <Link
            href="/marketplace"
            className={buttonStyles({
              variant: "outline",
              size: "sm",
              className: "w-full sm:w-auto",
            })}
          >
            <Store className="size-4 shrink-0" aria-hidden="true" />
            <span>Browse Marketplace</span>
          </Link>
        }
      />

      <PushNotificationManager compact signedIn />

      <div className="flex-wrap-balance flex items-center gap-2">
        {[
          { key: "all", label: `All (${allConversations.length})` },
          { key: "selling", label: `Customer Enquiries (${sellingCount})` },
          { key: "buying", label: `My Enquiries (${buyingCount})` },
        ].map((tab) => {
          const isCurrent = activeTab === tab.key;
          return (
            <Link
              key={tab.key}
              href={tab.key === "all" ? "/member/messages" : `/member/messages?tab=${tab.key}`}
              className={buttonStyles({
                variant: isCurrent ? "primary" : "outline",
                size: "sm",
                pill: true,
              })}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>

      {filteredConversations.length === 0 ? (
        <EmptyState
          icon={<MessageCircle className="size-6" />}
          title="No marketplace messages yet"
          description="When someone messages your business to buy a product or service — or when you message another member's business — conversations appear here."
          action={
            <Link
              href="/marketplace"
              className={buttonStyles({
                variant: "primary",
                className: "w-full sm:w-auto",
              })}
            >
              Explore Youth Marketplace
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {filteredConversations.map((conv) => {
            const isSeller = conv.seller_id === ctx.user.id;
            const biz = bizMap.get(conv.business_id);
            const threadMessages = messagesByThread.get(conv.id) ?? [];
            const unread = isSeller
              ? conv.seller_unread_count
              : conv.buyer_unread_count;
            const isHighlighted = conv.id === activeThreadId;

            return (
              <Card
                key={conv.id}
                id={`thread-${conv.id}`}
                className={
                  isHighlighted
                    ? "border-forest/45 shadow-sm"
                    : "border-border"
                }
              >
                <CardHeader>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge variant={isSeller ? "gold" : "forest"}>
                        {isSeller ? "Selling" : "Buying"}
                      </Badge>
                      {unread > 0 && (
                        <Badge variant="danger">{unread} new</Badge>
                      )}
                      {biz ? (
                        <Link
                          href={`/marketplace/${biz.slug}`}
                          className="text-xs font-semibold text-forest hover:underline"
                        >
                          {biz.name}
                        </Link>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge status={conv.status} />
                      <form action={toggleMarketplaceConversationStatusAction}>
                        <input
                          type="hidden"
                          name="conversation_id"
                          value={conv.id}
                        />
                        <input
                          type="hidden"
                          name="next_status"
                          value={conv.status === "open" ? "closed" : "open"}
                        />
                        <Button type="submit" variant="ghost" size="sm">
                          {conv.status === "open" ? "Close" : "Reopen"}
                        </Button>
                      </form>
                    </div>
                  </div>
                  <CardTitle className="break-words pt-1 text-lg">{conv.subject}</CardTitle>
                  <CardDescription className="break-words">
                    {isSeller
                      ? `Buyer: ${conv.buyer_name}${conv.buyer_contact ? ` · Contact: ${conv.buyer_contact}` : ""}`
                      : `Seller: ${biz?.name ?? "TPYA Business"}`}
                    {" · Last activity "}
                    {formatDateTime(conv.last_message_at)}
                  </CardDescription>
                </CardHeader>

                <CardContent className="space-y-4">
                  <ul className="space-y-2.5">
                    {threadMessages.map((msg) => {
                      const isMine = msg.sender_id === ctx.user.id;
                      return (
                        <li
                          key={msg.id}
                          className={[
                            "rounded-xl border p-3.5 text-sm",
                            isMine
                              ? "border-forest/30 bg-soft/75"
                              : "border-border bg-canvas",
                          ].join(" ")}
                        >
                          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <Badge variant={isMine ? "forest" : "neutral"}>
                                {isMine ? "You" : msg.sender_name}
                              </Badge>
                              <span className="text-[11px] uppercase tracking-wide text-muted">
                                {msg.sender_role}
                              </span>
                            </div>
                            <time
                              dateTime={msg.created_at}
                              className="text-xs text-muted"
                            >
                              {formatDateTime(msg.created_at)}
                            </time>
                          </div>
                          <p className="break-words whitespace-pre-line text-ink leading-relaxed">
                            {msg.body}
                          </p>
                        </li>
                      );
                    })}
                  </ul>

                  {conv.status === "open" ? (
                    <div className="space-y-2 border-t border-border pt-3">
                      {isSeller && !conv.buyer_id && conv.buyer_contact && (
                        <p className="text-xs text-muted">
                          Note: This buyer sent an enquiry without signing in. You can reply here for your records and also reach them directly at{" "}
                          <strong className="break-all text-ink">{conv.buyer_contact}</strong>.
                        </p>
                      )}
                      <MarketplaceReplyForm
                        conversationId={conv.id}
                        placeholder={
                          isSeller
                            ? `Reply to ${conv.buyer_name}...`
                            : `Reply to ${biz?.name ?? "seller"}...`
                        }
                      />
                    </div>
                  ) : (
                    <p className="text-xs text-muted">
                      This conversation is closed. Reopen it above to continue messaging.
                    </p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
