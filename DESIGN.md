# basseyduke.io design system

Bassey Duke is a senior software engineer in New York who takes photos on the
side. The site has one job: make people say "he has taste." Most visitors
arrive from Instagram and LinkedIn on a phone, often inside the Instagram
in-app browser (iOS WebKit).

## Structure

- `/` First visit of a session: loose squares in his photos' colors fly in and build the
  B, then the sheet comes apart from the letter outward (`PixelIntro`). Then the landing:
  two doors, **Work** and **Life**, each a pixel abstract. Hover wakes the
  pixels; a click turns the screen over in pixels and carries you through.
- `/work` The sleek portfolio: the glyph
  portrait running to the edge of the first screen, selected work as an index
  you open one row at a time beside the pixel panel (`WorkPixels`, one picture
  per project, set by `picture` in `lib/content.ts`), pinned experience
  timeline, the iPhone apps with side builds and a TestFlight sign-up under
  them (`apps` and `sideBuilds`, each playing its own recording in a phone
  frame, stills in `public/apps`, short links `/apps`
  and `/testflight`), a short Off the clock band that points to `/life`,
  contact with the pixel cat (`PixelCat`: meows, reads along, waits, squints with a check). The pixel panel is this page's one authored moment.
- `/life` Quick and short. Bio on the left (pinned on wide screens): "Hey, I'm Bassey.", links to `/photos` and @bassey.jpeg, a one-line "Book a shoot" and a line pointing to OTL. The first photo is him with his camera, captioned "That's me" (`life.me`), then the favorites in the order of `favorites` in `lib/content.ts`. Wide screens: a flat stack (`PhotoStack`) pinned beside the bio; scroll picks the photo and a hairline shows progress. His portrait comes apart into flat squares from the camera out and they settle as the first photo he took; every change after that is one move, a wipe with an edge of loose squares, that always finishes. A long flick goes straight to where it lands. Phones and tablets: a plain feed (`LifeFeed`), never pinned, where the portrait comes apart as it scrolls away and the rest arrive in the same squares. The squares are drawn by `lib/pixelChange.ts`. Both end on "See all photos". Under them, "Shop my closet" (`Closet`, `closet` in `lib/content.ts`) lists his Depop, Vinted and Poshmark as hairline rows; `/shop` lands there. Tap a photo for the lightbox, which grows out of it. Reduced motion and no-JS on wide screens get the print deck instead.
- Footer (`Footer`): the last thing on `/work`, `/life` and `/photos`, never pinned. Work, Life and Photos in the display face, the outside links, then a small copyright line. No big name (Bassey cut it).
- `/photos` Full archive (all photos, filters, lightbox). Big and small frames in blocks that always fill the width; `lib/photo-layout.ts` picks the sizes from the count, so the viewing order never changes. `?c=` keeps the filter
  and `?p=` the open photo in the URL.
