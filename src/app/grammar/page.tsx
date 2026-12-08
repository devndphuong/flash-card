import type { Metadata } from "next";
import GrammarPage from "@/ui/grammar/GrammarPage";

export const metadata: Metadata = { title: "Bưu thiếp ngữ pháp" };

export default function Page() {
  return <GrammarPage />;
}
