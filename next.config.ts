import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The old pages now live inside the single Flashcard hub.
  async redirects() {
    return [
      { source: "/review", destination: "/flashcard?mode=learn", permanent: false },
      { source: "/alphabet", destination: "/flashcard?deck=alphabet:1,2,3&mode=learn", permanent: false },
      { source: "/srs", destination: "/flashcard?deck=due&mode=srs", permanent: false },
      { source: "/quiz", destination: "/flashcard?mode=quiz", permanent: false },
    ];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
        ],
      },
      {
        source: "/strokes/:path*",
        headers: [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }],
      },
    ];
  },
};

export default nextConfig;
