// Single source for every claim on the site.
// Mirrors the Career Fact Sheet (public-safe version). Do not add metrics
// that are not in the fact sheet. No internal Capital One names or counts.

export const site = {
  name: "Bassey Duke",
  role: "Senior Software Engineer",
  email: "bassey.bd@gmail.com",
  location: "New York, NY",
  // Public copy: no phone number, public-safe wording. Rebuild from the resume doc when it changes.
  resume: "/bassey-duke-resume.pdf",
  linkedin: "https://www.linkedin.com/in/basseyduke/",
  github: "https://github.com/basseybd",
  instagram: "https://www.instagram.com/bassey.jpeg/",
  instagramHandle: "@bassey.jpeg",
  url: "https://basseyduke.io",
};

export const portrait = {
  src: "/bassey-duke-portrait.webp",
  alt: "Bassey Duke smiling in a white shirt beside an orange globe lamp, photographed on film with flash",
  title: "Bassey Duke",
  caption: "Film scan, rendered in code",
};

export type Milestone = {
  year: string;
  title: string;
  org: string;
  detail: string;
};

// Newest first, and the first one is the current job. Promotion years are approximate (see the fact sheet).
export const timeline: Milestone[] = [
  {
    year: "Now",
    title: "Senior Software Engineer",
    org: "Capital One, since 2025",
    detail: "AI features in production, plus reliability and tooling work across the stack.",
  },
  {
    year: "2025",
    title: "Senior Software Engineer",
    org: "Accenture",
    detail: "Second promotion. Client engagement for a big tech company.",
  },
  {
    year: "2025",
    title: "Program Director",
    org: "Africode",
    detail: "Appointed by the CEO to run mentorship: 12 mentors, 36 mentees, 4 countries.",
  },
  {
    year: "2022",
    title: "Software Engineer II",
    org: "Accenture",
    detail: "Generative AI website platform for Accenture Song, $100M+ in revenue within 6 months. Led the move to Amazon EKS.",
  },
  {
    year: "2021",
    title: "Software Engineer",
    org: "Accenture",
    detail: "Replaced HP LoadRunner with JMeter for 150+ teams, saving $2M+ a year. COVID-19 outreach platform for 1M+ patients.",
  },
  {
    year: "2020",
    title: "B.S. Computer Science, AI",
    org: "Drexel University",
    detail: "Concentration in Artificial Intelligence. AJ Drexel Scholarship.",
  },
  {
    year: "2018",
    title: "Reliability Engineer Intern",
    org: "Comcast",
    detail: "Integrated React into a legacy codebase and brought test coverage to 99%.",
  },
  {
    year: "2017",
    title: "Software Engineer",
    org: "Philadelphia Parking Authority",
    detail: "Redesigned a JavaScript UI. Python automation cut processing from days to minutes.",
  },
];

/** The pictures the pixel panel can draw (components/WorkPixels.tsx). */
export type WorkPicture = "message" | "fish" | "lock" | "build" | "react";

export type Work = {
  verb: string;
  title: string;
  outcome: string;
  detail: string;
  stack: string[];
  picture: WorkPicture;
};

export const selectedWork: Work[] = [
  {
    verb: "Led full-stack integration",
    title: "AI message assistant",
    outcome: "Live in production with real users.",
    detail:
      "An AI assistant that checks messages for mistakes and sensitive details before they go out. I built the review experience that keeps a person in the loop, plus the APIs and data behind it.",
    stack: ["LLM integration", "React", "Node.js"],
    picture: "message",
  },
  {
    verb: "Co-built",
    title: "Preference-aware chat prototype",
    outcome: "Built for a hackathon.",
    detail:
      "A Claude prototype that picks up preferences from conversation and asks the follow-up a good person would. Mention seafood, and it asks what kind.",
    stack: ["Claude", "TypeScript", "Prompt design"],
    picture: "fish",
  },
  {
    verb: "Led",
    title: "Sign-in reliability",
    outcome: "Far fewer people signed out mid-task.",
    detail:
      "People were getting signed out in the middle of their work. I tracked down why and fixed it.",
    stack: ["Node.js", "React", "AWS"],
    picture: "lock",
  },
  {
    verb: "Delivered",
    title: "Build migration",
    outcome: "Builds from minutes to seconds.",
    detail:
      "Compared the modern build tools, picked one, and moved a large React app over to it, tidying up the TypeScript setup on the way.",
    stack: ["TypeScript", "React"],
    picture: "build",
  },
  {
    verb: "Led",
    title: "React upgrade with coding agents",
    outcome: "A full React upgrade, every test passing.",
    detail:
      "Ran the big refactors with Claude Code agents and kept the test suite green the whole way.",
    stack: ["Claude Code", "React"],
    picture: "react",
  },
];

