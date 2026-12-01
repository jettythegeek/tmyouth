import { describe, expect, it } from "vitest";
import {
  DEFAULT_FEATURE_FLAGS,
  isFeatureEnabled,
  parseFeatureFlags,
  type FeatureFlagKey,
} from "@/lib/feature-flags";

describe("DEFAULT_FEATURE_FLAGS", () => {
  it("enables all 6 platform governance modules by default", () => {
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
      expect(DEFAULT_FEATURE_FLAGS[key]).toBe(true);
    }
  });
});

describe("parseFeatureFlags", () => {
  it("safely falls back to DEFAULT_FEATURE_FLAGS for null, undefined, arrays, and primitives", () => {
    expect(parseFeatureFlags(null)).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(undefined)).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags([])).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(["committees"])).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags("committees")).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(123)).toEqual(DEFAULT_FEATURE_FLAGS);
    expect(parseFeatureFlags(true)).toEqual(DEFAULT_FEATURE_FLAGS);
  });

  it("respects explicit boolean false toggles and ignores non-boolean values", () => {
    const parsed = parseFeatureFlags({
      committees: true,
      projects: "false", // non-boolean falls back to default (true)
      documents: 0, // non-boolean falls back to default (true)
      welfare_cases: false,
      dues_and_finance: false,
      polls: true,
      unknown_flag: false,
    });

    expect(parsed).toEqual({
      committees: true,
      projects: true,
      documents: true,
      welfare_cases: false,
      dues_and_finance: false,
      polls: true,
    });
  });
});

describe("isFeatureEnabled", () => {
  it("returns true only when the requested flag is enabled", () => {
    const flags = parseFeatureFlags({
      committees: true,
      polls: true,
      projects: false,
      welfare_cases: false,
      dues_and_finance: false,
      documents: false,
    });

    expect(isFeatureEnabled(flags, "committees")).toBe(true);
    expect(isFeatureEnabled(flags, "polls")).toBe(true);
    expect(isFeatureEnabled(flags, "projects")).toBe(false);
    expect(isFeatureEnabled(flags, "welfare_cases")).toBe(false);
    expect(isFeatureEnabled(flags, "dues_and_finance")).toBe(false);
    expect(isFeatureEnabled(flags, "documents")).toBe(false);
  });
});
