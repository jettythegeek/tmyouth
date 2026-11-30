import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEATURE_FLAGS,
  isFeatureEnabled,
  parseFeatureFlags,
  type FeatureFlagKey,
} from "@/lib/feature-flags";

describe("DEFAULT_FEATURE_FLAGS", () => {
  it("defaults all 6 Phase 2/3 governance modules to false", () => {
    const keys: FeatureFlagKey[] = [
      "committees",
      "projects",
      "documents",
      "welfare_cases",
      "dues_and_finance",
      "polls",
    ];

    expect(Object.keys(DEFAULT_FEATURE_FLAGS).sort()).toEqual(
      [...keys].sort(),
    );
    for (const key of keys) {
      expect(DEFAULT_FEATURE_FLAGS[key]).toBe(false);
    }
  });
});

describe("parseFeatureFlags", () => {
  it("safely falls back to all false for null, undefined, arrays, and primitives", () => {
    expect(parseFeatureFlags(null)).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(undefined)).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags([])).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(["committees"])).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags("committees")).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(123)).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(true)).toEqual(DEFAULT_FEATURE_FLAGS);
  });

  it("selectively enables only strictly boolean true flags", () => {
    const parsed = parseFeatureFlags({
      committees: true,
      projects: "true", // non-boolean truthy must stay false
      documents: 1, // non-boolean truthy must stay false
      welfare_cases: true,
      dues_and_finance: false,
      unknown_flag: true,
    });

    expect(parsed).toEqual({
      committees: true,
      projects: false,
      documents: false,
      welfare_cases: true,
      dues_and_finance: false,
      polls: false,
    });
  });
});

describe("isFeatureEnabled", () => {
  it("returns true only when the requested flag is enabled", () => {
    const flags = parseFeatureFlags({
      committees: true,
      polls: true,
    });

    expect(isFeatureEnabled(flags, "committees")).toBe(true);
    expect(isFeatureEnabled(flags, "polls")).toBe(true);
    expect(isFeatureEnabled(flags, "projects")).toBe(false);
    expect(isFeatureEnabled(flags, "welfare_cases")).toBe(false);
    expect(isFeatureEnabled(flags, "dues_and_finance")).toBe(false);
    expect(isFeatureEnabled(flags, "documents")).toBe(false);
  });
});
