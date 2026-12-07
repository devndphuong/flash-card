import type { Metadata } from "next";
import SrsPage from "@/ui/srs/SrsPage";

export const metadata: Metadata = { title: "Ôn tập hôm nay" };

export default function Page() {
  return <SrsPage />;
}
