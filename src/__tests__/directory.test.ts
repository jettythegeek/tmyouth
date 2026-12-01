import { describe, expect, it } from "vitest";
import {
  DIRECTORY_PROFILE_SELECT,
  getMemberInitials,
  getMemberProfileSegment,
  getSocialHostLabel,
  toSafeHttpUrl,
  toSafeTelHref,
} from "@/lib/directory";

describe("directory helpers", () => {
  it("selects only anon-safe public profile columns", () => {
    const columns = DIRECTORY_PROFILE_SELECT.split(",").map((c) => c.trim());
    const forbidden = [
      "membership_number",
      "gender",
      "state_of_origin",
      "date_of_birth",
      "street_name",
      "house_number",
      "phone",
      "email",
      "whatsapp_number",
    ];
    for (const col of forbidden) {
      expect(columns).not.toContain(col);
    }
    expect(columns).toContain("id");
    expect(columns).toContain("full_name");
    expect(columns).toContain("username");
    expect(columns).toContain("committee_interests");
    expect(columns).toContain("interests");
  });

  it("prefers normalized valid username for profile segment and falls back to id", () => {
    expect(
      getMemberProfileSegment({
        id: "550e8400-e29b-41d4-a716-446655440000",
        username: "@Chidi.Okafor",
      }),
    ).toBe("chidi.okafor");

    expect(
      getMemberProfileSegment({
        id: "550e8400-e29b-41d4-a716-446655440000",
        username: null,
      }),
    ).toBe("550e8400-e29b-41d4-a716-446655440000");

    expect(
      getMemberProfileSegment({
        id: "550e8400-e29b-41d4-a716-446655440000",
        username: "bad..name",
      }),
    ).toBe("550e8400-e29b-41d4-a716-446655440000");
  });

  it("extracts up to two uppercase initials safely", () => {
    expect(getMemberInitials("Chidi Okafor")).toBe("CO");
    expect(getMemberInitials("Ada")).toBe("A");
    expect(getMemberInitials("  ")).toBe("TM");
    expect(getMemberInitials(null)).toBe("TM");
  });

  it("sanitizes external URLs and phone links", () => {
    expect(toSafeHttpUrl("https://instagram.com/tpya")).toBe(
      "https://instagram.com/tpya",
    );
    expect(toSafeHttpUrl("javascript:alert(1)")).toBeNull();
    expect(toSafeHttpUrl("not a url")).toBeNull();

    expect(toSafeTelHref("+234 803 123 4567")).toBe("tel:+2348031234567");
    expect(toSafeTelHref("123")).toBeNull();
    expect(toSafeTelHref(null)).toBeNull();

    expect(getSocialHostLabel("https://www.linkedin.com/in/chidi")).toBe(
      "linkedin.com",
    );
  });
});
