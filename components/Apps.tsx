import AppPhone from "@/components/AppPhone";
import TestFlightForm from "@/components/TestFlightForm";
import { apps, appsIntro, sideBuilds } from "@/lib/content";

// The iPhone apps in beta, with a way to ask for a TestFlight invite.
export default function Apps() {
  if (apps.length === 0) return null;
  return (
    <section id="apps" aria-labelledby="apps-title" className="bg-paper">
      <div className="page py-20 sm:py-28">
        <div className="grid gap-5 lg:grid-cols-12 lg:gap-x-12">
          <h2
            id="apps-title"
            className="font-display text-[min(2.6rem,13.5vw)] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[3.25rem] lg:col-span-5"
          >
            {appsIntro.heading}
          </h2>
          <p className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-stone lg:col-span-6 lg:col-start-7 lg:pt-4">
            {appsIntro.body}
          </p>
        </div>

        <AppPhone apps={apps} />

        {sideBuilds.map((b) => (
          <div key={b.title} className="mt-14 grid gap-x-12 gap-y-4 border-t border-ink/20 pt-10 md:mt-20 lg:grid-cols-12">
            <h3 className="font-display text-[1.9rem] font-medium leading-[1.12] tracking-[-0.01em] sm:text-[2.3rem] lg:col-span-5">
              {b.title}
            </h3>
            <div className="lg:col-span-6 lg:col-start-7">
              <p className="text-[1.0625rem] leading-relaxed text-stone">{b.body}</p>
              <p className="label mt-3 text-stone">{b.stack}</p>
              <p className="mt-2 flex flex-wrap gap-x-6 text-[1rem]">
                <a href={b.live} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center decoration-ink hover:text-steel">
                  {b.liveLabel}
                </a>
                <a href={b.code} target="_blank" rel="noopener noreferrer" className="link inline-flex min-h-11 items-center decoration-rule hover:decoration-ink">
                  Source on GitHub
                </a>
              </p>
            </div>
          </div>
        ))}

        <div id="testflight" className="mt-12 grid grid-cols-1 gap-10 border-t border-ink/20 pt-12 lg:grid-cols-12 lg:gap-x-12">
          <div className="lg:col-span-5">
            <h3 className="font-display text-[1.9rem] font-medium leading-[1.12] tracking-[-0.01em] sm:text-[2.3rem]">
              {appsIntro.formHeading}
            </h3>
            <p className="mt-4 max-w-[28rem] text-[1.0625rem] leading-relaxed text-stone">{appsIntro.formBody}</p>
            {apps.map((a) =>
              a.beta ? (
                <p key={a.slug} className="mt-3 max-w-[28rem] text-[1.0625rem] leading-relaxed text-stone">
                  <a href={a.beta} target="_blank" rel="noopener noreferrer" className="link text-ink">
                    {a.name}
                  </a>{" "}
                  {appsIntro.open}
                </p>
              ) : null,
            )}
            <p className="mt-3 max-w-[28rem] text-[1.0625rem] leading-relaxed text-stone">{appsIntro.needs}</p>
          </div>
          <div className="lg:col-span-6 lg:col-start-7">
            <TestFlightForm />
          </div>
        </div>
      </div>
    </section>
  );
}
