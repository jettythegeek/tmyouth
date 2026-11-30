import { createClient } from "npm:@supabase/supabase-js@2";

const SYNTHETIC_DOMAIN = "@users.tpya.internal";

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function getEnvKey(jsonEnvName: string, legacyEnvName: string): string {
  const jsonRaw = Deno.env.get(jsonEnvName);
  if (jsonRaw) {
    try {
      const parsed = JSON.parse(jsonRaw) as Record<string, string>;
      if (parsed.default) return parsed.default;
      const first = Object.values(parsed)[0];
      if (first) return first;
    } catch {
      // Fallback to legacy key
    }
  }
  return Deno.env.get(legacyEnvName) ?? "";
}

function normalizeUsername(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

function isValidUsername(username: string): boolean {
  return (
    /^[a-z0-9._]{3,30}$/.test(username) &&
    !username.startsWith(".") &&
    !username.endsWith(".") &&
    !username.includes("..")
  );
}

function normalizePhone(raw: string): string | null {
  const trimmed = raw.trim();
  const digits = trimmed.replace(/\D/g, "");
  if (!digits) return null;

  if (trimmed.startsWith("+")) {
    return /^\+\d{8,15}$/.test(`+${digits}`) ? `+${digits}` : null;
  }
  if (/^0[789][01]\d{8}$/.test(digits)) {
    return `+234${digits.slice(1)}`;
  }
  if (/^234\d{10}$/.test(digits)) {
    return `+${digits}`;
  }
  if (digits.length >= 8 && digits.length <= 15) {
    return `+${digits}`;
  }
  return null;
}

Deno.serve(async (req: Request) => {
  if (req.method !== "POST") {
    return jsonResponse({ error: "Method not allowed" }, 405);
  }

  const supabaseUrl = Deno.env.get("SUPABASE_URL") ?? "";
  const secretKey = getEnvKey(
    "SUPABASE_SECRET_KEYS",
    "SUPABASE_SERVICE_ROLE_KEY",
  );
  const publishableKey = getEnvKey(
    "SUPABASE_PUBLISHABLE_KEYS",
    "SUPABASE_ANON_KEY",
  );

  if (!supabaseUrl || !secretKey || !publishableKey) {
    return jsonResponse(
      { error: "Authentication service configuration is incomplete." },
      500,
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
  const supabasePublic = createClient(supabaseUrl, publishableKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ error: "Invalid JSON payload." }, 400);
  }

  const action = String(body.action ?? "");

  if (action === "check_username") {
    const clean = normalizeUsername(String(body.username ?? ""));
    if (!isValidUsername(clean)) {
      return jsonResponse({
        available: false,
        reason:
          "Use 3–30 lowercase letters, numbers, dots, or underscores.",
      });
    }

    const { data, error } = await supabaseAdmin
      .from("member_profiles")
      .select("id")
      .eq("username", clean)
      .limit(1)
      .maybeSingle();

    if (error) {
      return jsonResponse({ error: "Could not check username." }, 500);
    }

    return jsonResponse({ available: !data, username: clean });
  }

  if (action === "register") {
    const fullName = String(body.full_name ?? "").trim();
    const cleanUsername = normalizeUsername(String(body.username ?? ""));
    const normalizedPhone = normalizePhone(String(body.phone ?? ""));
    const rawEmail = String(body.email ?? "").trim().toLowerCase();
    const password = String(body.password ?? "");

    const fieldErrors: Record<string, string> = {};
    if (fullName.length < 2) {
      fieldErrors.full_name = "Full name must be at least 2 characters.";
    }
    if (!isValidUsername(cleanUsername)) {
      fieldErrors.username =
        "Username must be 3–30 characters using lowercase letters, numbers, dots, or underscores.";
    }
    if (!normalizedPhone) {
      fieldErrors.phone = "Enter a valid Nigerian or international phone number.";
    }
    if (password.length < 8) {
      fieldErrors.password = "Password must be at least 8 characters.";
    }
    if (rawEmail) {
      const emailOk =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rawEmail) &&
        !rawEmail.endsWith(SYNTHETIC_DOMAIN);
      if (!emailOk) {
        fieldErrors.email = "Enter a valid email address or leave it blank.";
      }
    }

    if (Object.keys(fieldErrors).length > 0 || !normalizedPhone) {
      return jsonResponse(
        {
          error: Object.values(fieldErrors)[0] ?? "Invalid registration details.",
          fieldErrors,
        },
        400,
      );
    }

    const [usernameMatch, phoneMatch, emailMatch] = await Promise.all([
      supabaseAdmin
        .from("member_profiles")
        .select("id")
        .eq("username", cleanUsername)
        .limit(1)
        .maybeSingle(),
      supabaseAdmin
        .from("member_private_details")
        .select("user_id")
        .eq("phone_normalized", normalizedPhone)
        .limit(1)
        .maybeSingle(),
      rawEmail
        ? supabaseAdmin
            .from("member_private_details")
            .select("user_id")
            .eq("email", rawEmail)
            .limit(1)
            .maybeSingle()
        : Promise.resolve({ data: null, error: null }),
    ]);

    const conflictErrors: Record<string, string> = {};
    if (usernameMatch.data) {
      conflictErrors.username = `Username "@${cleanUsername}" is already taken.`;
    }
    if (phoneMatch.data) {
      conflictErrors.phone =
        "An account with this phone number already exists. Try signing in instead.";
    }
    if (emailMatch.data) {
      conflictErrors.email =
        "An account with this email already exists. Try signing in instead.";
    }

    if (Object.keys(conflictErrors).length > 0) {
      return jsonResponse(
        {
          error: Object.values(conflictErrors)[0],
          fieldErrors: conflictErrors,
        },
        409,
      );
    }

    const digitsOnly = normalizedPhone.replace(/\D/g, "");
    const authEmail = rawEmail || `phone.${digitsOnly}${SYNTHETIC_DOMAIN}`;

    const { data: created, error: createError } =
      await supabaseAdmin.auth.admin.createUser({
        email: authEmail,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: fullName,
          username: cleanUsername,
          phone: normalizedPhone,
          has_real_email: Boolean(rawEmail),
        },
        app_metadata: {
          has_real_email: Boolean(rawEmail),
        },
      });

    if (createError || !created.user) {
      return jsonResponse(
        {
          error:
            createError?.message?.toLowerCase().includes("already")
              ? "An account with this phone number or email already exists. Try signing in instead."
              : createError?.message || "Could not create your account.",
        },
        409,
      );
    }

    const { data: sessionData, error: sessionError } =
      await supabasePublic.auth.signInWithPassword({
        email: authEmail,
        password,
      });

    if (sessionError || !sessionData.session) {
      return jsonResponse(
        {
          error:
            "Account created, but automatic sign-in failed. Please sign in on the Login page.",
        },
        500,
      );
    }

    return jsonResponse({
      user_id: created.user.id,
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
      has_real_email: Boolean(rawEmail),
      normalized_phone: normalizedPhone,
      username: cleanUsername,
    });
  }

  if (action === "signin") {
    const rawIdentifier = String(body.identifier ?? "").trim();
    const password = String(body.password ?? "");

    if (rawIdentifier.length < 3 || password.length < 6) {
      return jsonResponse(
        { error: "Invalid phone number, username, email, or password." },
        401,
      );
    }

    let authEmail: string | null = null;

    if (rawIdentifier.includes("@") && !rawIdentifier.startsWith("@")) {
      const lowered = rawIdentifier.toLowerCase();
      if (!lowered.endsWith(SYNTHETIC_DOMAIN)) {
        authEmail = lowered;
      }
    } else if (/^[\d+\s()-]{7,24}$/.test(rawIdentifier)) {
      const normPhone = normalizePhone(rawIdentifier);
      if (normPhone) {
        const { data: priv } = await supabaseAdmin
          .from("member_private_details")
          .select("user_id")
          .eq("phone_normalized", normPhone)
          .limit(1)
          .maybeSingle();

        if (priv?.user_id) {
          const { data: userRes } =
            await supabaseAdmin.auth.admin.getUserById(priv.user_id);
          authEmail = userRes.user?.email ?? null;
        }
      }
    } else {
      const cleanUsername = normalizeUsername(rawIdentifier);
      if (cleanUsername.length >= 3) {
        const { data: prof } = await supabaseAdmin
          .from("member_profiles")
          .select("id")
          .eq("username", cleanUsername)
          .limit(1)
          .maybeSingle();

        if (prof?.id) {
          const { data: userRes } =
            await supabaseAdmin.auth.admin.getUserById(prof.id);
          authEmail = userRes.user?.email ?? null;
        }
      }
    }

    if (!authEmail) {
      return jsonResponse(
        { error: "Invalid phone number, username, email, or password." },
        401,
      );
    }

    const { data: sessionData, error: sessionError } =
      await supabasePublic.auth.signInWithPassword({
        email: authEmail,
        password,
      });

    if (sessionError || !sessionData.session) {
      return jsonResponse(
        { error: "Invalid phone number, username, email, or password." },
        401,
      );
    }

    return jsonResponse({
      user_id: sessionData.user.id,
      access_token: sessionData.session.access_token,
      refresh_token: sessionData.session.refresh_token,
    });
  }

  return jsonResponse({ error: "Unsupported action." }, 400);
});