- Photo prints (`components/prints`): "Toss them on the table" on `/photos`, and the small pile in Off the clock on `/work`. No physics library: `paper.ts` is our own paper (each print is a 5 by 7 sheet of points that bends, catches air, rubs, stacks and drags what's under it), and `scene.ts` draws it with plain three.js. On the full table the whole stack is thrown in one loose go from the near side, with some spin, tumble and scatter, and is down in about a second and a half (`toss`; `LOOSE`, `SKIP` and the launch numbers set how wild it is); the small pile is let go from above. Prints always land photo side up (one that comes down on its face hops and turns over). On `/photos` the table fills the screen in a dialog (`PhotoTable.tsx`) and the page behind it can't scroll; "Go back to grid view" (underlined words at the top left, like the link that opens the table), Escape and the browser's Back all leave it, at the same spot in the grid. The cursor ruffles the prints, a drag throws one, and a click or tap opens it: the photo rises off the table into the viewer (`lib/quad.ts` lays a flat copy exactly over the print), and closing lets it fall from the screen, rocking and spinning a little, to land near the middle (`drop`). No loading message and no instructions, by request. The small pile on `/work` has no viewer, so a tap flicks a print, and swiping up or down still scrolls. Prints are matte and lit so a flat one matches its file, plus a little extra color (`VIVID` in `scene.ts`). Nothing draws once the prints are at rest, off screen, or in a hidden tab. Reduced motion, data saver and no WebGL 2 keep the photo grid.

## Tokens (tailwind.config.ts)

| Token | Hex | Use |
|---|---|---|
| ground | #E3E4E2 | page background (pale silver) |
| paper | #EFF0EE | raised light surfaces |
| ink | #141516 | primary text on light |
| stone | #585B5E | secondary text on light |
| rule | #C5C7C8 | hairlines on light |
| graphite | #17181A | dark sections, doors, `/life` |
| graphite-rule | #34363A | hairlines on dark |
| rice | #ECEDEB | primary text on dark |
| silver | #A7ABAF | secondary text on dark |
| chrome-light | #C9CDD1 | accents on dark |
| alu | #D4D7DA | brushed aluminum panel |
| steel | #4A4D50 | secondary text on aluminum |

No chrome. Bassey called it "meh" and it fought the flat B, so everything is flat:
squares, solid fills, no gradients or bezels. `.btn` in `app/globals.css` is the
button (ink on light, rice on graphite); on hover two squares come loose from its
corner. Color comes from the photos.

Where graphite meets a light section, `.dissolve` on the graphite one breaks the
edge into fine pixels. Two sections of the same color part with space alone.

Color comes only from the photos. Each photo has an `accent` in
`lib/content.ts`, used for the Life page change (taken a little toward graphite).
Never green UI. Never the old cream, terracotta, or burnt orange.

## Type

- Display: Shippori Mincho 400/500 (`font-display`), including the door words.
- Text: Zen Kaku Gothic New 400/500/700 (`font-sans`).
- Data only (stacks, camera settings, counters): Fragment Mono (`font-mono`).
- All fonts are self-hosted: Fontsource files through `next/font/local`, with stand-in
  fonts sized to match so text doesn't jump. Never load Google Fonts at runtime, and
  don't preload them: it holds back the first paint on a slow phone.

## The mark

A flat serif B made only of equal squares (`lib/mark.ts`), with two loose off
the top corner. The last one takes a photo's color. One drawing at every size:
always on whole pixels, never chrome, never a gradient. `SiteName` sets it
beside his name in the header, where hovering bursts it and it springs back. It
bursts once per page load too. The favicon, home screen and Android icons in
`public/` are the same grid on graphite.

## Rules

- No em dashes anywhere, in copy or comments. Use periods or commas.
- Copy is short, plain, sentence case. Bassey's voice: casual, confident.
  Photos are trips, dinners with friends, and New York after dark.
- Capital One work stays public-safe: no internal names, no internal numbers,
  the AI assistant's users are just "users".
- Mobile first: every component must work at 390x844 with touch, no horizontal
  page scroll, 44px touch targets.
- Motion: respect `prefers-reduced-motion` with a static fallback. Pause
  offscreen work (IntersectionObserver). No scroll traps.
- The intro plays once per session, never on a client navigation, and can
  always be skipped with a tap or a key. The doors are out of reach of a keyboard until
  they can be seen, and the whole thing takes under two seconds.
- WebGL must fall back gracefully (show the image).
- Page changes are one continuous diagonal sweep of big flat pixels, top left to
  bottom right, with the old page ahead of it and the new one behind it
  (`WorldTransition`, on View Transitions). It never stops on a solid color. Browsers
  without View Transitions, and slow connections, cover and then uncover instead.
- Photos that move are unpacked off the main thread before they are needed
  (`lib/decoded.ts`). Never draw a photo into a canvas straight from an `<img>` that is
  still loading: it freezes the page. The 3D prints set themselves up in small steps.
- The apps share one phone (`AppPhone`). Its home screen holds every icon, along the
  bottom, over a photo of the East River, with the hint and a small pixel arrow above them. Hover or tap an icon, or its row in the list, and the app opens
  out of its icon and plays from the start; the next one opens over it. Left alone,
  the middle app opens once. A click on the open app, its row or Close
  goes back. Pause and Replay sit beside Close, as plain words. The middle app doesn't open
  by itself while someone is moving through the section by keyboard.
- Each app has its own page, `/work/{slug}` (`story` in `lib/content.ts`): the recording with
  the browser's own controls, the same thing in words, and how it's built. Every claim there
  comes from the app's repo. "Join the beta" picks that app in the TestFlight form.
  Icons come from `/app-icon/{slug}`, which follows each app's own site.
  An app can publish a still to show before its recording (`/app-still/{slug}`).
- The nav has two worlds, Work and Life. Photos is part of Life: no link of its own
  in the main nav, Life is lit on `/photos`, and `/life` and the footer link there.
- On `/life` the photo sits on the page's right margin, to balance the bio.
- On `/work` the portrait runs to the screen edge up to 1480px wide. Past that it comes
  in to the page's right margin, centered beside the name (Bassey saw it drift away on
  a big monitor).
- The photo viewer pinches, double taps and drags like a phone's own.
- Interrupted motion carries on from where it is, never restarts.
- Images come from `public/photos/{slug}-{640|1200|1620|2400}.webp` via
  `photoSrc` / `photoSrcSet` in `lib/content.ts`. Always set width and height.
- No eyebrows or kickers above headings, no 01 / 02 numbering unless the
  content really is a sequence, no unicode arrows or emoji as icons (draw SVG).
- Accessibility: visible focus, labelled controls, alt text from content.
- Commit messages: no co-author trailers.