export type Role = {
  title: string;
  dates: string;
  points: string[];
};

export type Job = {
  company: string;
  place: string;
  dates: string;
  note?: string;
  roles: Role[];
};

export const experience: Job[] = [
  {
    company: "Capital One",
    place: "New York",
    dates: "Sep 2025 - Present",
    roles: [
      {
        title: "Senior Software Engineer",
        dates: "Sep 2025 - Present",
        points: [
          "Led full-stack integration of a live AI assistant with human-in-the-loop review.",
          "Led a sign-in reliability fix for people getting signed out mid-task.",
          "Moved a large app to a modern build, from minutes to seconds.",
          "Mentor junior engineers.",
        ],
      },
    ],
  },
  {
    company: "Accenture",
    place: "Promoted twice",
    dates: "Feb 2021 - Aug 2025",
    roles: [
      {
        title: "Senior Software Engineer",
        dates: "2025",
        points: [
          "Client engagement for a big tech company, coordinating delivery and client calls.",
        ],
      },
      {
        title: "Software Engineer II",
        dates: "2022 - 2025",
        points: [
          "Generative AI prompt-to-website platform for Accenture Song, which supported $100M+ in revenue within 6 months.",
          "Led the move from Elastic Beanstalk to Amazon EKS, eliminating production downtime.",
          "Moved the codebase from JavaScript to TypeScript, standardized on Chakra UI, and set up CI/CD across 4 environments. QA cycles down 40%.",
        ],
      },
      {
        title: "Software Engineer",
        dates: "2021 - 2022",
        points: [
          "Replaced HP LoadRunner with open-source JMeter on Amazon ECR and EKS. Adopted by 150+ teams, saving $2M+ a year in licensing.",
          "Built a full-stack COVID-19 outreach platform for a local government organization, reaching 1M+ patients.",
        ],
      },
    ],
  },
];

export const otherExperience = [
  {
    title: "Program Director, Mentorship Program",
    org: "Africode (nonprofit)",
    dates: "Jan 2025 - Present",
    detail: "Appointed by the CEO. 12 mentors and 36 mentees across 4 countries.",
  },
  {
    title: "Reliability Engineer Intern",
    org: "Comcast",
    dates: "2018",
    detail:
      "Integrated React into a legacy codebase. Brought test coverage to 99% with RSpec and Selenium.",
  },
  {
    title: "Software Engineer",
    org: "Philadelphia Parking Authority",
    dates: "2017",
    detail:
      "Redesigned a JavaScript UI. Python automation cut processing from days to minutes.",
  },
];

export type App = {
  slug: string;
  name: string;
  line: string;
  body: string;
  /** What the real screen in public/apps shows. */
  alt: string;
  /** A short silent demo that loops in the phone frame. The screen above is one of its frames. */
  demo?: string;
  /** A copy of the demo in public/apps, for when the app's own site doesn't answer. */
  demoCopy?: string;
  /** The icon on the app's own site, which is built from its GitHub. See app/app-icon. */
  icon?: string;
  /** The picture the app publishes to show before its demo plays. See app/app-still. Without
      one, the screens in public/apps are used. */
  still?: string;
  /** The published privacy policy, when there is one on this site. */
  privacy?: string;
  /** The app's public TestFlight link, when it has one. "Join the beta" then opens it, with
      no form. Apple stops letting people in at the cap set in App Store Connect. */
  beta?: string;
  /** The app's own page, /work/{slug}. Every claim comes from the app's repo. */
  story: {
    stack: string;
    /** What happens in the recording, for anyone who can't watch it. Recordings get replaced, so no numbers. */
    steps: string[];
    parts: { title: string; body: string }[];
  };
};

