import type { Metadata } from "next";
import { AlphabetStudy } from "@/ui/study/pages";

export const metadata: Metadata = { title: "Bảng chữ cái" };

export default function AlphabetPage() {
  return <AlphabetStudy />;
}
