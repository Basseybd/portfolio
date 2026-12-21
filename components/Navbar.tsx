"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { WorldLink, type WorldLinkProps } from "@/components/transition/WorldTransition";
import { favorites, site } from "@/lib/content";

const links = [
  { href: "/work#work", label: "Work" },
  { href: "/work#apps", label: "Apps" },
  { href: "/work#experience", label: "Experience" },
  { href: "/work#focus", label: "Focus" },
  { href: "/work#contact", label: "Contact" },
];
const lifeColor = favorites[0]?.accent;

// On /work a section link glides there; from any other page it floods over to
// /work and lands on the section under the cover. Never a hard jump.
function SectionLink({ onWork, ...props }: Omit<WorldLinkProps, "world"> & { onWork: boolean }) {
  return onWork ? <Link {...props} /> : <WorldLink world="work" {...props} />;
}

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const onWork = pathname === "/work";
  const onPhotos = pathname === "/photos";
  // Where you are: ink plus an underline, and aria-current for screen readers.
  const here = "text-ink underline decoration-1 underline-offset-[0.35em]";

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="sticky top-0 z-40 bg-ground">
      <nav className="page flex h-16 items-center justify-between" aria-label="Main">
        <WorldLink href="/" world="home" className="whitespace-nowrap font-display text-[1.3rem] font-medium tracking-[-0.01em]">
          Bassey Duke
        </WorldLink>

        <ul className="hidden items-center gap-4 md:flex lg:gap-7">
          {links.map((l) => (
            <li key={l.href}>
              <SectionLink
                onWork={onWork}
                href={l.href}
                aria-current={onWork && l.label === "Work" ? "page" : undefined}
                className={`text-[0.975rem] transition-colors duration-200 hover:text-ink ${onWork && l.label === "Work" ? here : "text-stone"}`}
              >
                {l.label}
              </SectionLink>
            </li>
          ))}
          <li>
            <WorldLink
              href="/life"
              world="life"
              color={lifeColor}
              className="text-[0.975rem] text-stone transition-colors duration-200 hover:text-ink"
            >
              Life
            </WorldLink>
          </li>
          <li>
            <WorldLink
              href="/photos"
              world="photos"
              aria-current={onPhotos ? "page" : undefined}
              className={`text-[0.975rem] transition-colors duration-200 hover:text-ink ${onPhotos ? here : "text-stone"}`}
            >
              Photos
            </WorldLink>
          </li>
          <li>
            <a
              href={site.resume}
              target="_blank"
              rel="noopener noreferrer"
              className="border border-ink/80 px-4 py-1.5 text-[0.975rem] transition-colors duration-200 hover:bg-ink hover:text-paper"
            >
              Résumé
            </a>
          </li>
        </ul>

        <button
          type="button"
          className="-mr-2 min-h-11 px-2 py-3 text-[0.95rem] font-medium md:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          onClick={() => setOpen((v) => !v)}
        >
          {open ? "Close" : "Menu"}
        </button>
      </nav>

      <div
        aria-hidden
        className={`chrome h-px w-full transition-opacity duration-300 ${scrolled || open ? "opacity-100" : "opacity-0"}`}
      />

      {open && (
        <ul id="mobile-menu" className="page pb-6 md:hidden">
          {links.map((l) => (
            <li key={l.href} className="border-b border-rule">
              <SectionLink
                onWork={onWork}
                href={l.href}
                onClick={() => setOpen(false)}
                className="block py-3.5 font-display text-[1.5rem] font-medium"
              >
                {l.label}
              </SectionLink>
            </li>
          ))}
          <li className="border-b border-rule">
            <WorldLink
              href="/life"
              world="life"
              color={lifeColor}
              onClick={() => setOpen(false)}
              className="block py-3.5 font-display text-[1.5rem] font-medium"
            >
              Life
            </WorldLink>
          </li>
          <li className="border-b border-rule">
            <WorldLink
              href="/photos"
              world="photos"
              aria-current={onPhotos ? "page" : undefined}
              onClick={() => setOpen(false)}
              className="block py-3.5 font-display text-[1.5rem] font-medium"
            >
              Photos
            </WorldLink>
          </li>
          <li className="border-b border-rule">
            <a
              href={site.resume}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              className="block py-3.5 font-display text-[1.5rem] font-medium"
            >
              Résumé
            </a>
          </li>
        </ul>
      )}
    </header>
  );
}
