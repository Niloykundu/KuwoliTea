"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Mail, Plus, Search, Shield, Trash2, Users, X } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";
import { formatINR } from "@/lib/currency";
import {
  AddressFields,
  AddressParts,
  EMPTY_ADDRESS,
  formatAddress,
} from "@/components/AddressFields";
import { getFirebaseAuth, isFirebaseConfigured, sendPasswordResetEmail } from "@/lib/firebase";

interface RegisteredUser {
  id: number;
  name: string;
  email: string;
  phone: string;
  address: string;
  role: "customer" | "admin";
  verified: boolean;
  google_id: string | null;
  created_at: string;
  order_count: number;
  total_spent: number;
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState<RegisteredUser[]>([]);
  const [filter, setFilter] = useState<"ALL" | "CUSTOMER" | "ADMIN">("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [newPhone, setNewPhone] = useState("");
  const [newAddressParts, setNewAddressParts] = useState<AddressParts>(EMPTY_ADDRESS);
  const [newRole, setNewRole] = useState<"customer" | "admin">("customer");
  const [actionError, setActionError] = useState("");
  const [actionNotice, setActionNotice] = useState("");
  const [savingUser, setSavingUser] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/users");
      const data = await res.json();
      if (data?.users) setUsers(data.users);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const toggleRole = async (u: RegisteredUser) => {
    setActionError("");
    const nextRole = u.role === "admin" ? "customer" : "admin";
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: u.id, role: nextRole }),
    });
    if (res.ok) {
      await loadUsers();
    }
  };

  const handleAddUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingUser(true);
    setActionError("");
    try {
      const res = await fetch("/api/admin/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newName,
          email: newEmail,
          password: newPassword,
          phone: newPhone,
          address: formatAddress(newAddressParts),
          role: newRole,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to add user");
      setShowAdd(false);
      setNewName("");
      setNewEmail("");
      setNewPassword("");
      setNewPhone("");
      setNewAddressParts(EMPTY_ADDRESS);
      setNewRole("customer");
      await loadUsers();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : "Failed to add user");
    } finally {
      setSavingUser(false);
    }
  };

  const handleDeleteUser = async (u: RegisteredUser) => {
    if (!confirm(`Delete user ${u.name} (${u.email})?`)) return;
    setActionError("");
    setActionNotice("");
    const res = await fetch(`/api/admin/users?id=${u.id}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (!res.ok) {
      setActionError(data.error || "Could not delete user");
      return;
    }
    await loadUsers();
  };

  const handleAdminResetPassword = async (u: RegisteredUser) => {
    setActionError("");
    setActionNotice("");
    if (!isFirebaseConfigured()) {
      setActionError("Firebase is not configured in .env.local.");
      return;
    }
    try {
      const { auth } = getFirebaseAuth();
      await sendPasswordResetEmail(auth, u.email);
      setActionNotice(`Password reset email sent to ${u.email}.`);
    } catch (err) {
      setActionError(
        err instanceof Error ? err.message : "Could not send password reset email"
      );
    }
  };

  const filtered = users.filter((u) => {
    const matchesRole =
      filter === "ALL" || u.role.toUpperCase() === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.phone || "").toLowerCase().includes(q);
    return matchesRole && matchesSearch;
  });

  const verifiedCount = users.filter((u) => u.verified).length;
  const firebaseCount = users.filter((u) => Boolean(u.google_id)).length;
  const adminCount = users.filter((u) => u.role === "admin").length;

  return (
    <AdminGuard>
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              HARVEST CLUB DIRECTORY
            </div>
            <h1 className="mt-0.5 font-serif-display text-2xl font-semibold">
              Registered Users
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C6B67]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, email, phone..."
                className="w-60 rounded border border-[#D8D2C5] bg-[#FAF6EE] py-2 pl-8 pr-3 text-xs focus:border-[#13342F] focus:outline-none"
              />
            </div>
            <button
              onClick={() => {
                setActionError("");
                setShowAdd(true);
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ADD USER</span>
            </button>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        {actionNotice && (
          <div className="rounded border border-[#13342F]/20 bg-[#D8EAE9]/70 px-4 py-2.5 text-xs text-[#13342F]">
            {actionNotice}
          </div>
        )}
        {actionError && !showAdd && (
          <div className="rounded border border-[#994828] bg-[#994828]/10 px-4 py-2.5 text-xs text-[#994828]">
            {actionError}
          </div>
        )}
        <Reveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
              <div>
                <div className="font-mono-label text-[10px] text-[#5C6B67]">
                  TOTAL USERS
                </div>
                <div className="mt-2 font-serif-display text-3xl font-semibold">
                  {users.length}
                </div>
              </div>
              <Users className="h-5 w-5 text-[#13342F]" />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
              <div>
                <div className="font-mono-label text-[10px] text-[#5C6B67]">
                  VERIFIED
                </div>
                <div className="mt-2 font-serif-display text-3xl font-semibold">
                  {verifiedCount}
                </div>
              </div>
              <CheckCircle2 className="h-5 w-5 text-[#13342F]" />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
              <div>
                <div className="font-mono-label text-[10px] text-[#5C6B67]">
                  GOOGLE / FIREBASE AUTH
                </div>
                <div className="mt-2 font-serif-display text-3xl font-semibold text-[#994828]">
                  {firebaseCount}
                </div>
              </div>
              <Mail className="h-5 w-5 text-[#994828]" />
            </div>

            <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
              <div>
                <div className="font-mono-label text-[10px] text-[#5C6B67]">
                  ESTATE ADMINS
                </div>
                <div className="mt-2 font-serif-display text-3xl font-semibold">
                  {adminCount}
                </div>
              </div>
              <Shield className="h-5 w-5 text-[#13342F]" />
            </div>
          </div>
        </Reveal>

        <Reveal delay={100}>
          <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D4] pb-4">
              <div className="flex flex-wrap gap-2">
                {(["ALL", "CUSTOMER", "ADMIN"] as const).map((r) => (
                  <button
                    key={r}
                    onClick={() => setFilter(r)}
                    className={`rounded-full px-3.5 py-1 font-mono-label text-[10px] tracking-[0.08em] ${
                      filter === r
                        ? "bg-[#13342F] text-white"
                        : "border border-[#D8D2C5] text-[#4C5C58]"
                    }`}
                  >
                    {r === "ALL" ? "ALL USERS" : `${r}S`}
                  </button>
                ))}
              </div>
              <span className="font-mono-label text-[10px] text-[#5C6B67]">
                {filtered.length} ACCOUNTS
              </span>
            </div>

            {loading ? (
              <div className="py-10 text-center text-xs text-[#5C6B67]">
                Loading registered users...
              </div>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-[#E6E0D4] font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                      <th className="py-3 pr-4">MEMBER</th>
                      <th className="py-3 pr-4">EMAIL / PHONE</th>
                      <th className="py-3 pr-4">AUTH PROVIDER</th>
                      <th className="py-3 pr-4">ORDERS</th>
                      <th className="py-3 pr-4">JOINED</th>
                      <th className="py-3 pr-4">ROLE</th>
                      <th className="py-3 text-right">ACTION</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E6E0D4]">
                    {filtered.map((u) => {
                      const initials = u.name
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)
                        .toUpperCase();
                      const displayEmail = u.email;
                      const joined = new Date(u.created_at).toLocaleDateString(
                        "en-US",
                        { month: "short", day: "2-digit", year: "numeric" }
                      );

                      return (
                        <tr key={u.id} className="hover:bg-[#FAF6EE]/60">
                          <td className="py-4 pr-4">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#D8EAE9] font-serif-display text-xs font-semibold text-[#13342F]">
                                {initials || "KT"}
                              </div>
                              <div>
                                <div className="font-medium text-[#13342F]">
                                  {u.name}
                                </div>
                                {u.verified && (
                                  <div className="font-mono-label text-[9px] text-[#5C6B67]">
                                    VERIFIED
                                  </div>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-4 pr-4">
                            <div className="text-[#13342F]">{displayEmail}</div>
                            <div className="font-mono-label text-[10px] text-[#5C6B67]">
                              {u.phone || "No phone"}
                            </div>
                          </td>
                          <td className="py-4 pr-4">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-mono-label text-[9px] font-semibold ${
                                u.google_id
                                  ? "bg-[#DDA23F]/25 text-[#994828]"
                                  : "bg-[#EFECE3] text-[#4C5C58]"
                              }`}
                            >
                              {u.google_id ? "FIREBASE AUTH" : "EMAIL / PASS"}
                            </span>
                          </td>
                          <td className="font-mono-label py-4 pr-4">
                            {u.order_count} ({formatINR(u.total_spent)})
                          </td>
                          <td className="font-mono-label py-4 pr-4 text-[#5C6B67]">
                            {joined}
                          </td>
                          <td className="py-4 pr-4">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-mono-label text-[9px] font-semibold ${
                                u.role === "admin"
                                  ? "bg-[#13342F] text-white"
                                  : "bg-[#D8EAE9] text-[#13342F]"
                              }`}
                            >
                              {u.role.toUpperCase()}
                            </span>
                          </td>
                          <td className="py-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                onClick={() => handleAdminResetPassword(u)}
                                title="Send password reset email"
                                className="inline-flex items-center gap-1 rounded border border-[#D8D2C5] px-2.5 py-1 font-mono-label text-[10px] font-semibold text-[#13342F] hover:border-[#13342F]"
                              >
                                <KeyRound className="h-3 w-3" />
                                <span>RESET PW</span>
                              </button>
                              <button
                                onClick={() => toggleRole(u)}
                                className="rounded border border-[#D8D2C5] px-2.5 py-1 font-mono-label text-[10px] font-semibold text-[#13342F] hover:border-[#13342F]"
                              >
                                {u.role === "admin" ? "MAKE CUSTOMER" : "MAKE ADMIN"}
                              </button>
                              <button
                                onClick={() => handleDeleteUser(u)}
                                title="Delete user"
                                className="inline-flex items-center gap-1 rounded border border-[#994828]/35 px-2 py-1 font-mono-label text-[10px] font-semibold text-[#994828] hover:bg-[#994828] hover:text-white"
                              >
                                <Trash2 className="h-3 w-3" />
                                <span>DELETE</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </Reveal>
      </div>

      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="animate-fade-up w-full max-w-md rounded-lg border border-[#D8D2C5] bg-white p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
              <div>
                <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                  NEW ACCOUNT
                </div>
                <h2 className="font-serif-display text-xl font-semibold">
                  Add User
                </h2>
              </div>
              <button
                onClick={() => setShowAdd(false)}
                className="rounded p-1 text-[#5C6B67] hover:bg-[#FAF6EE]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleAddUser} className="mt-4 space-y-3.5">
              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                  FULL NAME
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  required
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                  PASSWORD
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    PHONE
                  </label>
                  <input
                    type="text"
                    value={newPhone}
                    onChange={(e) => setNewPhone(e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    ROLE
                  </label>
                  <select
                    value={newRole}
                    onChange={(e) =>
                      setNewRole(e.target.value === "admin" ? "admin" : "customer")
                    }
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  >
                    <option value="customer">Customer</option>
                    <option value="admin">Estate Admin</option>
                  </select>
                </div>
              </div>
              <AddressFields
                value={newAddressParts}
                onChange={setNewAddressParts}
                compact
              />

              {actionError && (
                <p className="text-xs text-[#994828]">{actionError}</p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAdd(false)}
                  className="rounded border border-[#D8D2C5] px-4 py-2 font-mono-label text-[10px] text-[#4C5C58]"
                >
                  CANCEL
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F] disabled:opacity-60"
                >
                  {savingUser ? "CREATING..." : "CREATE USER"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminGuard>
  );
}
