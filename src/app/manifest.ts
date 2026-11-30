import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    id: "/",
    name: "Trademore Progressive Youth Association (TPYA)",
    short_name: "TPYA Portal",
    description:
      "Official digital portal of Trademore Progressive Youth Association (TPYA) — verified membership, opportunities, youth enterprise marketplace, events, and community announcements.",
    start_url: "/",
    scope: "/",
    display: "standalone",
    display_override: ["standalone", "minimal-ui", "browser"],
    orientation: "portrait-primary",
    background_color: "#F1F8E7",
    theme_color: "#1C4425",
    categories: ["community", "social", "business", "productivity"],
    lang: "en-NG",
    dir: "ltr",
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icons/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
    ],
    shortcuts: [
      {
        name: "Announcements",
        short_name: "Notices",
        description: "Read official TPYA estate notices",
        url: "/announcements",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Opportunities",
        short_name: "Opps",
        description: "Jobs, scholarships, grants, and trainings",
        url: "/opportunities",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Youth Marketplace",
        short_name: "Market",
        description: "Discover and message youth-owned businesses",
        url: "/marketplace",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      {
        name: "Member Portal",
        short_name: "Portal",
        description: "Access your digital ID card, messages, and alerts",
        url: "/member/dashboard",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
    ],
  };
}
