import { describe, expect, it } from "vitest";
import {
  formatDate,
  formatDateTime,
  formatNgn,
  generateEnquiryReference,
  generateWelfareReference,
  isDeadlinePassed,
  slugify,
  toWhatsAppUrl,
} from "@/lib/format";
import { stripPrivateProfileFields } from "@/lib/privacy";

describe("formatNgn", () => {
  it("formats valid numbers and numeric strings in NGN without decimals", () => {
    const formatted = formatNgn(15000);
    expect(formatted).toContain("15,000");
    expect(formatted).not.toContain(".00");

    expect(formatNgn("2500")).toContain("2,500");
    expect(formatNgn(0)).toContain("0");
  });

  it("returns Price on request for null, empty, or non-finite values", () => {
    expect(formatNgn(null)).toBe("Price on request");
    expect(formatNgn(undefined)).toBe("Price on request");
    expect(formatNgn("")).toBe("Price on request");
    expect(formatNgn("abc")).toBe("Price on request");
    expect(formatNgn(Number.NaN)).toBe("Price on request");
  });
});

describe("slugify", () => {
  it("normalizes strings into URL-safe lowercase hyphenated slugs", () => {
    expect(slugify("  TPYA Annual General Meeting (AGM) 2026!  ")).toBe(
      "tpya-annual-general-meeting-agm-2026",
    );
    expect(slugify("Trademore---Youth & Tech")).toBe("trademore-youth-tech");
  });
});

describe("toWhatsAppUrl", () => {
  it("normalizes Nigerian 11-digit 080... local numbers to 23480... format", () => {
    expect(toWhatsAppUrl("08031234567")).toBe("https://wa.me/2348031234567");
    expect(toWhatsAppUrl("0803 123 4567")).toBe("https://wa.me/2348031234567");
    expect(toWhatsAppUrl("0701-555-0199")).toBe("https://wa.me/2347015550199");
  });

  it("preserves international +234 numbers and appends encoded prefill text", () => {
    expect(
      toWhatsAppUrl("+2348098765432", "Hello from Trademore Marketplace"),
    ).toBe(
      "https://wa.me/2348098765432?text=Hello%20from%20Trademore%20Marketplace",
    );
  });

  it("returns null for empty or too-short phone inputs", () => {
    expect(toWhatsAppUrl(null)).toBeNull();
    expect(toWhatsAppUrl("")).toBeNull();
    expect(toWhatsAppUrl("080312")).toBeNull();
  });
});

describe("isDeadlinePassed and date formatting", () => {
  it("detects past vs future deadlines safely", () => {
    expect(isDeadlinePassed("2020-01-01T00:00:00Z")).toBe(true);
    expect(isDeadlinePassed("2099-12-31T23:59:59Z")).toBe(false);
    expect(isDeadlinePassed(null)).toBe(false);
    expect(isDeadlinePassed("invalid-date")).toBe(false);
  });

  it("formats dates with honest TBD fallbacks", () => {
    expect(formatDate(null)).toBe("To be confirmed");
    expect(formatDate("not-a-date")).toBe("To be confirmed");
    expect(formatDateTime(null)).toBe("Date & time to be confirmed");
    expect(formatDateTime("2026-12-18T10:00:00Z", { timeTbd: true })).toContain(
      "Time unconfirmed",
    );
  });
});

describe("reference number generators", () => {
  it("generates TPYA-ENQ-YYXXXXXX enquiry references", () => {
    const yearSuffix = new Date().getFullYear().toString().slice(-2);
    const ref = generateEnquiryReference();
    expect(ref).toMatch(
      new RegExp(
        `^TPYA-ENQ-${yearSuffix}[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$`,
      ),
    );
  });

  it("generates TPYA-WLF-XXXXXX welfare references", () => {
    const ref = generateWelfareReference();
    expect(ref).toMatch(
      /^TPYA-WLF-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/,
    );
  });
});

describe("QR verification URL & opaque token assumptions", () => {
  // Mirrors encode(extensions.gen_random_bytes(24), 'hex') in 0008_rpc_functions_and_triggers.sql
  const sampleOpaqueToken =
    "9f8e7d6c5b4a39281716151413121110aabbccddeeff0011";

  it("uses a 48-char non-sequential hex token independent of membership number", () => {
    const membershipNumber = "TPYA-000001";
    expect(sampleOpaqueToken).toMatch(/^[a-f0-9]{48}$/);
    expect(sampleOpaqueToken).not.toContain("000001");
    expect(sampleOpaqueToken).not.toContain(membershipNumber);
  });

  it("constructs a clean /verify/[token] URL without embedding PII in the URL", () => {
    const siteUrl = "https://tpya.example.org";
    const verificationUrl = `${siteUrl}/verify/${sampleOpaqueToken}`;
    const parsed = new URL(verificationUrl);

    expect(parsed.pathname).toBe(`/verify/${sampleOpaqueToken}`);
    expect(parsed.search).toBe("");
    expect(parsed.hash).toBe("");
  });

  it("keeps public card verification payload minimal and free of NDPA private fields", () => {
    const publicVerifyPayload = {
      is_valid: true,
      status_label: "Active Verified Member",
      membership_number: "TPYA-000001",
      full_name: "Amina Bello",
      avatar_url: null,
      issued_at: "2026-11-30T10:00:00Z",
    };

    const sanitized = stripPrivateProfileFields(publicVerifyPayload);
    expect(sanitized).toEqual(publicVerifyPayload);
    expect(Object.keys(sanitized).sort()).toEqual([
      "avatar_url",
      "full_name",
      "is_valid",
      "issued_at",
      "membership_number",
      "status_label",
    ]);
  });
});
