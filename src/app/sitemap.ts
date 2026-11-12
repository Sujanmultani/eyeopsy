import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXT_PUBLIC_APP_URL || "https://eyeopsy.com";
  const now = new Date();

  const routes = [
    "",
    "/products",
    "/merchant/signup",
    "/login",
    "/about",
    "/contact",
    "/terms",
    "/privacy",
    "/refund-policy",
    "/shipping-policy",
  ];

  return routes.map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "" || route === "/products" ? "weekly" : "monthly",
    priority: route === "" ? 1.0 : route === "/products" ? 0.9 : 0.7,
  }));
}
