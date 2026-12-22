import type { Metadata } from "next";
import Hero from "@/components/Hero";
import SelectedWork from "@/components/SelectedWork";
import Apps from "@/components/Apps";
import Timeline from "@/components/Timeline";
import OffTheClock from "@/components/OffTheClock";
import SettleHash from "@/components/SettleHash";
import Contact from "@/components/Contact";
import { timeline } from "@/lib/content";

export const metadata: Metadata = {
  alternates: { canonical: "/work" },
};

export default function WorkPage() {
  return (
    <>
      <Hero />
      <SelectedWork />
      <Timeline items={timeline} />
      <Apps />
      <OffTheClock />
      <Contact />
      {/* Everything under the timeline moves when it pins. */}
      {["apps", "testflight", "off-the-clock", "contact"].map((id) => (
        <SettleHash key={id} id={id} />
      ))}
    </>
  );
}
