"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

const LINKS = [
  { href: "/", label: "📚 Từ vựng", color: "bg-blue-500" },
  { href: "/review", label: "📝 Test tổng hợp", color: "bg-orange-500" },
  { href: "/alphabet", label: "あア Bảng chữ cái", color: "bg-pink-500" },
  { href: "/srs", label: "🧠 Ôn tập hôm nay", color: "bg-teal-600" },
  { href: "/quiz", label: "✍️ Kiểm tra", color: "bg-violet-600" },
  { href: "/stats", label: "📊 Thống kê", color: "bg-slate-600" },
];

const NavBar: React.FC = () => {
  const pathname = usePathname();
  return (
    <nav aria-label="Điều hướng" className="flex flex-wrap gap-2 justify-center">
      {LINKS.map((link) => {
        const active = pathname === link.href;
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? "page" : undefined}
            className={`px-3 py-2 ${link.color} text-white rounded-md text-sm text-center ${
              active ? "ring-2 ring-offset-2 ring-gray-400" : "opacity-90 hover:opacity-100"
            }`}
          >
            {link.label}
          </Link>
        );
      })}
    </nav>
  );
};

export default NavBar;