// iPhone apps in beta. Screens are {slug}-390.webp and -780.webp, the icon is
// {slug}-icon.webp, all in public/apps, captured from the real apps with sample lists.
// Every app also has a demo, played from the app's own public site, where each new recording
// replaces the last at the same address, so nothing here needs an edit. next.config.js allows
// those three hosts. If one can't load, {slug}-demo.mp4 plays. If nothing loads, the still
// stays up.
// Icons: each comes from the app's own site (`icon`), so they follow GitHub. The copies
// here only stand in when a site doesn't answer.
// The Apps block hides itself when this is empty.
export const apps: App[] = [
  {
    slug: "scuff",
    name: "Scuff",
    line: "A training log with no account needed.",
    body: "Start the workout, log the set, rest, repeat. It stays on your phone unless you sign in or share.",
    alt: "Today in Scuff: a workout called Push B, with the muscles it trains lit orange on a drawn body",
    demo: "https://scuff-public.vercel.app/demo/scuff.mp4",
    demoCopy: "/apps/scuff-demo.mp4",
    icon: "https://scuff-public.vercel.app/icon.png",
    privacy: "/scuff/privacy",
    story: {
      stack: "Expo, React Native, TypeScript, SQLite, Supabase",
      steps: [
        "Scuff opens on today’s workout. The muscles it trains are lit orange on a drawn body.",
        "The body turns around to show the back.",
        "Start workout brings up the list for the day: skills first, then lifts.",
        "Opening a lift shows today’s weight and reps next to last time’s.",
        "One tap logs the set. The rest timer starts and the next set is ready to go.",
      ],
      parts: [
        {
          title: "The problem",
          body: "Logging a set should take one tap, even in a basement gym with no signal and no account.",
        },
        {
          title: "The phone comes first",
          body: "Every workout lives in SQLite on the phone, so logging works offline and as a guest. Signing in with Apple or Google adds a backup of the log. It’s a backup and not live sync between phones, which keeps it simple and leaves nothing to merge.",
        },
        {
          title: "One integration",
          body: "Scuff reads and writes Apple Health. Oura and Strava already write there, so one connection covers them, and no client secret has to ship inside the app.",
        },
        {
          title: "The hard part",
          body: "A set has to look done the moment you tap it, before it’s saved. The screen changes first and the write follows. If the write fails, the old numbers come back.",
        },
        {
          title: "Rules, not guesses",
          body: "The next weight comes from plain rules in tested code. Hit the top of the range on every set and it goes up. Miss, and it never drops on its own.",
        },
        {
          title: "Testing",
          body: "The progression rules and the storage have their own tests, run against real SQLite. The web build gets driven in Chromium and WebKit. The iPhone lays screens out with a different engine, so native changes get checked in an iOS simulator too.",
        },
      ],
    },
  },
  {
    slug: "slather",
    name: "Slather",
    line: "Rank your skincare without typing a score.",
    body: "Pick which of two products worked better. It builds your shelf, best first.",
    alt: "A sample Slather lineup, with the No. 1 product for each step of the morning on a glass shelf",
    demo: "https://slather-app.vercel.app/demo/slather.mp4",
    demoCopy: "/apps/slather-demo.mp4",
    icon: "https://slather-app.vercel.app/apple-touch-icon.png",
    privacy: "/slather/privacy",
    story: {
      stack: "Expo, React Native, TypeScript, Supabase, Postgres",
      steps: [
        "Slather opens on a sample morning lineup: the No. 1 product for each step, in the order you put them on.",
        "A search finds a serum that isn’t on the shelf yet.",
        "It asks how the serum was: loved it, it was fine, or not for me.",
        "Then it goes up against serums already on the shelf, two at a time. Which would you buy again?",
        "It’s the new No. 1, so it steps into the lineup. Then the lineup swaps to night and back.",
      ],
      parts: [
        {
          title: "The problem",
          body: "A score out of ten is hard to give. Picking between two products you’ve used is easy.",
        },
        {
          title: "Few questions",
          body: "A new product is placed by binary insertion, only against its own category. Placing one among fifteen you loved takes four questions at most. The score comes from where it lands, so nobody types one.",
        },
        {
          title: "Offline first",
          body: "The shelf lives on the phone, so every tap is instant. When you’re signed in, changes save to your account in the background, and anything that doesn’t send is kept and tried again.",
        },
        {
          title: "The hard part",
          body: "Someone ranks as a guest, then signs in to an account that already has a shelf. Slather asks what to do and writes nothing to the account until they answer. If they add the two together, products already in the account keep their order, and the new ones slot in around them.",
        },
        {
          title: "Friends only, in the database",
          body: "Only friends you accept can see your shelf. Postgres row level security enforces that, so it doesn’t depend on the app behaving.",
        },
        {
          title: "Testing",
          body: "The access rules are tested on the real migrations as the owner, as a second person and as a visitor. The ranking and the merge have unit tests, and browser tests go through ranking from start to finish.",
        },
      ],
    },
  },
  {
    slug: "santal",
    name: "Santal",
    line: "Rank your perfumes and see your taste.",
    body: "Same idea for fragrance, and your list turns into a cloud of the notes you like.",
    alt: "Your spray in Santal: a cloud of colored dust made from three ranked perfumes, with the list under it",
    demo: "https://santal-app.vercel.app/demo/santal.mp4",
    still: "https://santal-app.vercel.app/demo/santal.jpg",
    demoCopy: "/apps/santal-demo.mp4",
    icon: "https://santal-app.vercel.app/apple-touch-icon.png",
    privacy: "/santal/privacy",
    beta: "https://testflight.apple.com/join/9mgSV77e",
    story: {
      stack: "Expo, React Native, TypeScript, Neon Postgres",
      steps: [
        "Santal opens on a sample spray: a cloud of colored dust, one color for each scent family.",
        "The cloud turns, and numbered dots mark where each ranked perfume sits.",
        "A search finds a new perfume, and it asks how it was.",
        "Two quick picks against perfumes already on the list decide its place.",
        "It gets a score, the list makes room, and its own page shows the notes in it.",
      ],
      parts: [
        {
          title: "The problem",
          body: "It’s hard to say what kind of perfume you like. A ranked list can say it for you, so Santal turns yours into a picture of the scent families you go for.",
        },
        {
          title: "Offline first",
          body: "Every change is written to the phone, then sent, and only forgotten once the server has it. Changes that wait are joined, so a week offline is still one send.",
        },
        {
          title: "The hard part",
          body: "Two phones on one account. Each change names what was removed, so a phone that’s behind can’t delete what the other one added. If both edit the same perfume, the last one to reach the server wins. That’s simpler than merging the two, and the cost is that one edit can be lost.",
        },
        {
          title: "Sharing without an account",
          body: "A taste link holds the ranking inside the link itself, so sharing one needs no account. You can gatekeep a perfume, and the link leaves its name out.",
        },
        {
          title: "Native pieces",
          body: "Sign in with Apple, the share sheet, and a reminder the phone sets for itself, with no push server.",
        },
        {
          title: "Testing",
          body: "Database tests run every migration in a real Postgres engine. The sync tests run two phones against it, cut the signal and lose the server’s answers.",
        },
      ],
    },
  },
];

