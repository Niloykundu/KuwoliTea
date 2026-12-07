"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Leaf } from "lucide-react";
import { AdminSidebar } from "./AdminSidebar";

let cachedAdminAuthorized = false;

export function AdminGuard({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<"loading" | "authorized" | "unauthorized">(
    cachedAdminAuthorized ? "authorized" : "loading"
  );
  const [email, setEmail] = useState("admin@kuwolitea.com");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const checkAuth = async () => {
    try {
      const res = await fetch("/api/auth/me?lite=1");
      const data = await res.json();
      if (data?.user?.role === "admin") {
        cachedAdminAuthorized = true;
        setStatus("authorized");
      } else {
        cachedAdminAuthorized = false;
        setStatus("unauthorized");
      }
    } catch {
      cachedAdminAuthorized = false;
      setStatus("unauthorized");
    }
  };

  useEffect(() => {
    if (!cachedAdminAuthorized) {
      checkAuth();
    }
  }, []);

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json();
    if (!res.ok) {
      setError(data.error || "Sign in failed");
      return;
    }
    if (data.user?.role !== "admin") {
      setError("This account does not have Estate Admin privileges.");
      return;
    }
    cachedAdminAuthorized = true;
    setStatus("authorized");
  };

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE]">
        <div className="font-mono-label text-xs tracking-[0.14em] text-[#5C6B67]">
          LOADING ESTATE CONSOLE...
        </div>
      </div>
    );
  }

  if (status === "unauthorized") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#13342F] px-4">
        <div className="w-full max-w-md rounded-lg border border-[#2B534D] bg-[#FAF6EE] p-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#13342F] text-[#FAF6EE]">
              <Leaf className="h-5 w-5" />
            </div>
            <div>
              <div className="font-serif-display text-xl font-semibold text-[#13342F]">
                Kuwoli Estate Admin
              </div>
              <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                JAGRITEE PRODUCTION · DIBRUGARH
              </div>
            </div>
          </div>

          <form onSubmit={handleAdminLogin} className="mt-6 space-y-4">
            <div>
              <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                ADMIN EMAIL
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded border border-[#D8D2C5] bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                PASSWORD
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                className="w-full rounded border border-[#D8D2C5] bg-white px-3 py-2 text-sm"
              />
            </div>
            {error && <p className="text-xs text-[#994828]">{error}</p>}
            <button
              type="submit"
              className="w-full rounded bg-[#13342F] py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F]"
            >
              SIGN IN TO ESTATE ADMIN
            </button>
          </form>

          <div className="mt-5 flex items-center justify-end border-t border-[#D8D2C5] pt-4 text-xs">
            <Link href="/" className="font-semibold text-[#994828] hover:underline">
              Storefront →
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF6EE] md:flex-row">
      <AdminSidebar />
      <div className="flex-1 overflow-x-hidden">{children}</div>
    </div>
  );
}
