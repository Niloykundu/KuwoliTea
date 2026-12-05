"use client";

import React, { useEffect, useState } from "react";
import { LogOut, RotateCcw } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useCart } from "@/components/CartContext";
import { Reveal } from "@/components/Reveal";

interface UserProfile {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: "customer" | "admin";
  verified: boolean;
}

interface OrderItem {
  id: number;
  product_id: number;
  product_name: string;
  sku: string;
  weight: string;
  quantity: number;
  unit_price: number;
  image_url: string;
}

interface Order {
  id: number;
  order_number: string;
  total: number;
  status: string;
  delivery_address: string;
  created_at: string;
  items: OrderItem[];
}

export default function AccountPage() {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"profile" | "signin">("profile");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [authError, setAuthError] = useState("");
  const [editingAddress, setEditingAddress] = useState(false);
  const [newAddress, setNewAddress] = useState("");
  const [reorderedId, setReorderedId] = useState<number | null>(null);

  const { addItem } = useCart();

  const loadAccount = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/me");
      const data = await res.json();
      setUser(data.user || null);
      setOrders(data.orders || []);
      if (data.user) {
        setNewAddress(data.user.address || "");
        setTab("profile");
      } else {
        setTab("signin");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAccount();
  }, []);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    const endpoint =
      authMode === "login" ? "/api/auth/login" : "/api/auth/register";
    const payload =
      authMode === "login"
        ? { email, password }
        : { name, email, password, phone, address };

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      setAuthError(data.error || "Authentication failed");
      return;
    }
    await loadAccount();
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOrders([]);
    setTab("signin");
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: newAddress }),
    });
    if (res.ok) {
      setEditingAddress(false);
      await loadAccount();
    }
  };

  const handleReorder = (order: Order) => {
    for (const item of order.items) {
      addItem(
        {
          product_id: item.product_id,
          name: item.product_name,
          sku: item.sku,
          weight: item.weight,
          category: "Assam Blend",
          price: item.unit_price,
          image_url: item.image_url,
        },
        item.quantity
      );
    }
    setReorderedId(order.id);
    setTimeout(() => setReorderedId(null), 1500);
  };

  const initials = user?.name
    ? user.name
        .split(" ")
        .map((n) => n[0])
        .join("")
        .slice(0, 2)
        .toUpperCase()
    : "KT";

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      <Header />

      {/* Dark Green Header */}
      <section className="bg-[#13342F] text-[#FAF6EE]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-10 sm:flex-row sm:items-end sm:px-6">
          <div>
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#DDA23F]">
              KUWOLI HARVEST CLUB
            </div>
            <h1 className="mt-2 font-serif-display text-4xl font-semibold">
              My Account
            </h1>
          </div>

          <div className="inline-flex rounded border border-[#2B534D] bg-[#0F2A26] p-1">
            <button
              onClick={() => user && setTab("profile")}
              className={`rounded px-4 py-1.5 font-mono-label text-[11px] tracking-[0.1em] transition-colors ${
                tab === "profile"
                  ? "bg-[#DDA23F] font-semibold text-[#13342F]"
                  : "text-[#FAF6EE]/70 hover:text-white"
              }`}
            >
              PROFILE &amp; ORDERS
            </button>
            <button
              onClick={() => setTab("signin")}
              className={`rounded px-4 py-1.5 font-mono-label text-[11px] tracking-[0.1em] transition-colors ${
                tab === "signin"
                  ? "bg-[#DDA23F] font-semibold text-[#13342F]"
                  : "text-[#FAF6EE]/70 hover:text-white"
              }`}
            >
              SIGN IN
            </button>
          </div>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
        {loading ? (
          <div className="h-64 animate-pulse rounded-lg border border-[#D8D2C5] bg-white" />
        ) : tab === "profile" && user ? (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left Profile & Address */}
            <Reveal direction="left" className="space-y-6 lg:col-span-4">
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <div className="flex items-center gap-4 border-b border-[#E6E0D4] pb-5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-[#D8EAE9] font-serif-display text-lg font-semibold text-[#13342F]">
                    {initials}
                  </div>
                  <div>
                    <h2 className="font-serif-display text-xl font-semibold">
                      {user.name}
                    </h2>
                    <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                      {user.role === "admin" ? "ESTATE ADMIN" : "HARVEST MEMBER"}
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-4 border-b border-[#E6E0D4] pb-5 text-sm">
                  <div>
                    <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                      EMAIL
                    </div>
                    <div className="mt-0.5">{user.email}</div>
                  </div>
                  <div>
                    <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                      PHONE
                    </div>
                    <div className="mt-0.5">{user.phone || "Not set"}</div>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between">
                  <button
                    onClick={handleLogout}
                    className="inline-flex items-center gap-1.5 font-mono-label text-[11px] tracking-[0.1em] text-[#13342F] hover:text-[#994828]"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>SIGN OUT</span>
                  </button>
                  <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    VERIFIED
                  </span>
                </div>
              </div>

              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <div className="flex items-center justify-between">
                  <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    DELIVERY ADDRESS
                  </span>
                  <span className="rounded-full bg-[#D8EAE9] px-2.5 py-0.5 font-mono-label text-[9px] font-semibold text-[#13342F]">
                    PRIMARY
                  </span>
                </div>

                {!editingAddress ? (
                  <>
                    <div className="mt-4 whitespace-pre-line border-b border-[#E6E0D4] pb-5 text-sm leading-relaxed text-[#13342F]">
                      {user.name}
                      {"\n"}
                      {user.address || "No delivery address saved yet."}
                    </div>
                    <button
                      onClick={() => setEditingAddress(true)}
                      className="font-mono-label mt-4 text-[10px] font-semibold tracking-[0.12em] text-[#994828] hover:underline"
                    >
                      REQUEST ADDRESS UPDATE
                    </button>
                  </>
                ) : (
                  <form onSubmit={handleSaveAddress} className="mt-4 space-y-3">
                    <textarea
                      rows={3}
                      required
                      value={newAddress}
                      onChange={(e) => setNewAddress(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2.5 text-xs"
                    />
                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="rounded bg-[#13342F] px-3 py-1.5 font-mono-label text-[10px] text-white"
                      >
                        SAVE
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingAddress(false)}
                        className="rounded border border-[#D8D2C5] px-3 py-1.5 font-mono-label text-[10px]"
                      >
                        CANCEL
                      </button>
                    </div>
                  </form>
                )}
              </div>
            </Reveal>

            {/* Right Order History */}
            <Reveal direction="right" delay={120} className="lg:col-span-8">
              <div className="flex items-end justify-between border-b border-[#D8D2C5] pb-4">
                <div>
                  <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
                    PAST &amp; ACTIVE SHIPMENTS
                  </div>
                  <h2 className="mt-1 font-serif-display text-2xl font-semibold">
                    Order History
                  </h2>
                </div>
                <span className="font-mono-label text-[11px] text-[#5C6B67]">
                  {orders.length} ORDERS
                </span>
              </div>

              <div className="mt-6 space-y-4">
                {orders.length === 0 ? (
                  <div className="rounded-lg border border-[#D8D2C5] bg-white p-8 text-center text-sm text-[#4C5C58]">
                    No past orders found for this account yet.
                  </div>
                ) : (
                  orders.map((order) => {
                    const summary = order.items
                      .map((i) => `${i.product_name} (${i.weight}) × ${i.quantity}`)
                      .join(", ");
                    const dateStr = new Date(order.created_at).toLocaleDateString(
                      "en-US",
                      { month: "short", day: "2-digit", year: "numeric" }
                    );

                    return (
                      <div
                        key={order.id}
                        className="rounded-lg border border-[#D8D2C5] bg-white p-5"
                      >
                        <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                          <div className="flex items-center gap-4 font-mono-label text-xs">
                            <span className="font-semibold text-[#13342F]">
                              {order.order_number}
                            </span>
                            <span className="text-[#5C6B67]">{dateStr}</span>
                          </div>
                          <span
                            className={`rounded-full px-3 py-0.5 font-mono-label text-[10px] font-semibold tracking-[0.08em] ${
                              order.status === "DISPATCHED"
                                ? "bg-[#D8EAE9] text-[#13342F]"
                                : order.status === "PACKED"
                                ? "bg-[#DDA23F]/25 text-[#994828]"
                                : "bg-[#EFECE3] text-[#4C5C58]"
                            }`}
                          >
                            {order.status}
                          </span>
                        </div>

                        <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
                          <div className="flex items-center gap-4">
                            <img
                              src={
                                order.items[0]?.image_url ||
                                "/api/uploads/packets/kuwoli-classic.jpg"
                              }
                              alt="Order tea packet"
                              className="h-14 w-14 rounded bg-[#F3EFE6] object-cover"
                            />
                            <div>
                              <div className="font-serif-display text-base font-medium">
                                {summary}
                              </div>
                              <div className="mt-0.5 text-xs text-[#5C6B67]">
                                Shipped to {order.delivery_address.split("\n")[0]}
                              </div>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="font-serif-display text-lg font-semibold">
                              ${order.total.toFixed(2)}
                            </div>
                            <button
                              onClick={() => handleReorder(order)}
                              className="mt-1.5 inline-flex items-center gap-1.5 rounded border border-[#13342F] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#13342F] hover:bg-[#13342F] hover:text-white"
                            >
                              <RotateCcw className="h-3 w-3" />
                              <span>
                                {reorderedId === order.id ? "ADDED ✓" : "REORDER"}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </Reveal>
          </div>
        ) : (
          /* Sign In / Create Account Panel */
          <div className="mx-auto max-w-md rounded-lg border border-[#D8D2C5] bg-white p-7">
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              {authMode === "login" ? "MEMBER SIGN IN" : "JOIN HARVEST CLUB"}
            </div>
            <h2 className="mt-1.5 font-serif-display text-2xl font-semibold">
              {authMode === "login" ? "Welcome Back" : "Create Your Account"}
            </h2>

            <form onSubmit={handleAuth} className="mt-6 space-y-4">
              {authMode === "register" && (
                <>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      FULL NAME
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PHONE
                    </label>
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      DELIVERY ADDRESS
                    </label>
                    <textarea
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-sm"
                    />
                  </div>
                </>
              )}

              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ananya.baruah@example.com"
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-sm"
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
                  placeholder="••••••••"
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-sm"
                />
              </div>

              {authError && (
                <p className="text-xs text-[#994828]">{authError}</p>
              )}

              <button
                type="submit"
                className="w-full rounded bg-[#13342F] py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F]"
              >
                {authMode === "login" ? "SIGN IN" : "CREATE ACCOUNT"}
              </button>
            </form>

            <div className="mt-5 border-t border-[#E6E0D4] pt-4 text-center text-xs text-[#4C5C58]">
              {authMode === "login" ? (
                <>
                  New to Kuwoli Tea?{" "}
                  <button
                    onClick={() => setAuthMode("register")}
                    className="font-semibold text-[#994828] hover:underline"
                  >
                    Create an account
                  </button>
                </>
              ) : (
                <>
                  Already a member?{" "}
                  <button
                    onClick={() => setAuthMode("login")}
                    className="font-semibold text-[#994828] hover:underline"
                  >
                    Sign in
                  </button>
                </>
              )}
            </div>

            <div className="mt-4 rounded bg-[#FAF6EE] p-3 font-mono-label text-[10px] leading-relaxed text-[#5C6B67]">
              DEMO ACCOUNTS:
              <br />
              Customer: ananya.baruah@example.com / kuwoli123
              <br />
              Estate Admin: admin@kuwolitea.com / admin123
            </div>
          </div>
        )}
      </main>

      <Footer variant="compact" ctaLabel="SHOP PACKET TEAS" ctaHref="/packet-teas" />
    </div>
  );
}
