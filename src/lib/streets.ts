import type { SelectOption } from "@/components/ui/Select";

export interface EstateStreetOption {
  id: string;
  name: string;
  sort_order: number;
  is_active?: boolean;
}

/**
 * Matches a saved street name against the managed list (case-insensitively)
 * and returns the canonical street name if found, or the trimmed original value.
 */
export function matchCanonicalStreetName(
  streets: ReadonlyArray<Pick<EstateStreetOption, "name">>,
  currentValue?: string | null,
): string {
  const trimmed = (currentValue ?? "").trim();
  if (!trimmed) return "";
  const lower = trimmed.toLowerCase();
  const matched = streets.find((s) => s.name.trim().toLowerCase() === lower);
  return matched ? matched.name : trimmed;
}

/**
 * Builds `<Select>` options from active estate streets while preserving a
 * member's previously saved street value if it was later renamed or removed.
 */
export function buildStreetSelectOptions(
  streets: ReadonlyArray<Pick<EstateStreetOption, "name">>,
  currentValue?: string | null,
): SelectOption[] {
  const options: SelectOption[] = streets.map((street) => ({
    value: street.name,
    label: street.name,
  }));

  const trimmed = (currentValue ?? "").trim();
  if (trimmed) {
    const lower = trimmed.toLowerCase();
    const exists = streets.some((s) => s.name.trim().toLowerCase() === lower);
    if (!exists) {
      options.push({
        value: trimmed,
        label: `${trimmed} (current)`,
      });
    }
  }

  return options;
}
