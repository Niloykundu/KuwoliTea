"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ExternalLink,
  FileEdit,
  LayoutGrid,
  Leaf,
  LogOut,
  Package,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";

export function AdminSidebar() {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.replace("/account");
    router.refresh();
  };

  const links = [
    { href: "/admin", label: "OVERVIEW", icon: LayoutGrid, match: (p: string) => p === "/admin" },
    {
      href: "/admin/orders",
      label: "ORDERS",
      icon: ShoppingBag,
      match: (p: string) => p.startsWith("/admin/orders"),
    },
    {
      href: "/admin/stock",
      label: "PACKET STOCK",
      icon: Package,
      match: (p: string) => p.startsWith("/admin/stock"),
    },
    {
      href: "/admin/catalog",
      label: "CATALOG",
      icon: Store,
      match: (p: string) => p.startsWith("/admin/catalog"),
    },
    {
      href: "/admin/users",
      label: "USERS",
      icon: Users,
      match: (p: string) => p.startsWith("/admin/users"),
    },
    {
      href: "/admin/content",
      label: "SITE CONTENT",
      icon: FileEdit,
      match: (p: string) => p.startsWith("/admin/content"),
    },
  ];

  return (
    <aside className="flex w-full flex-col justify-between bg-[#13342F] text-[#FAF6EE] md:sticky md:top-0 md:h-screen md:w-64 md:shrink-0">
      <div>
        <div className="flex items-center gap-3 px-6 py-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D8EAE9] text-[#13342F]">
            <Leaf className="h-4 w-4" />
          </div>
          <div className="leading-tight">
            <div className="font-serif-display text-lg font-semibold">Kuwoli</div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#D8EAE9]/70">
              ESTATE ADMIN
            </div>
          </div>
        </div>

        <nav className="mt-2 space-y-1 px-3">
          {links.map((item) => {
            const active = item.match(pathname);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded px-3.5 py-2.5 font-mono-label text-xs tracking-[0.1em] transition-colors ${
                  active
                    ? "border-l-2 border-[#DDA23F] bg-[#1B463F] text-white"
                    : "text-[#FAF6EE]/70 hover:bg-[#1B463F]/60 hover:text-white"
                }`}
              >
                <Icon className="h-4 w-4 text-[#DDA23F]" />
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded px-3.5 py-2.5 font-mono-label text-xs tracking-[0.1em] text-[#FAF6EE]/80 transition-colors hover:bg-[#994828] hover:text-white"
          >
            <LogOut className="h-4 w-4 text-[#DDA23F]" />
            <span>LOG OUT</span>
          </button>
        </nav>
      </div>

      <div className="space-y-4 border-t border-[#234B45] p-5">
        <Link
          href="/"
          className="flex w-full items-center justify-center gap-2 rounded border border-[#34615A] px-3 py-2 font-mono-label text-[11px] tracking-[0.1em] text-[#FAF6EE]/90 transition-colors hover:bg-[#1B463F]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          <span>VIEW STOREFRONT</span>
        </Link>

        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#DDA23F] font-mono-label text-xs font-bold text-[#13342F]">
            JP
          </div>
          <div className="leading-tight">
            <div className="text-xs font-medium text-white">Jagritee Production</div>
            <div className="font-mono-label text-[10px] text-[#FAF6EE]/60">
              Dibrugarh · Assam
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
}
