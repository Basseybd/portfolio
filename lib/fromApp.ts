// A picture straight from an app's own site, or the copy in public/apps when that site
// is closed or answers with something else. An app's site is built from its GitHub main
// branch, so a new picture there shows up here within the hour with nothing to copy.
export async function fromApp(url: string | undefined, type: "image/png" | "image/jpeg", copy: string) {
  if (url) {
    try {
      const live = await fetch(url, { redirect: "error", signal: AbortSignal.timeout(5000), next: { revalidate: 3600 } });
      if (live.ok && live.headers.get("content-type") === type) {
        const picture = await live.arrayBuffer();
        if (picture.byteLength < 500_000) return new Response(picture, { headers: { "Content-Type": type } });
      }
    } catch {
      // The copy below stands in.
    }
  }
  return new Response(null, { status: 307, headers: { Location: copy } });
}
