"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Clock,
  CreditCard,
  Package,
  Plus,
  Search,
  Truck,
} from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";
import { formatINR } from "@/lib/currency";

interface OverviewData {
  kpis: {
    monthlyRevenue: number;
    packetsShipped: number;
    pendingDispatch: number;
    avgSealTime: string;
  };
  weeklyDispatches: Array<{ day: string; packs: number }>;
  products: Array<{
    id: number;
    name: string;
    weight: string;
    stock: number;
    low_stock_threshold: number;
  }>;
  recentOrders: Array<{
    id: number;
    order_number: string;
    customer_name: string;
    total: number;
    status: string;
    items: Array<{ product_name: string; weight: string; quantity: number }>;
  }>;
}

export default function AdminOverviewPage() {
  const [data, setData] = useState<OverviewData | null>(null);
  const [orderFilter, setOrderFilter] = useState("ALL");
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => {
        if (d?.kpis) setData(d);
      })
      .catch(() => {});
  }, []);

  const maxPacks = data
    ? Math.max(...data.weeklyDispatches.map((d) => d.packs), 1)
    : 63;

  const filteredOrders = (data?.recentOrders || []).filter((o) => {
    const matchesStatus = orderFilter === "ALL" || o.status === orderFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.items.some((i) => i.product_name.toLowerCase().includes(q));
    return matchesStatus && matchesSearch;
  });

  return (
    <AdminGuard>
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              DIBRUGARH DISPATCH HUB
            </div>
            <h1 className="mt-0.5 font-serif-display text-2xl font-semibold">
              Tea Operations Overview
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C6B67]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search order # or blend..."
                className="w-56 rounded border border-[#D8D2C5] bg-[#FAF6EE] py-2 pl-8 pr-3 text-xs focus:border-[#13342F] focus:outline-none"
              />
            </div>
            <Link
              href="/admin/catalog/new"
              className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>NEW HARVEST BATCH</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        {/* 4 KPI Cards */}
        <Reveal>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <div className="rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                MONTHLY REVENUE
              </span>
              <CreditCard className="h-4 w-4 text-[#994828]" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-serif-display text-3xl font-semibold">
                {data ? formatINR(Math.round(data.kpis.monthlyRevenue)) : "₹18,420"}
              </span>
              <span className="rounded-full bg-[#D8EAE9] px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[#13342F]">
                +14.2%
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                PACKETS SHIPPED
              </span>
              <Package className="h-4 w-4 text-[#13342F]" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-serif-display text-3xl font-semibold">
                {data ? data.kpis.packetsShipped.toLocaleString() : "1,148"}
              </span>
              <span className="rounded-full bg-[#D8EAE9] px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[#13342F]">
                +9.6%
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                PENDING DISPATCH
              </span>
              <Truck className="h-4 w-4 text-[#994828]" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-serif-display text-3xl font-semibold">
                {data ? data.kpis.pendingDispatch : 2}
              </span>
              <span className="rounded-full bg-[#DDA23F]/25 px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[#994828]">
                TODAY
              </span>
            </div>
          </div>

          <div className="rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div className="flex items-center justify-between">
              <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                AVG SEAL TIME
              </span>
              <Clock className="h-4 w-4 text-[#13342F]" />
            </div>
            <div className="mt-3 flex items-baseline justify-between">
              <span className="font-serif-display text-3xl font-semibold">
                {data?.kpis.avgSealTime || "41 hrs"}
              </span>
              <span className="rounded-full bg-[#D8EAE9] px-2 py-0.5 font-mono-label text-[10px] font-semibold text-[#13342F]">
                ON TARGET
              </span>
            </div>
          </div>
        </div>
        </Reveal>

        {/* Middle 2-Column Charts */}
        <div className="grid gap-6 lg:grid-cols-12">
          <Reveal direction="left" className="rounded-lg border border-[#D8D2C5] bg-white p-6 lg:col-span-7">
            <div className="flex items-end justify-between border-b border-[#E6E0D4] pb-4">
              <div>
                <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                  7-DAY VOLUME
                </div>
                <h2 className="mt-0.5 font-serif-display text-xl font-semibold">
                  Weekly Packet Dispatches
                </h2>
              </div>
              <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                TOTAL: 312 PACKS
              </span>
            </div>

            <div className="mt-8 flex h-48 items-end justify-between gap-3">
              {(data?.weeklyDispatches || []).map((d, idx) => {
                const heightPct = Math.round((d.packs / maxPacks) * 100);
                const barColor =
                  idx === 4
                    ? "bg-[#994828]"
                    : idx === 2 || idx === 5
                    ? "bg-[#13342F]"
                    : "bg-[#D8EAE9]";
                return (
                  <div
                    key={d.day}
                    className="flex flex-1 flex-col items-center gap-2"
                  >
                    <span className="font-mono-label text-[10px] text-[#5C6B67]">
                      {d.packs}
                    </span>
                    <div className="flex h-32 w-full items-end">
                      <div
                        className={`w-full rounded-t ${barColor} transition-all`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="font-mono-label text-[10px] text-[#5C6B67]">
                      {d.day}
                    </span>
                  </div>
                );
              })}
            </div>
          </Reveal>

          <Reveal direction="right" delay={120} className="rounded-lg border border-[#D8D2C5] bg-white p-6 lg:col-span-5">
            <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-4">
              <div>
                <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                  ESTATE STOCK
                </div>
                <h2 className="mt-0.5 font-serif-display text-xl font-semibold">
                  Packet Inventory
                </h2>
              </div>
              <span className="rounded-full bg-[#DDA23F]/25 px-2.5 py-0.5 font-mono-label text-[10px] font-semibold text-[#994828]">
                {data?.products.length || 6} SKUS
              </span>
            </div>

            <div className="mt-5 space-y-4">
              {(data?.products || []).slice(0, 4).map((p) => {
                const isLow = p.stock <= p.low_stock_threshold;
                const pct = Math.min(100, Math.round((p.stock / 500) * 100));
                return (
                  <div key={p.id}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium">
                        {p.name} ({p.weight})
                      </span>
                      <span
                        className={`font-mono-label text-[10px] ${
                          isLow ? "font-semibold text-[#994828]" : "text-[#5C6B67]"
                        }`}
                      >
                        {p.stock} packs{isLow ? " · Low" : ""}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                      <div
                        className={`h-full rounded-full ${
                          isLow
                            ? "bg-[#994828]"
                            : p.stock < 160
                            ? "bg-[#DDA23F]"
                            : "bg-[#13342F]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </Reveal>
        </div>

        {/* Recent Packet Orders */}
        <Reveal delay={100}>
        <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E0D4] pb-4">
            <div>
              <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                FULFILLMENT
              </div>
              <h2 className="mt-0.5 font-serif-display text-xl font-semibold">
                Recent Packet Orders
              </h2>
            </div>

            <div className="flex flex-wrap gap-2">
              {["ALL", "DISPATCHED", "PACKED", "PENDING", "CANCELLED"].map((st) => (
                <button
                  key={st}
                  onClick={() => setOrderFilter(st)}
                  className={`rounded-full px-3.5 py-1 font-mono-label text-[10px] tracking-[0.08em] ${
                    orderFilter === st
                      ? "bg-[#13342F] text-white"
                      : "border border-[#D8D2C5] text-[#4C5C58] hover:border-[#13342F]"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6E0D4] font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                  <th className="py-3 pr-4">ORDER ID</th>
                  <th className="py-3 pr-4">CUSTOMER</th>
                  <th className="py-3 pr-4">TEA PACKET</th>
                  <th className="py-3 pr-4">QTY</th>
                  <th className="py-3 pr-4">TOTAL</th>
                  <th className="py-3">STATUS</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E0D4]">
                {filteredOrders.slice(0, 6).map((o) => {
                  const totalQty = o.items.reduce((s, i) => s + i.quantity, 0);
                  const label = o.items
                    .map((i) => `${i.product_name} (${i.weight})`)
                    .join(", ");
                  return (
                    <tr key={o.id} className="hover:bg-[#FAF6EE]/60">
                      <td className="font-mono-label py-3.5 pr-4 font-semibold">
                        {o.order_number}
                      </td>
                      <td className="py-3.5 pr-4 font-medium">{o.customer_name}</td>
                      <td className="py-3.5 pr-4 text-[#4C5C58]">{label}</td>
                      <td className="font-mono-label py-3.5 pr-4">{totalQty}</td>
                      <td className="font-mono-label py-3.5 pr-4 font-semibold">
                        {formatINR(o.total)}
                      </td>
                      <td className="py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono-label text-[9px] font-semibold ${
                            o.status === "CANCELLED"
                              ? "bg-red-100 text-red-700"
                              : o.status === "DISPATCHED" || o.status === "DELIVERED"
                              ? "bg-[#D8EAE9] text-[#13342F]"
                              : o.status === "PACKED"
                              ? "bg-[#DDA23F]/25 text-[#994828]"
                              : "bg-[#994828]/15 text-[#994828]"
                          }`}
                        >
                          {o.status}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </Reveal>
      </div>
    </AdminGuard>
  );
}
