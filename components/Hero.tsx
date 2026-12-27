import { preload } from "react-dom";
import CutIn from "@/components/CutIn";
import GlyphPortrait from "@/components/GlyphPortrait";
import { portrait, site } from "@/lib/content";

// The portrait runs to the edge of the screen: full width at the top on phones,
// a square as tall as the first screen on the right on wide ones. Once the screen is
// wider than the page it comes in to the page's right margin, so on a big monitor it
// stays beside the name instead of drifting off to the edge.
export default function Hero() {
  // On its way before the scripts are, so the portrait starts sooner.
  preload(portrait.src, { as: "fetch", crossOrigin: "anonymous" });
  return (
    <section
      id="top"
      aria-labelledby="hero-name"
      className="flex flex-col-reverse md:grid md:grid-cols-[minmax(0,1fr)_min(58vw,max(34rem,calc(100svh-4rem)))] md:items-stretch min-[1480px]:mx-auto min-[1480px]:min-h-[calc(100svh-4rem)] min-[1480px]:max-w-page min-[1480px]:grid-cols-[minmax(0,1fr)_min(44.5rem,calc(100svh-7rem))] min-[1480px]:items-center min-[1480px]:gap-x-10 min-[1480px]:pr-12"
    >
      {/* Same left gutter as .page. */}
      <div className="page flex flex-col justify-center pt-5 md:mx-0 md:max-w-none md:py-12 md:pl-[2rem] lg:pl-[max(3rem,calc((100vw-84rem)/2+3rem))] md:pr-8 lg:pr-10 min-[1480px]:!pl-12 min-[1480px]:!py-6 min-[1480px]:!pr-0">
        <h1
          id="hero-name"
          className="whitespace-nowrap font-display text-[min(15.2vw,7rem)] font-medium leading-[0.98] tracking-[-0.03em] md:text-[clamp(min(4.6rem,9.6vw),min(9vw,17svh),9rem)] md:leading-[0.9] max-md:[&>span]:inline"
        >
          <CutIn lines={["Bassey", "Duke"]} />
        </h1>

        <p className="mt-6 max-w-[21ch] font-display text-[clamp(1.6rem,3vw,2.4rem)] leading-[1.22] md:mt-10">
          I build AI features people actually use, and the systems that keep
          them running.
        </p>

        <p className="mt-4 max-w-[27rem] text-[1.0625rem] leading-relaxed text-stone md:mt-6">
          Senior software engineer at Capital One and a photographer on the
          side, based in New York.
        </p>

        <div className="mt-5 flex flex-wrap gap-3 md:mt-9">
          <a href="#contact" className="btn px-6 py-3.5 md:max-lg:px-4 text-[1rem] font-medium">
            Get in touch
          </a>
          <a
            href={site.resume}
            target="_blank"
            rel="noopener noreferrer"
            className="border border-ink/80 px-6 py-3.5 md:max-lg:px-4 text-[1rem] font-medium transition-colors duration-200 hover:bg-ink hover:text-paper"
          >
            View résumé
          </a>
        </div>
      </div>

      <GlyphPortrait src={portrait.src} alt={portrait.alt} />
    </section>
  );
}
