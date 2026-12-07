import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Flashcard Tiếng Nhật",
    short_name: "Flashcard",
    description: "Học từ vựng, Kanji, bộ thủ và JLPT N5–N1 với flashcard và lặp lại ngắt quãng.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f6fb",
    theme_color: "#4f46e5",
    lang: "vi",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
