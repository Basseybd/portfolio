import SettleHash from "@/components/SettleHash";
import { closet } from "@/lib/content";

// "Shop my closet" at the end of /life: one row per shop, each opening that app's page.
export default function Closet() {
  return (
    <section id="closet" aria-labelledby="closet-title" className="mt-24 border-graphite-rule lg:mt-0 lg:border-t lg:py-28">
      <SettleHash id="closet" />
      <div className="grid gap-10 lg:grid-cols-12 lg:gap-x-12">
        <div className="lg:col-span-5">
          <h2 id="closet-title" className="font-display text-[2.6rem] font-medium leading-[1.05] tracking-[-0.015em] sm:text-[3.25rem]">
            {closet.title}
          </h2>
          <p className="mt-5 max-w-[26rem] text-[1.0625rem] leading-relaxed text-silver">{closet.body}</p>
        </div>
        <ul className="border-t border-graphite-rule lg:col-span-7">
          {closet.shops.map((s) => (
            <li key={s.name} className="border-b border-graphite-rule">
              <a
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center gap-x-5 py-5 transition-colors duration-200 hover:text-chrome-light sm:py-6"
              >
                <span className="font-display text-[1.75rem] font-medium leading-none sm:text-[2.1rem]">{s.name}</span>
                <span className="ml-auto text-[0.95rem] text-silver">{s.handle}</span>
                <svg
                  aria-hidden
                  viewBox="0 0 16 16"
                  className="h-4 w-4 shrink-0 text-silver transition-transform duration-300 ease-out motion-safe:group-hover:-translate-y-0.5 motion-safe:group-hover:translate-x-0.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.25"
                >
                  <path d="M4 12 12 4M5.5 4H12v6.5" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
