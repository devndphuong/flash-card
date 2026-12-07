import type { Metadata } from "next";
import { Suspense } from "react";
import KanjiPage from "@/ui/kanji/KanjiPage";
import { Spinner } from "@/ui/common/ui";

export const metadata: Metadata = { title: "Kanji" };

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <KanjiPage />
    </Suspense>
  );
}
