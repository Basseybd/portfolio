"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { WorldLink, type World } from "@/components/transition/WorldTransition";
import { favorites, site } from "@/lib/content";

const pages: { href: string; label: string; world: World; color?: string }[] = [
  { href: "/work", label: "Work", world: "work" },
  { href: "/life", label: "Life", world: "life", color: favorites[0]?.accent },
  { href: "/photos", label: "Photos", world: "photos" },
];

const elsewhere = [
  { href: site.linkedin, label: "LinkedIn" },
  { href: site.github, label: "GitHub" },
  { href: site.instagram, label: "Instagram" },
  { href: site.resume, label: "Résumé" },
];

// The last thing on every page: where to go next, where else to find him, and his name
// set as wide as the page. The page you're on glides back to its top instead of flooding.
export default function Footer() {
  const pathname = usePathname();
  const pageLink = "inline-flex min-h-11 items-center font-display text-[1.6rem] font-medium leading-none text-rice transition-colors duration-200 hover:text-silver sm:text-[1.9rem]";
  return (
    <footer className="on-dark overflow-hidden bg-graphite text-silver">
      <div className="page pb-8 pt-14 sm:pt-20">
        <div className="flex flex-col gap-y-8 lg:flex-row lg:items-center lg:justify-between">
          <nav aria-label="Footer">
            <ul className="flex flex-wrap gap-x-8 sm:gap-x-10">
              {pages.map(({ href, label, world, color }) => (
                <li key={href}>
                  {pathname === href ? (
                    <Link href={`${href}#top`} aria-current="page" className={pageLink}>
                      {label}
                    </Link>
                  ) : (
                    <WorldLink href={href} world={world} color={color} className={pageLink}>
                      {label}
                    </WorldLink>
                  )}
                </li>
              ))}
            </ul>
          </nav>
          <ul className="flex flex-wrap gap-x-6 text-[0.95rem] sm:gap-x-8">
            {elsewhere.map((l) => (
              <li key={l.label}>
                <a href={l.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center transition-colors duration-200 hover:text-rice">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div aria-hidden className="chrome mt-10 h-px sm:mt-14" />
        <div className="footer-name mt-6 sm:mt-8">
          <p aria-hidden className="whitespace-nowrap font-display font-medium text-rice">
            {site.name}
          </p>
        </div>
        <p className="mt-6 text-[0.9rem]">
          &copy; {new Date().getFullYear()} {site.name}
        </p>
      </div>
    </footer>
  );
}
