"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, RotateCcw } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useCart } from "@/components/CartContext";
import { Reveal } from "@/components/Reveal";
import { formatINR } from "@/lib/currency";
import {
  AddressFields,
  AddressParts,
  EMPTY_ADDRESS,
  formatAddress,
  parseAddress,
} from "@/components/AddressFields";
import {
  createUserWithEmailAndPassword,
  getFirebaseAuth,
  getRedirectResult,
  isFirebaseConfigured,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
} from "@/lib/firebase";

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
  const router = useRouter();
  const [user, setUser] = useState<UserProfile | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"profile" | "signin">("profile");
  const [authMode, setAuthMode] = useState<"login" | "register">("login");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [addressParts, setAddressParts] = useState<AddressParts>(EMPTY_ADDRESS);
  const [authError, setAuthError] = useState("");
  const [authNotice, setAuthNotice] = useState("");
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [editingProfile, setEditingProfile] = useState(false);
  const [editName, setEditName] = useState("");
  const [editPhone, setEditPhone] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);
  const [editingAddress, setEditingAddress] = useState(false);
  const [editAddressParts, setEditAddressParts] = useState<AddressParts>(EMPTY_ADDRESS);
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
        if (data.user.role === "admin") {
          router.replace("/admin");
          return;
        }
        setEditName(data.user.name || "");
        setEditPhone(data.user.phone || "");
        setEditAddressParts(parseAddress(data.user.address || ""));
        setTab("profile");
      } else {
        setTab("signin");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const oauthErr = params.get("oauth_error");
    if (oauthErr === "missing_config") {
      setAuthError(
        "Google Sign-In needs GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env.local."
      );
    } else if (oauthErr) {
      setAuthError("Google sign-in could not be completed. Please try again.");
    }

    const init = async () => {
      if (isFirebaseConfigured()) {
        try {
          const { auth } = getFirebaseAuth();
          const redirectResult = await getRedirectResult(auth);
          if (redirectResult?.user) {
            const idToken = await redirectResult.user.getIdToken();
            await syncFirebaseSession(idToken);
            return;
          }
        } catch (err) {
          const code = (err as { code?: string })?.code;
          if (code === "auth/unauthorized-domain") {
            setAuthError(
              `Domain "${window.location.hostname}" is not authorized in Firebase. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
            );
          } else if (err instanceof Error) {
            setAuthError(err.message);
          }
        }
      }
      await loadAccount();
    };
    init();
  }, []);

  const syncFirebaseSession = async (
    idToken: string,
    extra?: { name?: string; phone?: string; address?: string }
  ) => {
    const res = await fetch("/api/auth/firebase", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken, ...extra }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Authentication failed");
    await loadAccount();
  };

  const handleFirebaseGoogleAuth = async () => {
    setAuthError("");
    if (!isFirebaseConfigured()) {
      setAuthError("Firebase configuration is missing in environment variables.");
      return;
    }
    setGoogleLoading(true);
    try {
      const { auth, googleProvider } = getFirebaseAuth();
      const credential = await signInWithPopup(auth, googleProvider);
      const idToken = await credential.user.getIdToken();
      await syncFirebaseSession(idToken);
    } catch (err) {
      const code = (err as { code?: string })?.code;
      if (
        code === "auth/popup-blocked" ||
        code === "auth/cancelled-popup-request" ||
        code === "auth/operation-not-supported-in-this-environment"
      ) {
        const { auth, googleProvider } = getFirebaseAuth();
        await signInWithRedirect(auth, googleProvider);
        return;
      }
      if (code === "auth/unauthorized-domain") {
        setAuthError(
          `Domain "${window.location.hostname}" is not authorized in Firebase. Add it under Firebase Console → Authentication → Settings → Authorized domains.`
        );
      } else {
        setAuthError(
          err instanceof Error ? err.message : "Google sign-in failed"
        );
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleResetPassword = async () => {
    setAuthError("");
    setAuthNotice("");
    if (!email.trim()) {
      setAuthError("Enter your email address above first to reset your password.");
      return;
    }
    if (!isFirebaseConfigured()) {
      setAuthError("Firebase configuration is missing in .env.local.");
      return;
    }
    setEmailLoading(true);
    try {
      const { auth } = getFirebaseAuth();
      await sendPasswordResetEmail(auth, email.trim());
      setAuthNotice(
        `Password reset email sent to ${email.trim()}. Check your inbox (and spam folder).`
      );
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Could not send password reset email"
      );
    } finally {
      setEmailLoading(false);
    }
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError("");
    setAuthNotice("");
    setEmailLoading(true);

    try {
      if (isFirebaseConfigured()) {
        const { auth } = getFirebaseAuth();
        if (authMode === "register") {
          const cred = await createUserWithEmailAndPassword(
            auth,
            email.trim(),
            password
          );
          if (name.trim()) {
            await updateProfile(cred.user, { displayName: name.trim() });
          }
          await sendEmailVerification(cred.user);
          await signOut(auth);
          setAuthMode("login");
          setAuthNotice(
            `Verification email sent to ${email.trim()}. Please click the link in your inbox, then sign in.`
          );
          return;
        } else {
          let firebaseWorked = false;
          try {
            const cred = await signInWithEmailAndPassword(
              auth,
              email.trim(),
              password
            );
            firebaseWorked = true;
            if (!cred.user.emailVerified) {
              await sendEmailVerification(cred.user);
              await signOut(auth);
              setAuthError(
                `Please verify your email before signing in. A verification link was sent to ${email.trim()}.`
              );
              return;
            }
            const idToken = await cred.user.getIdToken();
            await syncFirebaseSession(idToken);
            return;
          } catch (fbErr) {
            if (firebaseWorked) throw fbErr;
            // Fall back to Postgres demo/admin auth if account isn't in Firebase yet
          }
        }
      }

      const address = formatAddress(addressParts);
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
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : "Authentication failed"
      );
    } finally {
      setEmailLoading(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setOrders([]);
    setTab("signin");
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await fetch("/api/auth/me", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: editName.trim(),
          phone: editPhone.trim(),
          address: formatAddress(editAddressParts),
        }),
      });
      if (res.ok) {
        setEditingProfile(false);
        await loadAccount();
      }
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/auth/me", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ address: formatAddress(editAddressParts) }),
    });
    if (res.ok) {
      setEditingAddress(false);
      await loadAccount();
    }
  };

  const [cancellingId, setCancellingId] = useState<number | null>(null);

  const handleCancelOrder = async (orderId: number, orderNumber: string) => {
    if (!confirm(`Cancel order ${orderNumber}?`)) return;
    setCancellingId(orderId);
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      if (res.ok) {
        await loadAccount();
      }
    } finally {
      setCancellingId(null);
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

          {!user && (
            <div className="inline-flex rounded border border-[#2B534D] bg-[#0F2A26] p-1">
              <button
                onClick={() => setTab("signin")}
                className="rounded bg-[#DDA23F] px-4 py-1.5 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#13342F]"
              >
                SIGN IN
              </button>
            </div>
          )}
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
                <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-5">
                  <div className="flex items-center gap-4">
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
                  {!editingProfile && (
                    <button
                      onClick={() => setEditingProfile(true)}
                      className="font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#994828] hover:underline"
                    >
                      EDIT
                    </button>
                  )}
                </div>

                {!editingProfile ? (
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
                ) : (
                  <form
                    onSubmit={handleSaveProfile}
                    className="mt-5 space-y-3 border-b border-[#E6E0D4] pb-5"
                  >
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        FULL NAME
                      </label>
                      <input
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        PHONE NUMBER
                      </label>
                      <input
                        type="text"
                        value={editPhone}
                        onChange={(e) => setEditPhone(e.target.value)}
                        placeholder="+91 98640 21450"
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <AddressFields
                      value={editAddressParts}
                      onChange={setEditAddressParts}
                      compact
                    />
                    <div className="flex gap-2 pt-1">
                      <button
                        type="submit"
                        disabled={savingProfile}
                        className="rounded bg-[#13342F] px-3.5 py-1.5 font-mono-label text-[10px] font-semibold text-white disabled:opacity-60"
                      >
                        {savingProfile ? "SAVING..." : "SAVE PROFILE"}
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingProfile(false)}
                        className="rounded border border-[#D8D2C5] px-3.5 py-1.5 font-mono-label text-[10px]"
                      >
                        CANCEL
                      </button>
                    </div>
                  </form>
                )}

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
                    <AddressFields
                      value={editAddressParts}
                      onChange={setEditAddressParts}
                      required
                      compact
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
                              order.status === "CANCELLED"
                                ? "bg-red-100 text-red-700"
                                : order.status === "DISPATCHED" || order.status === "DELIVERED"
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
                              {formatINR(order.total)}
                            </div>
                            <div className="mt-1.5 flex flex-wrap justify-end gap-2">
                              {order.status === "PENDING" && (
                                <button
                                  type="button"
                                  disabled={cancellingId === order.id}
                                  onClick={() => handleCancelOrder(order.id, order.order_number)}
                                  className="inline-flex items-center gap-1 rounded border border-red-300 bg-red-50 px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-red-700 hover:bg-red-100 disabled:opacity-60"
                                >
                                  {cancellingId === order.id ? "CANCELLING..." : "CANCEL ORDER"}
                                </button>
                              )}
                              <button
                                onClick={() => handleReorder(order)}
                                className="inline-flex items-center gap-1.5 rounded border border-[#13342F] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#13342F] hover:bg-[#13342F] hover:text-white"
                              >
                                <RotateCcw className="h-3 w-3" />
                                <span>
                                  {reorderedId === order.id ? "ADDED ✓" : "REORDER"}
                                </span>
                              </button>
                            </div>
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

            <button
              type="button"
              disabled={googleLoading}
              onClick={handleFirebaseGoogleAuth}
              className="mt-5 flex w-full items-center justify-center gap-2.5 rounded border border-[#D8D2C5] bg-white py-2.5 text-xs font-semibold text-[#13342F] transition-all hover:border-[#13342F] hover:bg-[#FAF6EE] active:scale-[0.99] disabled:opacity-60"
            >
              <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
                />
              </svg>
              <span>
                {googleLoading
                  ? "Connecting with Google..."
                  : authMode === "login"
                  ? "Continue with Google"
                  : "Sign up with Google"}
              </span>
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-[#E6E0D4]" />
              <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                OR
              </span>
              <div className="h-px flex-1 bg-[#E6E0D4]" />
            </div>

            <form onSubmit={handleAuth} className="space-y-4">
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
                  <AddressFields
                    value={addressParts}
                    onChange={setAddressParts}
                    compact
                  />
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
                <div className="mb-1 flex items-center justify-between">
                  <label className="font-mono-label text-[10px] text-[#5C6B67]">
                    PASSWORD
                  </label>
                  {authMode === "login" && (
                    <button
                      type="button"
                      onClick={handleResetPassword}
                      className="font-mono-label text-[10px] font-semibold text-[#994828] hover:underline"
                    >
                      FORGOT PASSWORD?
                    </button>
                  )}
                </div>
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-sm"
                />
              </div>

              {authNotice && (
                <div className="rounded border border-[#13342F]/20 bg-[#D8EAE9]/60 px-3 py-2 text-xs text-[#13342F]">
                  {authNotice}
                </div>
              )}

              {authError && (
                <p className="text-xs text-[#994828]">{authError}</p>
              )}

              <button
                type="submit"
                disabled={emailLoading}
                className="w-full rounded bg-[#13342F] py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F] disabled:opacity-60"
              >
                {emailLoading
                  ? "PLEASE WAIT..."
                  : authMode === "login"
                  ? "SIGN IN"
                  : "CREATE ACCOUNT"}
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
          </div>
        )}
      </main>

      <Footer variant="compact" ctaLabel="SHOP PACKET TEAS" ctaHref="/packet-teas" />
    </div>
  );
}
