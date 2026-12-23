import { apps } from "@/lib/content";

// Each app's icon, straight from the app. An app's own site is built from its GitHub
// main branch, so a new icon there shows up here within the hour with nothing to copy.
// If the app has no open site, or it doesn't answer with a picture, the copy in
// public/apps stands in.
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return apps.map((a) => ({ slug: a.slug }));
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const app = apps.find((a) => a.slug === slug);
  if (!app) return new Response(null, { status: 404 });
  if (app.icon) {
    try {
      const live = await fetch(app.icon, { redirect: "error", signal: AbortSignal.timeout(5000), next: { revalidate } });
      if (live.ok && live.headers.get("content-type") === "image/png") {
        const picture = await live.arrayBuffer();
        if (picture.byteLength < 500_000) return new Response(picture, { headers: { "Content-Type": "image/png" } });
      }
    } catch {
      // The copy below stands in.
    }
  }
  return new Response(null, { status: 307, headers: { Location: `/apps/${slug}-icon.webp` } });
}
