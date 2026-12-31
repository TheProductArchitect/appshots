import type { MetadataRoute } from "next";

export const dynamic = "force-static";

const BASE_URL = "https://theproductarchitect.github.io/appshots";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["/", "/sizes/", "/feature-graphic/", "/about/"].map(path => ({
    url: BASE_URL + path,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1 : 0.7,
  }));
}