export const appPage = {
  back: "All the apps",
  join: "Join the beta",
  steps: "What the recording shows",
};

export const appsIntro = {
  heading: "Apps I’m making",
  body: "Three iPhone apps I build as a hobby. These are recordings of the real apps, and they change as I redesign them. The betas are on TestFlight, Apple’s app for trying things early.",
  formHeading: "Not on the TestFlight yet?",
  formBody: "Send me your name and the email you use for your Apple account. I add people by hand, then Apple emails you the invite.",
  open: "has an open beta, no invite needed. If it says the beta is full, ask me here and I’ll add you when a spot opens.",
  needs: "You need an iPhone on iOS 16.4 or later. Slather and Santal are for people 18 and over.",
  privacy:
    "I only use this to set up your invite. The form is delivered by Formspree and the invite comes from Apple. Email me any time and I’ll delete it.",
};

export type SideBuild = {
  title: string;
  body: string;
  stack: string;
  code: string;
  live: string;
  liveLabel: string;
};

// Listed under the iPhone apps on /work.
export const sideBuilds: SideBuild[] = [
  {
    title: "Gallop",
    body: "Ask any AI models the same question and see where their rankings agree. Runs in your browser on your own OpenRouter account, so your keys never touch a server.",
    stack: "Next.js 16, TypeScript, OpenRouter",
    code: "https://github.com/Basseybd/gallop-ai",
    live: "https://gallop-ai-eight.vercel.app",
    liveLabel: "Try Gallop",
  },
];

