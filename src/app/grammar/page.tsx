import type { Metadata } from "next";
import GrammarPage from "@/ui/grammar/GrammarPage";

export const metadata: Metadata = { title: "Ngữ pháp" };

export default function Page() {
  return <GrammarPage />;
}
