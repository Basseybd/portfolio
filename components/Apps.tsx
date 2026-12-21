import Link from "next/link";
import TestFlightForm from "@/components/TestFlightForm";
import { apps, appsIntro } from "@/lib/content";

// The iPhone apps in beta, with a way to ask for a TestFlight invite.
export default function Apps() {
  if (apps.length === 0) return null;
  return (
    <section id="apps" aria-labelledby="apps-title" className="bg-paper">
      <div className="page py-24 sm:py-32">
        <div className="grid gap-5 lg:grid-cols-12 lg:gap-x-12">
          <h2
            id="apps-title"
            className="font-display text-[2.6rem] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[3.25rem] lg:col-span-5"
          >
            {appsIntro.heading}
          </h2>
          <p className="max-w-[32rem] text-[1.0625rem] leading-relaxed text-stone lg:col-span-6 lg:col-start-7 lg:pt-4">
            {appsIntro.body}
          </p>
        </div>

        <ul className="mt-14 grid gap-12 md:grid-cols-3 md:gap-x-10 lg:gap-x-16">
          {apps.map((a) => (
            <li key={a.slug} className="grid grid-cols-[8.75rem_1fr] items-center gap-x-6 md:block">
              <div className="chrome-bezel overflow-hidden rounded-[1.35rem] p-[3px] md:rounded-[2.4rem] md:p-[5px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={`/apps/${a.slug}-780.webp`}
                  srcSet={`/apps/${a.slug}-390.webp 390w, /apps/${a.slug}-780.webp 780w`}
                  sizes="(min-width: 1024px) 340px, (min-width: 768px) 30vw, 140px"
                  width={780}
                  height={1688}
                  alt={a.alt}
                  loading="lazy"
                  decoding="async"
                  className="block h-auto w-full rounded-[1.2rem] md:rounded-[2.1rem]"
                />
              </div>
              <div className="md:mt-8">
                <h3 className="flex items-center gap-3 font-display text-[1.6rem] font-medium leading-tight">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={`/apps/${a.slug}-icon.webp`}
                    width={192}
                    height={192}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="h-9 w-9 rounded-[0.55rem]"
                  />
                  {a.name}
                </h3>
                <p className="mt-3 font-display text-[1.15rem] leading-snug">{a.line}</p>
                <p className="mt-2 text-[1rem] leading-relaxed text-stone">{a.body}</p>
                {a.privacy && (
                  <Link
                    href={a.privacy}
                    className="link mt-1 inline-flex min-h-11 items-center text-[0.95rem] text-stone decoration-rule hover:decoration-ink"
                    aria-label={`${a.name} privacy policy`}
                  >
                    Privacy
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ul>

        <div id="testflight" className="mt-20 grid gap-10 border-t border-ink/20 pt-12 lg:grid-cols-12 lg:gap-x-12">
          <div className="lg:col-span-5">
            <h3 className="font-display text-[1.9rem] font-medium leading-[1.12] tracking-[-0.01em] sm:text-[2.3rem]">
              {appsIntro.formHeading}
            </h3>
            <p className="mt-4 max-w-[28rem] text-[1.0625rem] leading-relaxed text-stone">{appsIntro.formBody}</p>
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
