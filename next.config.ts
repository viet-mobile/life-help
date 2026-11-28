// next.config.ts
import type { NextConfig } from "next";

/**
 * Baseline security headers for every response. The CSP is deliberately limited to directives that cannot break the
 * app (no script-src/style-src yet: the Next runtime needs nonces or hashes for that, to be done together with report-only testing).
 */
const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Content-Security-Policy", value: "frame-ancestors 'self'; object-src 'none'; base-uri 'self'; form-action 'self'" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(self), payment=(), usb=(), interest-cohort=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  typescript: {
    // Type checking is strictly enforced with full heap in npm run typecheck
    ignoreBuildErrors: true,
  },
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      { source: "/jiu/bridge", headers: [
        { key: "X-Frame-Options", value: "" },
        { key: "Content-Security-Policy", value: "frame-ancestors 'self' https://math.life.help https://english.life.help https://korean.life.help https://study.korean.life.help https://physics.life.help https://chemistry.life.help; object-src 'none'; base-uri 'self'; form-action 'self'" },
      ] },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/manifest.json",
        destination: "/manifest.webmanifest",
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/register",
        destination: "/tech/register",
        permanent: false,
      },
      {
        source: "/helper",
        destination: "/tech/register",
        permanent: false,
      },
      {
        source: "/helpers",
        destination: "/tech/register",
        permanent: false,
      },
    ];
  },
};

export default nextConfig;
