import type { Metadata } from "next";
import { TextPage, type TextSection } from "../TextPage";

export const metadata: Metadata = {
  title: "Scuff help",
  description: "Help with the Scuff training log: backups, Apple Health, friends, reporting and deleting your account.",
  alternates: { canonical: "/scuff/support" },
};

const sections: TextSection[] = [
  {
    title: "I have a new phone",
    body: [
      "If you signed in on the old phone, sign in the same way on the new one and restore your backup. If you used Scuff as a guest, open Settings, Backup and data on the old phone, export a file, and restore it on the new one.",
    ],
  },
  {
    title: "Apple Health shows nothing",
    body: [
      "In Scuff, open Settings and turn on the Apple Health switches. If you said no the first time, open the Health app on your iPhone, tap your picture, then Apps, then Scuff, and turn on what you want to share.",
    ],
  },
  {
    title: "I did not hear the rest timer",
    body: [
      "Check that Scuff is not muted in the workout, then open iPhone Settings, Notifications, Scuff, and allow notifications.",
    ],
  },
  {
    title: "Someone is being rude",
    body: [
      "Open Friends, tap the person, then Report or Block. They are not told. For a shared workout or something in the bank, use Report at the bottom of it. We look at reports within 24 hours.",
    ],
  },
  {
    title: "Delete my account",
    body: [
      "Open Settings, Account, Delete account. It removes your account, backups, username and friends from our servers right away. To remove the log on your phone too, open Settings, Backup and data, Delete all data.",
    ],
  },
];

export default function ScuffSupportPage() {
  return <TextPage title="Help" intro="Scuff is made by one person, and every email is read. Say what you were doing and which iPhone you have." sections={sections} ask="Write to us:" />;
}
