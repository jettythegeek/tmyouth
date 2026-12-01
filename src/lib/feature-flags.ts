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
  committees: true,
  projects: true,
  documents: true,
  welfare_cases: true,
  dues_and_finance: true,
  polls: true,
};

export function parseFeatureFlags(raw: unknown): FeatureFlags {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ...DEFAULT_FEATURE_FLAGS };
  }
  const obj = raw as Record<string, unknown>;
  return {
    committees:
      typeof obj.committees === "boolean"
        ? obj.committees
        : DEFAULT_FEATURE_FLAGS.committees,
    projects:
      typeof obj.projects === "boolean"
        ? obj.projects
        : DEFAULT_FEATURE_FLAGS.projects,
    documents:
      typeof obj.documents === "boolean"
        ? obj.documents
        : DEFAULT_FEATURE_FLAGS.documents,
    welfare_cases:
      typeof obj.welfare_cases === "boolean"
        ? obj.welfare_cases
        : DEFAULT_FEATURE_FLAGS.welfare_cases,
    dues_and_finance:
      typeof obj.dues_and_finance === "boolean"
        ? obj.dues_and_finance
        : DEFAULT_FEATURE_FLAGS.dues_and_finance,
    polls:
      typeof obj.polls === "boolean" ? obj.polls : DEFAULT_FEATURE_FLAGS.polls,
  };
}

export function isFeatureEnabled(
  flags: FeatureFlags,
  key: FeatureFlagKey,
): boolean {
  return flags[key] === true;
}
