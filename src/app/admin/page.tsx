import type { Metadata } from "next";
import AdminPage from "@/ui/account/AdminPage";

export const metadata: Metadata = { title: "Quản lý tài khoản", robots: { index: false } };

export default function Page() {
  return <AdminPage />;
}
