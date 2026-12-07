import type { Metadata } from "next";
import StatsPage from "@/ui/stats/StatsPage";

export const metadata: Metadata = { title: "Thống kê" };

export default function Page() {
  return <StatsPage />;
}
