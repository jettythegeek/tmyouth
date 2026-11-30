import { hasAnyPermission, hasPermission, type PermissionCode } from "@/lib/auth";

/**
 * Escapes a single CSV cell against CSV formula injection (=, +, -, @, tab, CR)
 * and RFC 4180 quoting.
 */
export function escapeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '""';
  let str = String(value);
  // Prevent spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  const escaped = str.replaceAll('"', '""');
  return `"${escaped}"`;
}

export function buildCsvDocument(headers: string[], rows: unknown[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(",");
  const dataLines = rows.map((row) => row.map(escapeCsvCell).join(","));
  return [headerLine, ...dataLines].join("\r\n");
}

export function getSearchParamValue(
  value: string | string[] | undefined,
  fallback = "",
): string {
  if (Array.isArray(value)) return value[0] ?? fallback;
  return typeof value === "string" ? value : fallback;
}

export function getPageNumber(value: string | string[] | undefined): number {
  const raw = Number.parseInt(getSearchParamValue(value, "1"), 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 1;
}

export function checkPermissionGate(
  permissions: readonly string[],
  opts: { permission?: PermissionCode; anyPermission?: PermissionCode[] },
): boolean {
  if (opts.permission) {
    return hasPermission(permissions, opts.permission);
  }
  if (opts.anyPermission && opts.anyPermission.length > 0) {
    return hasAnyPermission(permissions, opts.anyPermission);
  }
  return true;
}

export function createAdminSlug(title: string): string {
  const base = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 56);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base || "item"}-${suffix}`;
}

export function buildAdminRedirectUrl(
  path: string,
  params: Record<string, string | undefined>,
): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v) sp.set(k, v);
  }
  const qs = sp.toString();
  return qs ? `${path}?${qs}` : path;
}
