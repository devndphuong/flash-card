import type { Metadata } from "next";
import { Suspense } from "react";
import SearchPage from "@/ui/search/SearchPage";
import { Spinner } from "@/ui/common/ui";

export const metadata: Metadata = { title: "Tra cứu" };

export default function Page() {
  return (
    <Suspense fallback={<Spinner />}>
      <SearchPage />
    </Suspense>
  );
}