// The short band on /work that points to /life.
export const offTheClock = {
  heading: "Off the clock",
  body: "I also take photos. Trips, long dinners with friends, and New York after dark.",
  cta: "See my photos",
  // Under the physics prints, once they drop.
  hint: { fine: "Grab a print and toss it", touch: "Tap a print to flick it, or drag one" },
};

// /life: quick and short.
export const life = {
  hello: "Hey, I’m Bassey.",
  // First print on the /life stack, captioned as him, so everything after reads as
  // his work. Not in `photos`, so it stays out of /photos and its count.
  me: {
    slug: "2026-camera-table",
    accent: "#9E1B1B",
    width: 1920,
    height: 2400,
    title: "That’s me",
    place: "",
    category: "Portraits",
    settings: "",
    alt: "Bassey at a restaurant table in a white shirt and red scarf, looking down at the camera in his hands",
  } satisfies Photo,
  // The camera in his hands, as a share of that photo. His own photos open out of it.
  lens: { x: 0.785, y: 0.455 },
  lead: "I write software for a living and take photos on the side.",
  body: "Mostly trips, long dinners with friends, and New York after dark, all on a Fujifilm X100VI. Here’s some of my favorite work.",
  booking: "Want photos like these? I take on a few portrait and event shoots around New York.",
  bookingCta: "Book a shoot",
  bookingSubject: "Photo shoot",
  otl: "I also co-run OTL, a Brooklyn events collective.",
  otlCta: "See what’s next",
  // Swap for OTL's own domain once it has one.
  otlHref: "https://otl-kappa.vercel.app",
  closet: "I’m clearing out my closet, too.",
  closetCta: "Shop my clothes",
};

// Shops where he sells his own clothes, listed at the end of /life. basseyduke.io/shop lands there.
export const closet = {
  title: "Shop my closet",
  body: "Clothes I’ve worn and loved that need a new home. Menswear, mostly M to L. Pick the app you already use.",
  shops: [
    { name: "Depop", handle: "@basseysarchive", href: "https://www.depop.com/basseysarchive/" },
    { name: "Vinted", handle: "@basseysarchive", href: "https://www.vinted.com/member/3225414441" },
    { name: "Poshmark", handle: "@basseybd", href: "https://poshmark.com/closet/basseybd" },
  ],
};

export const photoCategories = ["Travel", "Nights out", "Portraits", "City"] as const;
export type PhotoCategory = (typeof photoCategories)[number];

export type Photo = {
  slug: string;
  /** Dominant color. Floods the screen when you step through the Life door. */
  accent: string;
  width: number;
  height: number;
  title: string;
  place: string;
  category: PhotoCategory;
  settings: string;
  alt: string;
};

