import type { Metadata } from "next";
import AccountPage from "@/ui/account/AccountPage";

export const metadata: Metadata = { title: "Tài khoản" };

export default function Page() {
  return <AccountPage />;
}
