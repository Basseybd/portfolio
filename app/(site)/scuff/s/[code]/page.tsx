import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { site } from "@/lib/content";
import { IMPORT_SCHEME, WEB_APP_IMPORT, getShare, readCode, type Item } from "@/lib/scuff-share";

// Always fresh: when someone stops sharing in the app, this page must stop at once.
export const dynamic = "force-dynamic";

type Props = { params: Promise<{ code: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code: raw } = await params;
  const code = readCode(raw);
  const found = code ? await getShare(code) : null;
  const title = found?.status === "ok" ? `${found.view.name} on Scuff` : "Shared on Scuff";
  const description = "A workout shared from the Scuff training app.";
  return {
    title,
    description,
    robots: { index: false, follow: false },
    openGraph: { title, description, siteName: "Scuff" },
    twitter: { card: "summary", title, description },
  };
}

const rowText = "text-[1.0625rem] leading-relaxed";

function Row({ item, block }: { item: Item; block?: string }) {
  const note = item.note.join(" · ");
  return (
    <li className="border-t border-rule py-4 first:border-t-0">
      <div className="flex items-baseline justify-between gap-4">
        <p className={`${rowText} min-w-0 break-words text-ink`}>
          {block ? <span className="mr-2 text-[0.8rem] uppercase tracking-[0.08em] text-stone">{block}</span> : null}
          {item.name}
        </p>
        {item.detail ? <p className={`${rowText} shrink-0 tabular-nums text-ink`}>{item.detail}</p> : null}
      </div>
      {note ? <p className="mt-1 break-words text-[0.95rem] text-stone">{note}</p> : null}
      {item.cue ? <p className="mt-1 break-words text-[0.95rem] text-steel">{item.cue}</p> : null}
    </li>
  );
}

function Shell({ children, label }: { children: React.ReactNode; label?: string }) {
  return (
    <section aria-labelledby="share-title" className="text-ink">
      <div className="page min-h-[75svh] sm:min-h-[82svh] max-w-[44rem] py-24 sm:py-32">
        <p className="text-[0.95rem] text-steel">{label ?? "Shared from Scuff"}</p>
        {children}
      </div>
    </section>
  );
}

export default async function SharedPlanPage({ params }: Props) {
  const { code: raw } = await params;
  const code = readCode(raw);
  if (!code) notFound();
  const found = await getShare(code);
  if (found.status === "missing") notFound();

  if (found.status === "down") {
    return (
      <Shell>
        <h1
          id="share-title"
          className="mt-3 font-display text-[2.2rem] font-medium leading-[1.1] tracking-[-0.015em] sm:text-[2.8rem]"
        >
          Can’t reach Scuff right now
        </h1>
        <p className="mt-5 text-[1.0625rem] leading-relaxed text-steel">
          The link is probably fine. The server that holds it did not answer. Give it a minute and try again.
        </p>
        <p className="mt-6">
          <a href={`/scuff/s/${code}`} className="link text-[1.0625rem] text-ink decoration-ink/40 hover:decoration-ink">
            Try again
          </a>
        </p>
      </Shell>
    );
  }

  const v = found.view;
  const summary =
    v.kind === "workout"
      ? `Workout, ${v.items.length} ${v.items.length === 1 ? "exercise" : "exercises"}`
      : `Routine, ${v.days.length} ${v.days.length === 1 ? "day" : "days"}`;

  return (
    <Shell>
      <h1
        id="share-title"
        className="mt-3 break-words font-display text-[2.4rem] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[3.1rem]"
      >
        {v.name}
      </h1>
      {v.by ? <p className="mt-3 break-words text-[1.0625rem] text-steel">by {v.by}</p> : null}
      <p className="mt-2 text-[0.95rem] text-stone">{summary}</p>

      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-4">
        <a
          href={`${IMPORT_SCHEME}${code}`}
          className="btn-chrome inline-flex min-h-12 items-center rounded-full px-7 text-[1rem] font-medium"
        >
          Open in Scuff
        </a>
        <a
          href={`${WEB_APP_IMPORT}${code}`}
          className="link text-[1.0625rem] text-ink decoration-ink/40 hover:decoration-ink"
        >
          Open in the web app
        </a>
      </div>
      <p className="mt-4 text-[0.95rem] text-stone">Open in Scuff needs the app on this iPhone.</p>

      {v.kind === "workout" ? (
        <ol className="mt-12 border-y border-rule">
          {v.items.map((item, i) => (
            <Row key={i} item={item} />
          ))}
        </ol>
      ) : (
        v.days.map((day, d) => (
          <div key={d} className="mt-12">
            <h2 className="break-words font-display text-[1.45rem] font-medium leading-snug">{day.name}</h2>
            {day.items.length === 0 ? (
              <p className="mt-3 text-[1.0625rem] text-stone">Nothing in this day.</p>
            ) : (
              <ol className="mt-3 border-y border-rule">
                {day.items.map((item, i) => (
                  <Row key={i} item={item} block={item.block} />
                ))}
              </ol>
            )}
          </div>
        ))
      )}

      <p className="mt-14 text-[0.9rem] text-stone">
        This was shared by someone using Scuff, and the words are theirs.{" "}
        <a
          href={`mailto:${site.email}?subject=${encodeURIComponent(`Report Scuff link ${code}`)}`}
          className="link decoration-stone/50 hover:text-ink"
        >
          Report this page
        </a>
      </p>
    </Shell>
  );
}
