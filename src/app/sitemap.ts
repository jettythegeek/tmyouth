import type { MetadataRoute } from "next";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

function getBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ||
    "http://localhost:3000"
  );
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getBaseUrl();
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${baseUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1 },
    { url: `${baseUrl}/about`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/constitution`, lastModified: now, changeFrequency: "monthly", priority: 0.7 },
    { url: `${baseUrl}/announcements`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/opportunities`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/marketplace`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/events`, lastModified: now, changeFrequency: "daily", priority: 0.8 },
    { url: `${baseUrl}/contact`, lastModified: now, changeFrequency: "monthly", priority: 0.6 },
    { url: `${baseUrl}/join`, lastModified: now, changeFrequency: "monthly", priority: 0.8 },
    { url: `${baseUrl}/privacy`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
    { url: `${baseUrl}/terms`, lastModified: now, changeFrequency: "yearly", priority: 0.4 },
  ];

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return staticRoutes;
  }

  try {
    const supabase = createClient<Database>(supabaseUrl, supabaseKey);
    const [announcementsRes, opportunitiesRes, businessesRes, eventsRes] =
      await Promise.all([
        supabase
          .from("announcements")
          .select("slug, updated_at")
          .eq("status", "published")
          .eq("audience", "public")
          .limit(100),
        supabase
          .from("opportunities")
          .select("slug, updated_at")
          .eq("status", "published")
          .limit(100),
        supabase
          .from("businesses")
          .select("slug, updated_at")
          .eq("status", "published")
          .limit(100),
        supabase
          .from("events")
          .select("slug, updated_at")
          .in("status", ["published", "completed"])
          .eq("visibility", "public")
          .limit(100),
      ]);

    const dynamicRoutes: MetadataRoute.Sitemap = [
      ...(announcementsRes.data ?? []).map((item) => ({
        url: `${baseUrl}/announcements/${item.slug}`,
        lastModified: new Date(item.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...(opportunitiesRes.data ?? []).map((item) => ({
        url: `${baseUrl}/opportunities/${item.slug}`,
        lastModified: new Date(item.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...(businessesRes.data ?? []).map((item) => ({
        url: `${baseUrl}/marketplace/${item.slug}`,
        lastModified: new Date(item.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
      ...(eventsRes.data ?? []).map((item) => ({
        url: `${baseUrl}/events/${item.slug}`,
        lastModified: new Date(item.updated_at),
        changeFrequency: "weekly" as const,
        priority: 0.7,
      })),
    ];

    return [...staticRoutes, ...dynamicRoutes];
  } catch {
    return staticRoutes;
  }
}
