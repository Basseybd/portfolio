/** @type {import('next').NextConfig} */

// Production gets a content security policy. Previews skip it so Vercel's
// preview toolbar can load; every other header applies everywhere.
const csp = [
  "default-src 'self'",
  // Next's inline bootstrap and the first-visit intro script run inline.
  "script-src 'self' 'unsafe-inline'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  // The app demos on /work play from the apps' own sites, so they're always the newest.
  "media-src 'self' https://santal-app.vercel.app https://scuff-public.vercel.app https://slather-app.vercel.app",
  // The contact form posts to Formspree.
  "connect-src 'self' https://formspree.io",
  "form-action 'self' https://formspree.io",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const headers = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
  ...(process.env.VERCEL_ENV === "production" ? [{ key: "Content-Security-Policy", value: csp }] : []),
];

const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // Short links to share with friends.
  async redirects() {
    return [
      { source: "/apps", destination: "/work#apps", permanent: false },
      { source: "/testflight", destination: "/work#testflight", permanent: false },
      { source: "/shop", destination: "/life#closet", permanent: false },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers },
      // Photos and app files keep their names when they change, so browsers hold on to them
      // for a while and check for a new one in the background.
      { source: "/photos/:file(.*\\.webp)", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      { source: "/bassey-duke-portrait.webp", headers: [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=2592000" }] },
      { source: "/apps/:file(.*\\.(?:webp|mp4))", headers: [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }] },
      // Shared plans are other people's content: never indexed, never cached.
      {
        source: "/scuff/s/:path*",
        headers: [
          { key: "X-Robots-Tag", value: "noindex, nofollow" },
          { key: "Cache-Control", value: "no-store" },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
