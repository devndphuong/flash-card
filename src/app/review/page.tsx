import type { Metadata } from "next";
import { ReviewStudy } from "@/ui/study/pages";

export const metadata: Metadata = { title: "Test tổng hợp" };

export default function ReviewPage() {
  return <ReviewStudy />;
}
