export interface EdgeAuthResponse<T extends Record<string, unknown> = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T & {
    error?: string;
    fieldErrors?: Record<string, string>;
  };
}

/**
 * Calls the `auth-phone-onboarding` Supabase Edge Function using the publishable
 * `apikey` header (without passing `Authorization: Bearer sb_publishable_...`).
 */
export async function callAuthPhoneOnboarding<
  T extends Record<string, unknown> = Record<string, unknown>,
>(payload: Record<string, unknown>): Promise<EdgeAuthResponse<T>> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    return {
      ok: false,
      status: 500,
      data: {
        error: "Supabase configuration is missing on the server.",
      } as EdgeAuthResponse<T>["data"],
    };
  }

  try {
    const res = await fetch(
      `${supabaseUrl.replace(/\/$/, "")}/functions/v1/auth-phone-onboarding`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          apikey: publishableKey,
        },
        body: JSON.stringify(payload),
        cache: "no-store",
      },
    );

    const parsed = (await res.json().catch(() => ({}))) as EdgeAuthResponse<T>["data"];
    return {
      ok: res.ok,
      status: res.status,
      data: parsed,
    };
  } catch {
    return {
      ok: false,
      status: 502,
      data: {
        error:
          "Unable to reach the authentication service. Please try again in a moment.",
      } as EdgeAuthResponse<T>["data"],
    };
  }
}
