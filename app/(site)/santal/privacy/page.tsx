import type { Metadata } from "next";
import { site } from "@/lib/content";

export const metadata: Metadata = {
  title: "Santal privacy policy",
  description: "What the Santal perfume ranking app stores, what leaves your phone, and how to delete it.",
  alternates: { canonical: "/santal/privacy" },
};

const sections: { title: string; body: string[] }[] = [
  {
    title: "The short version",
    body: [
      "Santal ranks the perfumes you have tried by asking which of two you like better. Your list lives on your phone, and in your account if you choose to make one. There are no ads, no trackers and no analytics, and we never sell your data.",
    ],
  },
  {
    title: "Without an account",
    body: [
      "Everything you add stays on your phone: your list and scores, your answers to each comparison, the days you wore something, your hot takes, the perfumes you want to try, any perfume or notes you typed in yourself, the friends you saved and your settings. We cannot see any of it.",
      "You start as a guest with a made-up name, which you can change. That name is kept on the phone too.",
      "If you turn on the reminder to log what you are wearing, it is a local alert set by the phone. It is not sent through our servers.",
    ],
  },
  {
    title: "If you make an account",
    body: [
      "Signing in is up to you. You can use Apple, Google, or a one-time code sent to your email. From Apple we get your name, if you share it, and your email or the private one Apple makes for you. From Google we get your name, your email and the address of your profile picture, which we do not use. We never see your password.",
      "With an account we keep that, plus your ranked list and what you wrote about each perfume, the days you wore something and the compliments you counted, your wear settings, the perfumes you saved and the ones you gatekeep. That is how they follow you to a new phone. When you rank a perfume you typed in yourself, its brand and name go with your list. Friends you save from a link, your own notes and your other settings stay on the phone.",
      "Accounts are stored with Neon, our database provider, on servers in the United States. While you are signed in, Neon also keeps the network address and the kind of device you signed in from, which helps keep accounts safe. Through the app, only you can read what is in your account, apart from what you share with friends.",
    ],
  },
  {
    title: "Friends",
    body: [
      "Adding friends by username is up to you and needs an account. If you pick a username, we keep it with your name and a copy of your ranking for friends to see: the perfumes, their scores and your name. Perfumes you gatekeep are not named in it.",
      "Anyone signed in who types your exact username can see your username and name. Only friends you accept see your list. Your email finds you only if you turn that on in Settings, and it is never shown.",
      "We also keep your friend requests and friends, who you blocked, any report you send, and when you looked someone up or changed your username, to stop guessing. Those times are cleared once they are over an hour old, the next time anyone does either. A username you give up is kept for you for 30 days. A report keeps the username and name of the person it is about, and is deleted if either of you deletes your account.",
    ],
  },
  {
    title: "Scores from everyone",
    body: [
      "With an account, your ranking can also count in totals that anyone signed in can see: a perfume's average score and how many people are in it. A total never names anyone and is only shown from five people. Gifts, perfumes you typed in yourself and perfumes you had already gatekept are left out.",
      "A total is worked out again only when five new people rank that perfume. So it can go on counting your score, possibly for good, after you remove or gatekeep the perfume or delete your account. Nothing in it says the score was yours.",
    ],
  },
  {
    title: "If you share something",
    body: [
      "Sharing is always your choice. A share card is a picture made on your phone. It goes wherever you send it from the share sheet.",
      "A taste link carries your ranking and the name you chose, written into the link itself. Anyone who has the link can see them, and a link cannot be called back once it is sent. When someone opens it in a browser, that request reaches our web host like any other web address.",
      "A perfume you gatekeep is not named in a link or a card. A link still carries its place and score, and its main scent families if you allow it.",
      "An export is a file with your Santal data in it. You choose where to save it.",
    ],
  },
  {
    title: "What our hosts see",
    body: [
      "The app checks Expo, the service that delivers our updates, for a newer version. The Santal website runs on Vercel. Like any web service, both receive basic details with a request, such as your network address and the kind of device, and keep ordinary logs. Your list is not part of an update check.",
    ],
  },
  {
    title: "While Santal is in beta",
    body: [
      "The iPhone app comes through Apple's TestFlight. If we invited you by email, Apple shows us the name and email the invite was sent to. If you joined with the public link, it doesn't. Either way it shares crash reports, basic usage such as the number of sessions, and any feedback you choose to send. That is Apple's service, covered by Apple's privacy policy, and we use it only to run the beta and fix problems.",
    ],
  },
  {
    title: "What we never do",
    body: [
      "We do not sell or rent your data, share it with advertisers, hand your list to brands or shops, or use it to track you across apps. We do not collect contacts, location or photos.",
    ],
  },
  {
    title: "Deleting your data",
    body: [
      "Deleting the app removes your list, wears and hot takes from the phone. If you used Santal in a browser, clear that site's data in your browser settings. Without an account there is no copy on our side to delete.",
      "With an account, Delete account in Settings removes your account and everything tied to it right away. Averages that already counted your scores stay as they are, with nothing that says so. Signing out only leaves that device. If you used Apple or Google, you can also remove Santal from the list of apps in your Apple or Google account.",
      "To leave the beta, choose Stop Testing in TestFlight, or email us and we will take you off the list.",
    ],
  },
  {
    title: "Age",
    body: [
      "Santal is for people 18 and over. We do not knowingly collect anything from anyone younger.",
    ],
  },
  {
    title: "Changes and contact",
    body: [
      "If this policy changes, the new version is posted here with a new date.",
    ],
  },
];

export default function SantalPrivacyPage() {
  return (
    <section aria-labelledby="privacy-title" className="text-ink">
      <div className="page max-w-[44rem] py-24 sm:py-32">
        <p className="text-[0.95rem] text-steel">Santal: Rank your scents</p>
        <h1
          id="privacy-title"
          className="mt-3 font-display text-[min(2.6rem,13.5vw)] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[3.3rem]"
        >
          Privacy policy
        </h1>
        <p className="mt-4 text-[0.95rem] text-steel">Last updated December 29, 2026</p>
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
