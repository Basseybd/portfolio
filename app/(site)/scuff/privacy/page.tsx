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
      "Scuff is a training log. Your workouts live on your phone. Nothing leaves it unless you sign in to back up, add friends, share a link, or send something to the Scuff bank. Each of those is your choice, and you can use Scuff as a guest and do none of them. There are no ads, no tracking, no analytics and no crash reporting.",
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
    title: "If you sign in",
    body: [
      "Signing in is optional. If you sign in with Apple or Google, we receive your name and email address from them so we can show who is signed in.",
      "While signed in, Scuff backs up your training log (not your Health data) so you can restore it on another phone. The backup is stored with Supabase, our database provider, in a row only your account can read.",
      "Scuff also keeps up to 7 earlier backups in your account, so a mistake or a second phone cannot cost you your log. Only your account can read them. Before a restore, a log that is only on this phone is added to them.",
    ],
  },
  {
    title: "If you add friends",
    body: [
      "Adding friends needs an account and a username you pick. We store the username, a name if you type one, and which figure you use. People find you by your exact username. They can find you by your email address only if you turn that on, and it is off at first. Your email address is never shown to anyone.",
      "Friends you accepted see how many workouts you did this week, and the name and day of the last one. They see your PRs and working weights only if you turn that on, and it is off at first. They never see your notes, bodyweight or Health data. Someone who finds you or asks to be your friend sees your username, name and figure, and nothing about your training.",
      "A phone number you type is handed to Messages on your phone to text an invite. We never receive it, and Scuff does not read your contacts.",
      "You can remove, block or report anyone, and they are not told. We keep who sent a report so that one person counts once, and delete it when the report is closed. Leave friends, on your page in Friends, removes your username, what friends see and every friend right away. Blocks and open reports stay until you delete your account, so leaving and coming back does not get around them.",
    ],
  },
  {
    title: "If you share a link",
    body: [
      "You can share a workout or routine as a link. What leaves your phone is what the link shows: the exercises, including their muscle, equipment and any cue written on the exercise, plus sets, reps, rest, and the name you choose to show. It does not include your weights, notes, dates or history.",
      "Anyone who has the link can see it. A link lasts a year. You can stop it at any time in Settings, Shared links, and it stops working right away. A link is tied to your account only if you were signed in when you made it, and it is deleted when you delete your account.",
    ],
  },
  {
    title: "If you send something to the Scuff bank",
    body: [
      "You can send an exercise or workout to the Scuff bank. It is reviewed first, and only what is approved becomes public, for anyone using Scuff to see.",
      "A submission is not tied to you, whether or not you were signed in. We do not keep your account, your phone or your network address with it, so we cannot look up which ones were yours. If you want one taken down, email us with what it was and we will take it down.",
    ],
  },
  {
    title: "If you report something",
    body: [
      "You can report an item in the bank or a shared link. We receive the reason you pick and the note you write, if any. A report is not tied to you.",
    ],
  },
  {
    title: "Limits on abuse",
    body: [
      "To stop a flood of submissions, reports, links or friend searches, we count them per day. The count is kept as a scrambled form of the network address the request came from, or of the account when you share a link while signed in or use Friends. It is held in a separate table, it is not attached to anything you sent, and it is cleared when the first request of the next day comes in.",
    ],
  },
  {
    title: "Opening the bank or a link",
    body: [
      "When you open the Scuff bank, or someone opens a link you shared, the app or the page asks our server for it. That request reaches the server like any request to a website. Our hosting providers keep ordinary request logs, which include network addresses, for a limited time. We do not connect them to what was sent.",
    ],
  },
  {
    title: "What we never do",
    body: [
      "We do not sell your data, share it with advertisers, or use it to track you across apps. We do not look at your training log. We do not collect contacts, location, photos or device identifiers.",
    ],
  },
  {
    title: "Deleting your data",
    body: [
      "Settings, Delete account removes your account, your backups, your username and friends, and the links you made while signed in from our servers right away. The log on your phone stays until you remove it.",
      "Settings, Shared links stops any link you made. Do that before you delete all data or the app: the key that stops a link is kept on your phone and is not in any backup. If it is gone, email us the link and we will take it down. Settings, Delete all data erases everything Scuff stored on the phone. Deleting the app does the same.",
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
          className="mt-3 font-display text-[min(2.6rem,13.5vw)] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[3.3rem]"
        >
          Privacy policy
        </h1>
        <p className="mt-4 text-[0.95rem] text-steel">Last updated December 27, 2026</p>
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
