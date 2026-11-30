import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import {
  marketplaceBuyerMessageSchema,
  marketplaceReplySchema,
} from "@/lib/validators";
import { PUSH_TOPICS } from "@/lib/push";

describe("PWA manifest configuration", () => {
  it("exposes a stable manifest id, standalone display, and required icons", () => {
    const data = manifest();
    expect(data.id).toBe("/");
    expect(data.start_url).toBe("/");
    expect(data.display).toBe("standalone");
    expect(data.theme_color).toBe("#1C4425");

    const sizes = (data.icons ?? []).map((icon) => icon.sizes);
    expect(sizes).toContain("192x192");
    expect(sizes).toContain("512x512");
    expect(
      (data.icons ?? []).some((icon) => icon.purpose === "maskable"),
    ).toBe(true);
  });
});

describe("Push notification topics & marketplace messaging validators", () => {
  it("includes all core community and messaging push topics", () => {
    expect(PUSH_TOPICS).toContain("announcements");
    expect(PUSH_TOPICS).toContain("opportunities");
    expect(PUSH_TOPICS).toContain("events");
    expect(PUSH_TOPICS).toContain("marketplace");
    expect(PUSH_TOPICS).toContain("messages");
  });

  it("validates buyer-to-seller marketplace enquiries", () => {
    const valid = marketplaceBuyerMessageSchema.safeParse({
      business_id: "11111111-1111-4111-8111-111111111111",
      listing_id: "22222222-2222-4222-8222-222222222222",
      buyer_name: "Amaka Eze",
      buyer_contact: "08031234567",
      subject: "Order enquiry",
      message: "Hello, is this item available for delivery to Phase 2 today?",
    });
    expect(valid.success).toBe(true);

    const tooShort = marketplaceBuyerMessageSchema.safeParse({
      business_id: "11111111-1111-4111-8111-111111111111",
      message: "Hi",
    });
    expect(tooShort.success).toBe(false);
  });

  it("validates marketplace reply payloads", () => {
    const valid = marketplaceReplySchema.safeParse({
      conversation_id: "11111111-1111-4111-8111-111111111111",
      body: "Yes, we have 3 in stock and can deliver by 4 PM.",
    });
    expect(valid.success).toBe(true);

    const empty = marketplaceReplySchema.safeParse({
      conversation_id: "11111111-1111-4111-8111-111111111111",
      body: "   ",
    });
    expect(empty.success).toBe(false);
  });
});
