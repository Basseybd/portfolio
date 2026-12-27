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
      "Slather ranks your skincare by asking which of two products you like better. You can use it as a guest, and then your shelf never leaves your phone. If you sign in, your shelf is saved to your account so friends you accept can see it. There are no ads, no tracking, no third-party analytics and no crash reporting, and we never sell your data. The only usage numbers we keep are anonymous counts, described below, and you can switch them off.",
    ],
  },
  {
    title: "What stays on your phone",
    body: [
      "As a guest, everything about you and your shelf: the products you ranked, your answers to each comparison, your bought again and finished marks, the products you saved to try, and your morning and night routine.",
      "Your answer to the 18 or older question, whether you finished the first run, and whether you chose guest mode are kept on the phone only and never sent anywhere.",
      "If you choose a skin type and sensitivity in You, they stay on the phone. They are never sent to us and never appear on anything you share.",
    ],
  },
  {
    title: "If you sign in",
    body: [
      "Signing in is optional. You can sign in with Apple, Google, or an email and password. Sign-in is handled by Supabase, our database provider, and we receive your email address, plus your name if Apple or Google shares it. The app never stores your password.",
      "While signed in, your account keeps your shelf, rankings, comparison answers, marks and routine, so they come back on another phone. The first time you sign in on a phone, the guest shelf and routine on it move into your account. If your account already has a shelf, the app asks first: you can add this phone's products to it or keep your account as it is, and nothing is changed until you answer.",
      "You can connect both Apple and Google to one account. On an iPhone you can disconnect one in Settings while the other stays, but what it already shared can stay with the account until you delete it.",
      "You pick a handle and display name. Any signed-in person who has not blocked you, and whom you have not blocked, can see them, so friends can find you.",
    ],
  },
  {
    title: "Anonymous usage counts",
    body: [
      "To see roughly how the beta is used, the app counts a few things: the app being opened (at most once a day per phone), the first run ending or being skipped, a product being ranked, a sign-in, a follow request, and a recommendation being sent. Each count is only the name of what happened and the day. It holds nothing about you, your account, your phone, which product, or any score, and it is sent without your sign-in.",
      "The counts are kept in our own database, not with any analytics company. Nobody using the app can read them. Like any request the app makes, a count appears for a short time in our hosting provider's request logs, which we can also see, with the network address, the time, and the app and system version. Those logs are not kept with the counts. Within that short window a count could in principle be matched by address and time to other requests from the same phone.",
      "Counts are sent unless you switch them off or tell the app you are under 18. Turn them off any time in You, Settings, Share anonymous usage counts. After that, this phone sends none.",
    ],
  },
  {
    title: "Telling us what's missing",
    body: [
      "If you tell us about a product we don't have, we keep the brand and name you typed, how many times it was asked for, and the first and last day. It is sent only when you press Send, without your sign-in, and nothing in it says who asked.",
    ],
  },
  {
    title: "Friends",
    body: [
      "Your shelf is friends only. People whose follow you accepted can see your rankings and scores. Your comparison answers are only ever visible to you.",
      "Friends can find you by email only if you turn on Let friends find me by email. It is off until you do. With it on, a signed-in person who types your exact email sees your name and username, never the email. When you search for someone by email, we keep the day, how many emails you searched that day and a scrambled copy of the last one, to stop anyone trying a long list. Each search replaces it.",
      "If you text a friend your link, your phone's Messages opens with the text written. The app never sees your contacts or who you picked.",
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
      "Accounts and friends are for people 18 and older. Slather asks before sign-in, and an answer of under 18 stops at a screen with no way past. We do not knowingly collect personal information from anyone under 18. The anonymous counts above hold nothing about a person, and they stop once a phone answers under 18.",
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
      "You, Delete account removes your profile, shelf, rankings, comparisons, follows, blocks and routine from our servers right away, clears that account's copies from the phone, and signs you out. Reports are the one thing that stays. Reports you filed are kept with your name removed. Reports about you are kept with your account id removed, including the note the other person wrote and, if it was about a recommendation, a copy of its line and your note.",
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
