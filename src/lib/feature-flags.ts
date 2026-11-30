export interface FeatureFlags {
  committees: boolean;
  projects: boolean;
  documents: boolean;
  welfare_cases: boolean;
  dues_and_finance: boolean;
  polls: boolean;
}

export type FeatureFlagKey = keyof FeatureFlags;

export const DEFAULT_FEATURE_FLAGS: FeatureFlags = {
  committees: false,
  projects: false,
  documents: false,
  welfare_cases: false,
  dues_and_finance: false,
  polls: false,
};

export function parseFeatureFlags(raw: unknown): FeatureFlags {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_FEATURE_FLAGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    committees: obj.committees === true,
    projects: obj.projects === true,
    documents: obj.documents === true,
    welfare_cases: obj.welfare_cases === true,
    dues_and_finance: obj.dues_and_finance === true,
    polls: obj.polls === true,
  };
}

export function isFeatureEnabled(
  flags: FeatureFlags,
  key: FeatureFlagKey,
): boolean {
  return flags[key] === true;
}
