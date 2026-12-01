import { describe, expect, it } from "vitest";
import {
  buildStreetSelectOptions,
  matchCanonicalStreetName,
} from "@/lib/streets";

const SEEDED_STREETS = [
  { name: "Ndubuisi Kanu" },
  { name: "Eze Ukandu" },
  { name: "Bob Ogbuagu" },
  { name: "Bro Ben" },
  { name: "Ochendo" },
  { name: "Navy Captain" },
];

describe("estate street dropdown helpers", () => {
  it("matches existing street names case-insensitively to canonical labels", () => {
    expect(matchCanonicalStreetName(SEEDED_STREETS, "bro ben")).toBe("Bro Ben");
    expect(matchCanonicalStreetName(SEEDED_STREETS, "  Ochendo  ")).toBe(
      "Ochendo",
    );
    expect(matchCanonicalStreetName(SEEDED_STREETS, "")).toBe("");
    expect(matchCanonicalStreetName(SEEDED_STREETS, null)).toBe("");
  });

  it("preserves legacy/removed street names without duplicating active ones", () => {
    const activeMatch = buildStreetSelectOptions(SEEDED_STREETS, "bro ben");
    expect(activeMatch).toHaveLength(6);
    expect(activeMatch.map((o) => o.value)).toEqual(
      SEEDED_STREETS.map((s) => s.name),
    );

    const legacyValue = buildStreetSelectOptions(
      SEEDED_STREETS,
      "Old Hibiscus Lane",
    );
    expect(legacyValue).toHaveLength(7);
    expect(legacyValue[6]).toEqual({
      value: "Old Hibiscus Lane",
      label: "Old Hibiscus Lane (current)",
    });
  });
});
