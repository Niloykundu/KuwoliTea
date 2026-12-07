"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, Leaf, Menu, ShoppingBag, User, X } from "lucide-react";
import { useCart } from "./CartContext";
import { DEFAULT_SITE_CONTENT } from "@/lib/default-content";

let cachedAuthState: { fetched: boolean; user: { name: string; role: string } | null } = {
  fetched: false,
  user: null,
};

let cachedBrandState: {
  fetched: boolean;
  brand: typeof DEFAULT_SITE_CONTENT.brand;
} = {
  fetched: false,
  brand: DEFAULT_SITE_CONTENT.brand,
};

export function Header() {
  const pathname = usePathname();
  const { totalCount, lastAddedName } = useCart();
  const [user, setUser] = useState<{ name: string; role: string } | null>(cachedAuthState.user);
  const [brand, setBrand] = useState(cachedBrandState.brand);
  const [bump, setBump] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const shouldRefreshAuth =
      !cachedAuthState.fetched ||
      pathname === "/account" ||
      pathname.startsWith("/admin");
    if (shouldRefreshAuth) {
      fetch("/api/auth/me?lite=1")
        .then((r) => r.json())
        .then((data) => {
          const nextUser = data?.user || null;
          cachedAuthState = { fetched: true, user: nextUser };
          setUser(nextUser);
        })
        .catch(() => {});
    }

    if (!cachedBrandState.fetched || pathname.startsWith("/admin/content")) {
      fetch("/api/content")
        .then((r) => r.json())
        .then((data) => {
          if (data?.content?.brand) {
            cachedBrandState = { fetched: true, brand: data.content.brand };
            setBrand(data.content.brand);
          }
        })
        .catch(() => {});
    }
  }, [pathname]);

  useEffect(() => {
    if (totalCount === 0) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 420);
    return () => clearTimeout(t);
  }, [totalCount]);

  const navLinks = [
    { href: "/packet-teas", label: "PACKET TEAS" },
    { href: "/our-estate", label: "OUR ESTATE" },
    { href: "/contact", label: "CONTACT" },
  ];

  return (
    <>
      <header className="sticky top-0 z-40 border-b border-[#D8D2C5] bg-[#FAF6EE]/95 backdrop-blur-sm transition-shadow">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-3 group">
            {brand.logo_url ? (
              <img
                src={brand.logo_url}
                alt={brand.name || "Kuwoli"}
                className="h-9 w-9 rounded-full border border-[#D8D2C5] bg-white object-cover transition-transform duration-300 group-hover:scale-105"
              />
            ) : (
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#13342F] text-[#FAF6EE] transition-transform duration-300 group-hover:scale-105 group-hover:rotate-6">
                <Leaf className="h-4 w-4" />
              </div>
            )}
            <div className="leading-tight">
              <div className="font-serif-display text-lg font-semibold tracking-tight text-[#13342F]">
                {brand.name || "Kuwoli"}
              </div>
              <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#5C6B67]">
                {brand.tagline || "JAGRITEE · ASSAM"}
              </div>
            </div>
          </Link>

          <nav className="hidden items-center gap-8 md:flex">
            {navLinks.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`font-mono-label text-xs tracking-[0.12em] transition-colors pb-1 ${
                    active
                      ? "border-b-2 border-[#994828] text-[#994828] font-semibold"
                      : "text-[#13342F]/80 hover:text-[#13342F]"
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            {user?.role === "admin" && (
              <Link
                href="/admin"
                className="hidden sm:inline-flex items-center gap-1.5 rounded border border-[#994828] bg-[#994828] px-3 py-1.5 font-mono-label text-[11px] font-semibold tracking-[0.08em] text-[#FAF6EE] transition-all hover:bg-[#b25531] active:scale-95"
              >
                <span>ADMIN</span>
              </Link>
            )}
            <Link
              href={user?.role === "admin" ? "/admin" : "/account"}
              className={`inline-flex items-center gap-1.5 rounded border px-3 py-1.5 font-mono-label text-[11px] tracking-[0.08em] transition-all active:scale-95 ${
                pathname === "/account"
                  ? "border-[#994828] text-[#994828] bg-[#994828]/5"
                  : "border-[#D8D2C5] bg-white text-[#13342F] hover:border-[#13342F]"
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span>{user ? "ACCOUNT" : "LOGIN"}</span>
            </Link>
            <Link
              href="/cart"
              className={`inline-flex items-center gap-2 rounded border px-3 py-1.5 font-mono-label text-[11px] tracking-[0.08em] transition-all active:scale-95 ${
                pathname === "/cart"
                  ? "border-[#994828] text-[#994828] bg-[#994828]/5"
                  : "border-[#D8D2C5] bg-white text-[#13342F] hover:border-[#13342F]"
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5" />
              <span>CART</span>
              <span
                className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#994828] px-1 text-[10px] font-semibold text-white ${
                  bump ? "animate-cart-bump" : ""
                }`}
              >
                {totalCount}
              </span>
            </Link>
            <button
              type="button"
              aria-label="Toggle navigation menu"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded border border-[#D8D2C5] bg-white p-1.5 text-[#13342F] hover:border-[#13342F] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="border-t border-[#D8D2C5] bg-[#FAF6EE] px-4 py-3 md:hidden">
            <div className="flex flex-col gap-1">
              {[
                { href: "/", label: "HOME" },
                ...navLinks,
                ...(user?.role === "admin"
                  ? [{ href: "/admin", label: "ADMIN DASHBOARD" }]
                  : []),
              ].map((link) => {
                const active = pathname === link.href;
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`rounded px-3 py-2.5 font-mono-label text-xs tracking-[0.12em] transition-colors ${
                      active
                        ? "bg-[#13342F] text-[#FAF6EE] font-semibold"
                        : "text-[#13342F] hover:bg-[#EFECE3]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </div>
          </nav>
        )}
      </header>

      {lastAddedName && (
        <div className="animate-toast-in fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg border border-[#2B534D] bg-[#13342F] px-4 py-3 text-[#FAF6EE] shadow-xl">
          <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#DDA23F] text-[#13342F]">
            <Check className="h-3.5 w-3.5 stroke-[2.5]" />
          </span>
          <div className="text-xs">
            <div className="font-medium">{lastAddedName} added to basket</div>
            <Link
              href="/cart"
              className="font-mono-label text-[10px] tracking-[0.08em] text-[#DDA23F] hover:underline"
            >
              VIEW TEA BASKET →
            </Link>
          </div>
        </div>
      )}
    </>
  );
}
