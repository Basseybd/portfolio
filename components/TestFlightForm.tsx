"use client";

import { useEffect, useRef, useState } from "react";
import { useForm, ValidationError } from "@formspree/react";
import { apps, appsIntro, site } from "@/lib/content";

const field =
  "mt-1 w-full rounded-none border-0 border-b border-ink/60 bg-transparent px-0 py-2.5 text-[1.0625rem] text-ink placeholder:text-stone transition-colors duration-200 hover:border-ink focus:border-ink focus:ring-0";
const labelClass = "text-[0.9rem] text-stone";
const errorClass = "mt-1.5 block text-[0.9rem] font-medium text-ink underline decoration-ink/40";

// Asks for a TestFlight invite. Goes to the same Formspree inbox as the contact
// form, with its own subject. TestFlight needs a first name, last name and email.
export default function TestFlightForm() {
  const [state, handleSubmit] = useForm("xoqzrlko");
  const [picked, setPicked] = useState<string[]>(apps.map((a) => a.name));
  const done = useRef<HTMLParagraphElement>(null);
  const failed = useRef<HTMLParagraphElement>(null);

  // The form disappears when it's sent, so take the reader to the answer.
  useEffect(() => {
    if (state.succeeded) done.current?.focus();
  }, [state.succeeded]);
  // The button is off while it sends and drops focus, so pick it up at the message.
  useEffect(() => {
    if (state.errors) failed.current?.focus();
  }, [state.errors]);

  // "Join the beta" on an app picks that app here. From /work it's an event, from an
  // app's own page it's ?app= in the address.
  useEffect(() => {
    const pick = (slug: string | null) => {
      const app = apps.find((a) => a.slug === slug);
      if (app) setPicked([app.name]);
    };
    pick(new URLSearchParams(window.location.search).get("app"));
    const onPick = (e: Event) => pick((e as CustomEvent<string>).detail);
    window.addEventListener("testflight:pick", onPick);
    return () => window.removeEventListener("testflight:pick", onPick);
  }, []);

  const bad = (name: "firstName" | "lastName" | "email") =>
    state.errors?.getFieldErrors(name).length ? { "aria-invalid": true, "aria-describedby": `tf-${name}-error` } : {};

  if (state.succeeded) {
    return (
      <p ref={done} tabIndex={-1} role="status" className="font-display text-[1.75rem] font-medium leading-snug">
        Got it. I&rsquo;ll add you, then look for an email from TestFlight.
      </p>
    );
  }

  const toggle = (name: string) =>
    setPicked((now) => (now.includes(name) ? now.filter((n) => n !== name) : [...now, name]));

  return (
    <form action="https://formspree.io/f/xoqzrlko" method="POST" onSubmit={handleSubmit} className="space-y-8">
      <input type="hidden" name="_subject" value="TestFlight invite request" />
      {/* Honeypot: people never see it, bots fill it in, Formspree drops those. */}
      <input type="text" name="_gotcha" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      <fieldset>
        <legend className={labelClass}>Which ones?</legend>
        <div className="mt-3 flex flex-wrap gap-2.5">
          {apps.map((a) => (
            <label key={a.slug} className="relative cursor-pointer">
              <input
                type="checkbox"
                // Each box sends itself, so the choice counts without scripts too.
                name={a.name}
                value="yes"
                checked={picked.includes(a.name)}
                onChange={() => toggle(a.name)}
                className="peer absolute inset-0 h-full w-full cursor-pointer opacity-0"
              />
              <span className="flex min-h-11 items-center gap-2 border border-ink/60 px-4 text-[1rem] text-stone transition-colors duration-200 peer-checked:border-ink peer-checked:bg-ink peer-checked:text-paper peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-ink">
                {a.name}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-1 gap-8 sm:grid-cols-2">
        <label className="block">
          <span className={labelClass}>First name</span>
          <input {...bad("firstName")} name="firstName" type="text" autoComplete="given-name" required maxLength={60} className={field} />
          <ValidationError prefix="First name" id="tf-firstName-error" field="firstName" errors={state.errors} className={errorClass} />
        </label>
        <label className="block">
          <span className={labelClass}>Last name</span>
          <input {...bad("lastName")} name="lastName" type="text" autoComplete="family-name" required maxLength={60} className={field} />
          <ValidationError prefix="Last name" id="tf-lastName-error" field="lastName" errors={state.errors} className={errorClass} />
        </label>
      </div>
      <label className="block">
        <span className={labelClass}>Apple account email</span>
        <input
          {...bad("email")}
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          maxLength={120}
          className={field}
        />
        <ValidationError prefix="Email" id="tf-email-error" field="email" errors={state.errors} className={errorClass} />
      </label>

      <div aria-live="polite">
        {state.errors && (
          <p ref={failed} tabIndex={-1} className="mt-1.5 text-[0.95rem] text-stone">
            That didn&rsquo;t send. Try again, or email{" "}
            <a href={`mailto:${site.email}?subject=TestFlight%20invite`} className="link">
              {site.email}
            </a>
            .
          </p>
        )}
        {picked.length === 0 && <p className="text-[0.95rem] text-stone">Pick at least one app.</p>}
      </div>
      <div>
        <button
          type="submit"
          disabled={state.submitting || picked.length === 0}
          className="min-h-11 bg-ink px-7 py-3.5 text-[1rem] font-medium text-paper transition-colors duration-200 hover:bg-steel disabled:cursor-not-allowed disabled:opacity-60"
        >
          {state.submitting ? "Sending…" : "Ask for an invite"}
        </button>
        <p className="mt-5 max-w-[34rem] text-[0.9rem] leading-relaxed text-stone">{appsIntro.privacy}</p>
      </div>
    </form>
  );
}