// Files live in public/photos as {slug}-640.webp, -1200.webp, -1620.webp, -2400.webp
// (1620 is the size 3x phones take; without it they download the 2400s).
// Everything shot on a Fujifilm X100VI (23mm). All of them appear on /photos.
//
// Order is the viewing order, phone first, and the grid reads across in rows.
// It opens on faces with real feeling (a big laugh, a look straight at the
// lens), since that is what stops a thumb, with a place in between for air.
// Then people and places alternate, day and night, warm and cool, never two
// red frames side by side, and the darkest frames wait for the end, where the
// set turns into New York after dark and closes on friends around a fire.
export const photos: Photo[] = [
  {
    slug: "2026-crowned",
    accent: "#D28748",
    width: 1600,
    height: 2400,
    title: "Crowned",
    place: "The Red Pavilion, Brooklyn, 2026",
    category: "Nights out",
    settings: "f/2.0, 1/60s, ISO 200",
    alt: "A friend in a gold crown laughs with his eyes closed, hugging a gold trophy to his cheek",
  },
  {
    slug: "2026-notre-dame",
    accent: "#1E4FA8",
    width: 1600,
    height: 2400,
    title: "Notre-Dame Basilica",
    place: "Montréal, 2026",
    category: "Travel",
    settings: "f/2.0, 1/34s, ISO 1250",
    alt: "The blue and gold nave of Notre-Dame Basilica in Montréal, a lone visitor walking up the aisle",
  },
  {
    slug: "2026-match-day",
    accent: "#D3262F",
    width: 1600,
    height: 2400,
    title: "Match day",
    place: "LoHi, 2026",
    category: "Nights out",
    settings: "f/2.8, 1/120s, ISO 500",
    alt: "A friend in a red striped soccer jersey grinning at a crowded watch party",
  },
  {
    slug: "2026-brooklyn-bridge",
    accent: "#D9B8B4",
    width: 1600,
    height: 2400,
    title: "Pink fur",
    place: "Brooklyn Bridge, 2026",
    category: "Portraits",
    settings: "f/2.0, 1/60s, ISO 320",
    alt: "A woman in a pink fur shrug and black leather trousers leans on the Brooklyn Bridge railing and looks straight at the camera, the Lower Manhattan skyline lit up behind her at blue hour",
  },
  {
    slug: "2026-midtown-sunset",
    accent: "#E59A2B",
    width: 1600,
    height: 2400,
    title: "Golden hour, Midtown",
    place: "New York, 2026",
    category: "City",
    settings: "f/2.5, 1/105s, ISO 125",
    alt: "Low sun burning down a Midtown street between towers",
  },
  {
    slug: "2026-two-lines",
    accent: "#2F6FD0",
    width: 1600,
    height: 2400,
    title: "Two lines",
    place: "The Ivory on Park, 2026",
    category: "Portraits",
    settings: "f/5.6, 1/1800s, ISO 500",
    alt: "Portrait in a crochet shirt holding two pink brick phones against a blue sky",
  },
  {
    slug: "2026-canal-bike",
    accent: "#998667",
    width: 1600,
    height: 2400,
    title: "No entry",
    place: "Amsterdam, 2026",
    category: "Travel",
    settings: "f/2.5, 1/56s, ISO 125",
    alt: "A bike leaning on a canal bridge beside a red no-entry sign, autumn trees and tall brick houses running down both sides of the water",
  },
  {
    slug: "2026-wallpaper",
    accent: "#E3B3A3",
    width: 1600,
    height: 2400,
    title: "Wallpaper",
    place: "The Red Pavilion, Brooklyn, 2026",
    category: "Nights out",
    settings: "f/2.0, 5s, ISO 200",
    alt: "Two friends leaning into each other on a red banquette under pink floral wallpaper",
  },
  {
    slug: "2026-east-river",
    accent: "#1F3E7A",
    width: 1600,
    height: 2400,
    title: "East River, blue hour",
    place: "New York, 2026",
    category: "City",
    settings: "f/2.0, 1/34s, ISO 4000",
    alt: "The Manhattan skyline at blue hour reflected in the East River",
  },
  {
    slug: "2026-gold",
    accent: "#D69A3A",
    width: 1600,
    height: 2400,
    title: "Gold",
    place: "LoHi, 2026",
    category: "Portraits",
    settings: "f/2.5, 1/110s, ISO 125",
    alt: "Close-up of a wide smile with a single gold grill",
  },
  {
    slug: "2026-el-yunque-window",
    accent: "#7C7568",
    width: 1600,
    height: 2400,
    title: "Tower window",
    place: "El Yunque, 2026",
    category: "Travel",
    settings: "f/5.6, 1/1600s, ISO 500",
    alt: "A stone arch window looking out on palms disappearing into fog",
  },
  {
    slug: "2026-behind-the-decks",
    accent: "#D0242A",
    width: 1600,
    height: 2400,
    title: "Behind the decks",
    place: "The Green Room, Brooklyn, 2026",
    category: "Nights out",
    settings: "f/2.0, 1/34s, ISO 5000",
    alt: "Two friends laughing behind a DJ booth in red light",
  },
  {
    slug: "2026-old-san-juan",
    accent: "#D9A64A",
    width: 1600,
    height: 2400,
    title: "The crew",
    place: "Old San Juan, 2026",
    category: "Travel",
    settings: "f/3.2, 1/180s, ISO 125",
    alt: "A group of friends walking single file down a sidewalk in Old San Juan",
  },
  {
    slug: "2026-transito",
    accent: "#B8331F",
    width: 1600,
    height: 2400,
    title: "Tránsito",
    place: "Old San Juan, 2026",
    category: "Travel",
    settings: "f/3.6, 1/180s, ISO 125",
    alt: "A street violinist in an arched doorway on a red wall with a Tránsito sign",
  },
  {
    slug: "2026-canal-sunset",
    accent: "#998B78",
    width: 1600,
    height: 2400,
    title: "Last light",
    place: "Amsterdam, 2026",
    category: "Travel",
    settings: "f/5.0, 1/550s, ISO 125",
    alt: "Low sun breaking through clouds over an Amsterdam canal, the light running down the middle of the dark water",
  },
  {
    slug: "2026-rainforest-lunch",
    accent: "#B89A72",
    width: 1600,
    height: 2400,
    title: "Lunch in the rainforest",
    place: "El Yunque, 2026",
    category: "Portraits",
    settings: "f/2.5, 1/110s, ISO 500",
    alt: "A friend in a cap and round glasses mid-bite of a sandwich against deep green leaves",
  },
  {
    slug: "2026-red-leather",
    accent: "#933118",
    width: 1600,
    height: 2400,
    title: "Red leather",
    place: "Brooklyn, 2026",
    category: "City",
    settings: "f/2.0, 1/34s, ISO 500",
    alt: "The red leather interior of a vintage sports car, wooden steering wheel and chrome dials",
  },
  {
    slug: "2026-rose-window",
    accent: "#755E50",
    width: 1600,
    height: 2400,
    title: "Rose window",
    place: "Montréal, 2026",
    category: "Travel",
    settings: "f/2.0, 1/34s, ISO 800",
    alt: "Looking straight up at a glowing rose window in a starred ceiling",
  },
  {
    slug: "2026-brown-fur",
    accent: "#995A30",
    width: 1600,
    height: 2400,
    title: "Fur coat",
    place: "2026",
    category: "Portraits",
    settings: "f/2.0, 1/60s, ISO 125",
    alt: "A friend in a thick brown fur coat looks into the camera, head tilted, an orange lamp glowing in the background",
  },
  {
    slug: "2026-canal-mirror",
    accent: "#998356",
    width: 1600,
    height: 2400,
    title: "Upside down",
    place: "Amsterdam, 2026",
    category: "Travel",
    settings: "f/2.0, 1/3s, ISO 800",
    alt: "A double exposure of an Amsterdam canal at night, the lit bridge and church tower mirrored upside down in the sky",
  },
  {
    slug: "2026-otl-session",
    accent: "#8C5A2E",
    width: 1600,
    height: 2400,
    title: "OTL session",
    place: "Brooklyn, 2026",
    category: "Portraits",
    settings: "f/2.0, 1/60s, ISO 400",
    alt: "A friend with a shaved head and tattooed hands sits on a stool at an OTL recording session, a giant CD clock and a shelf of bottles behind him",
  },
  {
    slug: "2026-luckys",
    accent: "#B3261E",
    width: 1600,
    height: 2400,
    title: "Lucky’s",
    place: "Bushwick, 2026",
    category: "City",
    settings: "ISO 400",
    alt: "A red storm sky over an elevated train line, with a glowing Lucky’s sign below",
  },
  {
    slug: "2026-pinball",
    accent: "#D33B2C",
    width: 1600,
    height: 2400,
    title: "Pinball",
    place: "Barcade, 2026",
    category: "Nights out",
    settings: "f/3.6, 1/50s, ISO 400",
    alt: "A friend in a striped shirt leaning into a pinball machine at an arcade bar",
  },
  {
    slug: "2026-easel",
    accent: "#997A54",
    width: 1600,
    height: 2400,
    title: "Painter’s window",
    place: "Amsterdam, 2026",
    category: "Travel",
    settings: "f/2.0, 1/34s, ISO 200",
    alt: "Looking in from the dark at a painter’s studio, a portrait on a wooden easel in front of shelves of books",
  },
  {
    slug: "2026-red-room",
    accent: "#9B0D01",
    width: 1600,
    height: 2400,
    title: "Red room",
    place: "Brooklyn, 2026",
    category: "Portraits",
    settings: "f/2.0, 1/125s, ISO 640",
    alt: "A man with a thin mustache looks into the camera, his face lit deep red",
  },
  {
    slug: "2026-round-two",
    accent: "#E8A317",
    width: 1600,
    height: 2400,
    title: "Round two",
    place: "Barcade, Williamsburg, 2026",
    category: "Nights out",
    settings: "f/3.6, 1/50s, ISO 400",
    alt: "Two friends playing a vintage fighting game at an arcade cabinet",
  },
  {
    slug: "2026-red-heart",
    accent: "#D3262F",
    width: 1600,
    height: 2400,
    title: "Heart",
    place: "Place de la Bourse, Bordeaux, 2026",
    category: "Travel",
    settings: "f/2.0, 1/60s, ISO 800",
    alt: "A glossy red heart on a stone block, alone on the wet pavement of Place de la Bourse at night, people and lit buildings behind it",
  },
  {
    slug: "2026-shoes-off",
    accent: "#A87E44",
    width: 1600,
    height: 2400,
    title: "Shoes off",
    place: "Central Park, 2026",
    category: "Nights out",
    settings: "f/2.0, 1/5s, ISO 12800",
    alt: "A pair of lace-up flats left on the grass at dusk",
  },
  {
    slug: "2026-cookout",
    accent: "#E0601B",
    width: 1600,
    height: 2400,
    title: "Cookout",
    place: "Williamsburg, 2026",
    category: "Nights out",
    settings: "f/2.0, 1/60s, ISO 10000",
    alt: "Friends around a flaming grill at night with the Manhattan skyline behind",
  },
];

