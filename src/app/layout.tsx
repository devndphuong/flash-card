import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Noto_Sans_JP, Noto_Serif_JP } from "next/font/google";
import "./globals.css";
import AppShell from "@/ui/shell/AppShell";
import { THEME_INIT_SCRIPT } from "@/ui/shell/theme";

const uiFont = Be_Vietnam_Pro({
  variable: "--font-ui",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const jpSans = Noto_Sans_JP({
  variable: "--font-jp-sans",
  weight: ["400", "500", "700"],
  preload: false,
});

const jpSerif = Noto_Serif_JP({
  variable: "--font-jp-serif",
  weight: ["400", "600"],
  preload: false,
});

export const metadata: Metadata = {
  title: {
    default: "Nihongo Flashcard",
    template: "%s | Nihongo Flashcard",
  },

  description:
    "Học tiếng Nhật hiệu quả bằng flashcard thông minh. Ghi nhớ từ vựng, Kanji, Hiragana và ngữ pháp N5-N1 nhanh hơn mỗi ngày.",

  keywords: [
    "Flashcard tiếng Nhật",
    "Học tiếng Nhật",
    "Japanese Flashcard",
    "Kanji",
    "Hiragana",
    "Katakana",
    "JLPT",
    "JLPT N5",
    "JLPT N4",
    "Anki",
    "Từ vựng tiếng Nhật",
  ],

  authors: [{ name: "Phuong Nguyen" }],

  creator: "Phuong Nguyen",

  metadataBase: new URL("https://flash-card-jet.vercel.app/"),

  icons: {
    icon: "/logo.ico",
    shortcut: "/logo.ico",
    apple: "/icon-192.png",
  },
  appleWebApp: { capable: true, title: "Nihongo", statusBarStyle: "default" },
  openGraph: {
    title: "Nihongo Flashcard",
    description:
      "Học tiếng Nhật hiệu quả bằng flashcard thông minh.",
    url: "https://flash-card-jet.vercel.app/",
    siteName: "Nihongo Flashcard",
    images: [
      {
        url: "/logo.png",
        width: 1200,
        height: 630,
        alt: "Nihongo Flashcard",
      },
    ],
    locale: "vi_VN",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Nihongo Flashcard",
    description:
      "Học tiếng Nhật hiệu quả bằng flashcard thông minh.",
    images: ["/logo.png"],
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f5f6fb" },
    { media: "(prefers-color-scheme: dark)", color: "#0d0f17" },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi" suppressHydrationWarning>
      <head>
        {/* Sets the colour theme before the first paint, so dark mode does not flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className={`${uiFont.variable} ${jpSans.variable} ${jpSerif.variable} antialiased`}>
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
