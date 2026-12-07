import type { Metadata } from "next";
import { Suspense } from "react";
import FlashcardHub from "@/ui/flashcard/FlashcardHub";
import { Spinner } from "@/ui/common/ui";

export const metadata: Metadata = { title: "Flashcard" };

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <FlashcardHub />
    </Suspense>
  );
}
