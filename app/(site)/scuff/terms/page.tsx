import type { Metadata } from "next";
import { TextPage, type TextSection } from "../TextPage";

export const metadata: Metadata = {
  title: "Scuff terms",
  description: "The rules for using Scuff, in plain words: names, sharing, and training safely.",
  alternates: { canonical: "/scuff/terms" },
};

const sections: TextSection[] = [
  {
    title: "The short version",
    body: [
      "Scuff is a free training log. Use it for your own training, be decent to other people, and train within your limits. Using Scuff means you agree to these terms.",
    ],
  },
  {
    title: "Training is your call",
    body: [
      "Scuff records what you do and suggests the next step from what you logged. It is not medical advice, and it does not know your health. Ask a doctor before you start a new program, and stop if something hurts.",
      "Animations of a move show the general shape of it. They are not coaching.",
    ],
  },
  {
    title: "What other people can see",
    body: [
      "Some things you write can be seen by others: your username and name, what you share by link, and what you send to the Scuff bank. They must be yours to share.",
      "There is no place in Scuff for hateful, sexual, threatening or bullying words, for spam, or for pretending to be someone else. Scuff refuses many of these words, and anything that gets past can be reported.",
      "You can report a shared workout, anything in the bank, or a person, and you can block a person. We look at reports within 24 hours. What breaks these rules is taken down, and a person who keeps breaking them loses their account.",
    ],
  },
  {
    title: "What you log is yours",
    body: [
      "Your training log belongs to you. You can export it or delete it whenever you like. When you share a workout or send one to the bank, you let other people using Scuff see it, save it and train with it.",
    ],
  },
  {
    title: "Keeping your log safe",
    body: [
      "We work to keep Scuff running and your backup safe, but we cannot promise it will never fail. Export a backup now and then if your log matters to you. As far as the law allows, Scuff comes as it is, and we are not responsible for injury or for lost data. Nothing here takes away rights the law gives you.",
    ],
  },
  {
    title: "Leaving",
    body: [
      "You can stop at any time. Settings, Delete account removes your account from our servers. Deleting the app removes everything from your phone.",
    ],
  },
  {
    title: "Changes",
    body: [
      "If these terms change, the new version is posted here with a new date. Apple is not responsible for Scuff or for helping with it: write to us.",
    ],
  },
];

export default function ScuffTermsPage() {
  return <TextPage title="Terms" updated="January 2, 2027" sections={sections} ask="Questions, or something to report:" />;
}
