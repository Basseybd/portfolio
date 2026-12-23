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
      "Santal ranks the perfumes you have tried by asking which of two you like better. Your list lives on your phone. There are no accounts yet, so there is nothing to sign in to and we hold no copy of your list. There are no ads, no trackers and no analytics, and we never sell your data.",
    ],
  },
  {
    title: "What stays on your phone",
    body: [
      "Everything you add: your list and scores, your answers to each comparison, the days you wore something, your hot takes, the perfumes you want to try, any perfume or notes you typed in yourself, the friends you saved and your settings.",
      "You start as a guest with a made-up name, which you can change. That name is kept on the phone too.",
      "If you turn on the reminder to log what you are wearing, it is a local alert set by the phone. It is not sent through our servers.",
    ],
  },
  {
    title: "If you share something",
    body: [
      "Sharing is always your choice. A share card is a picture made on your phone. It goes wherever you send it from the share sheet.",
      "A taste link carries your ranking and the name you chose, written into the link itself. Anyone who has the link can see them, and a link cannot be called back once it is sent. When someone opens it in a browser, that request reaches our web host like any other web address.",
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
      "The iPhone app comes through Apple's TestFlight. Apple shows us the name and email your invite was sent to, and shares crash reports, basic usage such as the number of sessions, and any feedback you choose to send. That is Apple's service, covered by Apple's privacy policy, and we use it only to run the beta and fix problems.",
    ],
  },
  {
    title: "When accounts open",
    body: [
      "Accounts are planned so your list can follow you to a new phone. This page will say what an account stores, and who stores it, before they open.",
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
      "Deleting the app removes your list, wears and hot takes from the phone. If you used Santal in a browser, clear that site's data in your browser settings. There is no copy on our side to delete. To leave the beta, choose Stop Testing in TestFlight, or email us and we will remove your invite.",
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
          className="mt-3 font-display text-[2.6rem] font-medium leading-[1.08] tracking-[-0.015em] sm:text-[3.3rem]"
        >
          Privacy policy
        </h1>
        <p className="mt-4 text-[0.95rem] text-steel">Last updated December 23, 2026</p>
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
