import type { Metadata } from "next";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Scuff privacy policy",
  description: "What the Scuff training log stores, what leaves your phone, and how to delete it.",
  alternates: { canonical: "/scuff/privacy" },
};

const sections: { title: string; body: string[] }[] = [
  {
    title: "The short version",
    body: [
      "Scuff is a training log. Your workouts live on your phone. Nothing leaves it unless you sign in to back up, and even then only you can read your backup. There are no ads, no tracking, no analytics and no crash reporting.",
    ],
  },
  {
    title: "What stays on your phone",
    body: [
      "Everything you log: workouts, sets, weights, reps, holds, notes, climbs, bands, saved workouts, routines, your week and skill ladder progress. Bodyweight, if you enter it.",
      "If you allow Apple Health, Scuff reads workouts from other apps, sleep, resting heart rate and heart rate variability to show them next to your training, and writes the workouts you finish in Scuff back to Health. Health data is kept in a separate cache on the phone. It is never part of a backup and never sent to us.",
      "If you allow notifications, Scuff schedules a local alert for the end of a rest timer. It never leaves the phone.",
    ],
  },
  {
    title: "What leaves your phone, and only if you sign in",
    body: [
      "Signing in is optional. You can use Scuff as a guest and nothing is sent anywhere.",
      "If you sign in with Apple or Google, we receive your name and email address from them so we can show who is signed in.",
      "While signed in, Scuff backs up your training log (not your Health data) so you can restore it on another phone. The backup is stored with Supabase, our database provider, in a row only your account can read.",
    ],
  },
  {
    title: "What we never do",
    body: [
      "We do not sell your data, share it with advertisers, use it to track you across apps, or look at your training log. We do not collect contacts, location, photos or device identifiers.",
    ],
  },
  {
    title: "Deleting your data",
    body: [
      "Settings, Delete account removes your account and your backup from our servers right away. The log on your phone stays until you remove it.",
      "Settings, Delete all data erases everything Scuff stored on the phone. Deleting the app does the same.",
    ],
  },
  {
    title: "Changes and contact",
    body: [
      "If this policy changes, the new version is posted here with a new date.",
    ],
  },
];

export default function ScuffPrivacyPage() {
  return (
    <section aria-labelledby="privacy-title" className="text-ink">
      <div className="page max-w-[44rem] py-24 sm:py-32">
        <p className="text-[0.95rem] text-steel">Scuff: Training Log</p>
        <h1
          id="privacy-title"
          className="mt-3 font-display text-[2.6rem] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[3.3rem]"
        >
          Privacy policy
        </h1>
        <p className="mt-4 text-[0.95rem] text-steel">Last updated December 14, 2026</p>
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
        <p className="mt-4 text-[1.0625rem] leading-relaxed text-steel">
          Questions or a request about your data:{" "}
          <a href={`mailto:${site.email}`} className="link break-all text-ink decoration-ink/40 hover:decoration-ink">
            {site.email}
          </a>
        </p>
      </div>
    </section>
  );
}
