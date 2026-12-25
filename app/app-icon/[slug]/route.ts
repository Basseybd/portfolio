import { apps } from "@/lib/content";
import { fromApp } from "@/lib/fromApp";

// Each app's icon.
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return apps.map((a) => ({ slug: a.slug }));
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const app = apps.find((a) => a.slug === slug);
  if (!app) return new Response(null, { status: 404 });
  return fromApp(app.icon, "image/png", `/apps/${slug}-icon.webp`);
}
