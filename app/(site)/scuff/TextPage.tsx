import { site } from "@/lib/content";

export type TextSection = { title: string; body: string[] };

/** One of Scuff's plain reading pages: privacy, terms and help. The app and its App Store page link to them. */
export function TextPage({ title, updated, intro, sections, ask }: { title: string; updated?: string; intro?: string; sections: TextSection[]; ask: string }) {
  return (
    <section aria-labelledby="text-title" className="text-ink">
      <div className="page max-w-[44rem] py-24 sm:py-32">
        <p className="text-[0.95rem] text-steel">Scuff: Training Log</p>
        <h1
          id="text-title"
          className="mt-3 font-display text-[min(2.6rem,13.5vw)] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[3.3rem]"
        >
          {title}
        </h1>
        {updated ? <p className="mt-4 text-[0.95rem] text-steel">Last updated {updated}</p> : null}
        {intro ? <p className="mt-6 text-[1.0625rem] leading-relaxed text-steel">{intro}</p> : null}
        {sections.map((s) => (
          <div key={s.title} className="mt-12">
            <h2 className="font-display text-[1.45rem] font-medium leading-snug">{s.title}</h2>
            {s.body.map((p) => (
              <p key={p} className="mt-4 text-[1.0625rem] leading-relaxed text-steel">
                {p}
              </p>
            ))}
          </div>
        ))}
        <p className="mt-12 text-[1.0625rem] leading-relaxed text-steel">
          {ask}{" "}
          <a href={`mailto:${site.email}`} className="link break-all text-ink decoration-ink/40 hover:decoration-ink">
            {site.email}
          </a>
        </p>
      </div>
    </section>
  );
}
