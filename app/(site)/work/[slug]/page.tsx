import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { appPage, apps } from "@/lib/content";

export const dynamicParams = false;
export const generateStaticParams = () => apps.map((a) => ({ slug: a.slug }));

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const app = apps.find((a) => a.slug === slug);
  if (!app) return {};
  const title = `How ${app.name} is built | Bassey Duke`;
  return {
    title,
    description: `${app.line} ${app.body}`,
    alternates: { canonical: `/work/${app.slug}` },
  };
}

// One app: its recording at your own pace, the same thing in words, and how it's built.
export default async function AppPage({ params }: Props) {
  const { slug } = await params;
  const app = apps.find((a) => a.slug === slug);
  if (!app) notFound();
  return (
    <article aria-labelledby="app-title" className="page grid gap-x-12 gap-y-14 pb-20 pt-12 sm:pb-28 sm:pt-20 md:grid-cols-12">
      <div className="md:col-span-7">
        <Link href="/work#apps" className="link inline-flex min-h-11 items-center text-[0.95rem] text-stone decoration-stone/50 hover:decoration-ink">
          {appPage.back}
        </Link>
        <h1 id="app-title" className="mt-4 font-display text-[3.2rem] font-medium leading-[1.02] tracking-[-0.02em] sm:text-[4.5rem]">
          {app.name}
        </h1>
        <p className="mt-4 max-w-[24ch] font-display text-[1.6rem] leading-[1.25] sm:text-[1.9rem]">{app.line}</p>
        <p className="mt-4 max-w-[34rem] text-[1.0625rem] leading-relaxed text-stone">{app.body}</p>
        <p className="label mt-4 text-stone">{app.story.stack}</p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
          {app.beta ? (
            <a href={app.beta} target="_blank" rel="noopener noreferrer" className="btn px-6 py-3.5 text-[1rem] font-medium">
              {appPage.join}
            </a>
          ) : (
            <Link href={`/work?app=${app.slug}#testflight`} className="btn px-6 py-3.5 text-[1rem] font-medium">
              {appPage.join}
            </Link>
          )}
          {app.privacy && (
            <Link href={app.privacy} className="link inline-flex min-h-11 items-center text-[0.95rem] text-stone decoration-stone/50 hover:decoration-ink">
              Privacy policy
            </Link>
          )}
        </div>
      </div>

      <div className="md:col-span-5 md:col-start-8 md:row-span-2">
        <div className="md:sticky md:top-24">
          <div className="app-phone">
            <div className="app-screen">
              <video
                controls
                muted
                playsInline
                preload="none"
                poster={app.still ? `/app-still/${app.slug}` : `/apps/${app.slug}-780.webp`}
                aria-label={`A silent recording of ${app.name}`}
                aria-describedby="app-steps"
                className="absolute inset-0 h-full w-full object-cover"
              >
                {app.demo && <source src={app.demo} type="video/mp4" />}
                {app.demoCopy && <source src={app.demoCopy} type="video/mp4" />}
              </video>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-[38rem] md:col-span-7">
        <h2 className="font-display text-[1.6rem] font-medium leading-snug">{appPage.steps}</h2>
        <ol id="app-steps" className="mt-4 list-decimal space-y-2.5 pl-5 text-[1.0625rem] leading-relaxed text-stone">
          {app.story.steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {app.story.parts.map((p) => (
          <section key={p.title} className="mt-11">
            <h2 className="font-display text-[1.6rem] font-medium leading-snug">{p.title}</h2>
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-stone">{p.body}</p>
          </section>
        ))}
      </div>
    </article>
  );
}
