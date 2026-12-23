import { apps } from "@/lib/content";
import { fromApp } from "@/lib/fromApp";

// The picture an app shows before its recording plays, for apps that publish one.
export const revalidate = 3600;
export const dynamicParams = false;

export function generateStaticParams() {
  return apps.filter((a) => a.still).map((a) => ({ slug: a.slug }));
}

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const app = apps.find((a) => a.slug === slug);
  if (!app) return new Response(null, { status: 404 });
  return fromApp(app.still, "image/jpeg", `/apps/${slug}-780.webp`);
}
