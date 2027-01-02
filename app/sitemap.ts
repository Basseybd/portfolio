import type { MetadataRoute } from "next";
import { apps, site } from "@/lib/content";

// Public pages only. Shared Scuff plans (/scuff/s/...) are other people's and stay out.
export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/work",
    ...apps.map((a) => `/work/${a.slug}`),
    "/life",
    "/photos",
    ...apps.flatMap((a) => (a.privacy ? [a.privacy] : [])),
    "/scuff/terms",
    "/scuff/support",
  ];
  return paths.map((path) => ({ url: `${site.url}${path}` }));
}
