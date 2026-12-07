import type { Metadata } from "next";
import QuizPage from "@/ui/quiz/QuizPage";

export const metadata: Metadata = { title: "Kiểm tra" };

export default function Page() {
  return <QuizPage />;
}