// The favorites: the Life door on the landing page and the roll on /life, in
// this order (after the "That's me" card). It opens bright and graphic, puts a
// face looking straight at you second, swaps warm and cool every frame, and
// ends on the biggest laugh, since the last photo is the one people remember.
const favoriteSlugs = [
  "two-lines",
  "match-day",
  "notre-dame",
  "behind-the-decks",
  "brooklyn-bridge",
  "midtown-sunset",
  "canal-mirror",
  "otl-session",
  "east-river",
  "rainforest-lunch",
  "transito",
  "crowned",
];
// /photos, the table view (see components/prints/PhotoTable.tsx).
export const photoTable = {
  open: "Toss them on the table",
  close: "Go back to grid view",
  label: "Photos on a table",
};

export const favorites: Photo[] = favoriteSlugs.map((s) => {
  const photo = photos.find((p) => p.slug === `2026-${s}`);
  if (!photo) throw new Error(`Unknown favorite: ${s}`);
  return photo;
});

export const photoSrc = (slug: string, size: 640 | 1200 | 1620 | 2400) => `/photos/${slug}-${size}.webp`;
// Sizes are the long edge, so a portrait file is narrower than its name says.
// The `w` descriptors give the real width, or phones pick a file that's too small.
export const photoSrcSet = (p: Pick<Photo, "slug" | "width" | "height">) => {
  const ratio = Math.min(1, p.width / p.height);
  return ([640, 1200, 1620, 2400] as const).map((s) => `${photoSrc(p.slug, s)} ${Math.round(s * ratio)}w`).join(", ");
};

