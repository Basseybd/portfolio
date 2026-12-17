import type { Metadata } from "next";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Slather privacy policy",
  description: "What the Slather skincare ranking app stores, who can see it, and how to delete it.",
  alternates: { canonical: "/slather/privacy" },
};

const sections: { title: string; body: string[] }[] = [
  {
    title: "The short version",
    body: [
      "Slather ranks your skincare by asking which of two products you like better. You can use it as a guest, and then your shelf never leaves your phone. If you sign in, your shelf is saved to your account so friends you accept can see it. There are no ads, no tracking, no analytics and no crash reporting, and we never sell your data.",
    ],
  },
  {
    title: "What stays on your phone",
    body: [
      "As a guest, everything: the products you ranked, your answers to each comparison, your bought again and finished marks, and your morning and night routine.",
      "Your answer to the 18 or older question, whether you finished the intro, and whether you chose guest mode are kept on the phone only and never sent anywhere.",
      "If you choose a skin type and sensitivity in the intro, they stay on the phone. They are never sent to us and never appear on anything you share.",
    ],
  },
  {
    title: "If you sign in",
    body: [
      "Signing in is optional. You can sign in with Apple, Google, or an email and password. Sign-in is handled by Supabase, our database provider, and we receive your email address, plus your name if Apple or Google shares it. The app never stores your password.",
      "While signed in, your account keeps your shelf, rankings, comparison answers, marks and routine, so they come back on another phone. The first time you sign in on a phone, the guest shelf and routine on it move into your account.",
      "You pick a handle and display name. Any signed-in person who has not blocked you, and whom you have not blocked, can see them, so friends can find you.",
    ],
  },
  {
    title: "Friends",
    body: [
      "Your shelf is friends only. People whose follow you accepted can see your rankings and scores. Your comparison answers are only ever visible to you.",
      "Your routine is visible to friends who follow each other with you, while Show my routine to friends is on. You can turn it off in You.",
      "You can send a friend a recommendation: a product, a preset line and an optional short note. Only you and that friend can see it. When your friend ranks a product you recommended, you can see their score and place for it while their shelf is open to you, and nothing else from their shelf.",
      "Products you save to try later, friends whose recommendations you switched off, and how often you want to hear about recommendations are visible only to you. We do not send push notifications yet.",
    ],
  },
  {
    title: "Blocking and reporting",
    body: [
      "If you block someone, they cannot see your shelf or find you, any follow between you ends, and they are not told. Only you can see your blocks.",
      "You can report a person, a recommendation, or a wrong product photo. We receive the reason you pick and the note you write, if any, and who or what it is about. The person you report never sees it.",
      "Reports are kept so we can act on them. If the person you reported deletes their account, the report stays with their account id removed, including your note and, for a recommendation, a copy of its line and note.",
    ],
  },
  {
    title: "Who handles your data",
    body: [
      "Supabase stores accounts and signed-in data and runs sign-in. Apple and Google handle their own sign-in if you use them. Product photos load from our own website, and our hosting providers keep ordinary request logs, including network addresses, for a limited time. We do not connect them to your account.",
    ],
  },
  {
    title: "Age",
    body: [
      "Accounts and friends are for people 18 and older. Slather asks before sign-in, and an answer of under 18 stops at a screen with no way past. We do not knowingly collect anything from anyone under 18.",
    ],
  },
  {
    title: "What we never do",
    body: [
      "We do not sell your data, share it with advertisers, or track you across apps. We do not collect face scans, photos of your skin, your location, your contacts or payment details.",
    ],
  },
  {
    title: "Deleting your data",
    body: [
      "You, Delete account removes your profile, shelf, rankings, comparisons, follows, blocks and routine from our servers right away, clears that account's copies from the phone, and signs you out. Reports you filed stay with the team with your name removed. Reports about you are deleted with your account.",
      "A guest shelf lives only on the phone. Deleting the app removes it.",
    ],
  },
  {
    title: "Changes and contact",
    body: [
      "If this policy changes, the new version is posted here with a new date.",
    ],
  },
];

export default function SlatherPrivacyPage() {
  return (
    <section aria-labelledby="privacy-title" className="text-ink">
      <div className="page max-w-[44rem] py-24 sm:py-32">
        <p className="text-[0.95rem] text-steel">Slather: Rank your skincare</p>
        <h1
          id="privacy-title"
          className="mt-3 font-display text-[2.6rem] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[3.3rem]"
        >
          Privacy policy
        </h1>
        <p className="mt-4 text-[0.95rem] text-steel">Last updated December 17, 2026</p>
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
