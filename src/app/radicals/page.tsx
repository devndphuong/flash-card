import type { Metadata } from "next";
import { Suspense } from "react";
import RadicalsPage from "@/ui/kanji/RadicalsPage";
import { Spinner } from "@/ui/common/ui";

export const metadata: Metadata = { title: "214 bộ thủ" };

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <RadicalsPage />
    </Suspense>
  );
}
