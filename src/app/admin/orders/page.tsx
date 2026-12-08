"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Download, FileText, Hourglass, Package, Save, Search, Truck, XCircle } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";
import { formatINR } from "@/lib/currency";

interface OrderItem {
  product_name: string;
  weight: string;
  lot_code: string;
  quantity: number;
}

interface Order {
  id: number;
  order_number: string;
  customer_name: string;
  customer_email: string;
  delivery_address: string;
  total: number;
  status: "PENDING" | "PACKED" | "DISPATCHED" | "DELIVERED" | "CANCELLED";
  created_at: string;
  items: OrderItem[];
}

const NEXT_STATUS: Record<Order["status"], Order["status"]> = {
  PENDING: "PACKED",
  PACKED: "DISPATCHED",
  DISPATCHED: "DELIVERED",
  DELIVERED: "DELIVERED",
  CANCELLED: "CANCELLED",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [updating, setUpdating] = useState(false);
  const [deliveryCharge, setDeliveryCharge] = useState("49");
  const [freeThreshold, setFreeThreshold] = useState("999");
  const [gstPercent, setGstPercent] = useState("0");
  const [otherChargeLabel, setOtherChargeLabel] = useState("Packaging & Handling");
  const [otherChargeAmount, setOtherChargeAmount] = useState("0");
  const [savingShipping, setSavingShipping] = useState(false);
  const [shippingSaved, setShippingSaved] = useState(false);
  const [exportPeriod, setExportPeriod] = useState<"weekly" | "monthly" | "yearly" | "all" | "custom">("monthly");
  const [exportFrom, setExportFrom] = useState("");
  const [exportTo, setExportTo] = useState("");

  const loadOrders = async () => {
    const res = await fetch("/api/orders");
    const data = await res.json();
    if (data?.orders) {
      setOrders(data.orders);
      if (!selectedId && data.orders.length > 0) {
        setSelectedId(data.orders[0].id);
      }
    }
  };

  useEffect(() => {
    loadOrders();
    fetch("/api/content")
      .then((r) => r.json())
      .then((d) => {
        const s = d?.content?.shipping_settings;
        if (s) {
          setDeliveryCharge(String(s.delivery_charge ?? 49));
          setFreeThreshold(String(s.free_delivery_threshold ?? 999));
          setGstPercent(String(s.gst_percent ?? 0));
          setOtherChargeLabel(String(s.other_charge_label ?? "Packaging & Handling"));
          setOtherChargeAmount(String(s.other_charge_amount ?? 0));
        }
      })
      .catch(() => {});
  }, []);

  const handleSaveShipping = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingShipping(true);
    setShippingSaved(false);
    try {
      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: "shipping_settings",
          value: {
            delivery_charge: Math.max(0, Number(deliveryCharge) || 0),
            free_delivery_threshold: Math.max(0, Number(freeThreshold) || 0),
            gst_percent: Math.min(50, Math.max(0, Number(gstPercent) || 0)),
            other_charge_label: otherChargeLabel.trim() || "Packaging & Handling",
            other_charge_amount: Math.max(0, Number(otherChargeAmount) || 0),
          },
        }),
      });
      if (res.ok) {
        setShippingSaved(true);
        setTimeout(() => setShippingSaved(false), 2500);
      }
    } finally {
      setSavingShipping(false);
    }
  };

  const filtered = orders.filter((o) => {
    const matchesFilter = filter === "ALL" || o.status === filter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      o.order_number.toLowerCase().includes(q) ||
      o.customer_name.toLowerCase().includes(q) ||
      o.items.some((i) => i.product_name.toLowerCase().includes(q));
    return matchesFilter && matchesSearch;
  });

  const selected = orders.find((o) => o.id === selectedId) || filtered[0] || null;

  const handleUpdateStatus = async (order: Order) => {
    const next = NEXT_STATUS[order.status];
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      if (res.ok) {
        await loadOrders();
      }
    } finally {
      setUpdating(false);
    }
  };

  const handleCancelOrder = async (order: Order) => {
    if (order.status === "CANCELLED") return;
    if (!confirm(`Cancel order ${order.order_number} for ${order.customer_name}? Stock will be restored automatically.`)) {
      return;
    }
    setUpdating(true);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "CANCELLED" }),
      });
      if (res.ok) {
        await loadOrders();
      }
    } finally {
      setUpdating(false);
    }
  };

  const getExportUrl = () => {
    const params = new URLSearchParams({ period: exportPeriod });
    if (filter !== "ALL") params.set("status", filter);
    if (exportPeriod === "custom") {
      if (exportFrom) params.set("from", exportFrom);
      if (exportTo) params.set("to", exportTo);
    }
    return `/api/admin/orders/export?${params.toString()}`;
  };

  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const packedCount = orders.filter((o) => o.status === "PACKED").length;
  const dispatchedCount = orders.filter(
    (o) => o.status === "DISPATCHED" || o.status === "DELIVERED"
  ).length;

  return (
    <AdminGuard>
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              ORDER FULFILLMENT
            </div>
            <h1 className="mt-0.5 font-serif-display text-2xl font-semibold">
              Packet Tea Orders
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C6B67]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search #KW, customer, blend..."
                className="w-60 rounded border border-[#D8D2C5] bg-[#FAF6EE] py-2 pl-8 pr-3 text-xs focus:border-[#13342F] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-2.5 py-1.5">
              <select
                value={exportPeriod}
                onChange={(e) =>
                  setExportPeriod(
                    e.target.value as "weekly" | "monthly" | "yearly" | "all" | "custom"
                  )
                }
                className="bg-transparent font-mono-label text-[10px] font-semibold text-[#13342F] focus:outline-none"
              >
                <option value="weekly">WEEKLY (7 DAYS)</option>
                <option value="monthly">MONTHLY (30 DAYS)</option>
                <option value="yearly">YEARLY (365 DAYS)</option>
                <option value="all">ALL TIME</option>
                <option value="custom">CUSTOM DATES</option>
              </select>
              {exportPeriod === "custom" && (
                <>
                  <input
                    type="date"
                    value={exportFrom}
                    onChange={(e) => setExportFrom(e.target.value)}
                    className="rounded border border-[#D8D2C5] bg-white px-2 py-1 text-[11px]"
                  />
                  <span className="text-[10px] text-[#5C6B67]">to</span>
                  <input
                    type="date"
                    value={exportTo}
                    onChange={(e) => setExportTo(e.target.value)}
                    className="rounded border border-[#D8D2C5] bg-white px-2 py-1 text-[11px]"
                  />
                </>
              )}
              <a
                href={getExportUrl()}
                download
                className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-3 py-1.5 font-mono-label text-[10px] font-semibold tracking-[0.06em] text-[#FAF6EE] hover:bg-[#1B463F]"
              >
                <Download className="h-3.5 w-3.5" />
                <span>EXPORT EXCEL</span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        {/* Delivery Charge, GST & Other Charges Settings */}
        <form
          onSubmit={handleSaveShipping}
          className="space-y-4 rounded-lg border border-[#D8D2C5] bg-white p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D4] pb-3">
            <div className="flex items-center gap-2.5">
              <Truck className="h-4 w-4 text-[#994828]" />
              <div>
                <h2 className="font-serif-display text-base font-semibold">
                  Delivery, GST &amp; Other Charges
                </h2>
                <p className="text-[11px] text-[#5C6B67]">
                  Changes apply immediately on the checkout page and all new orders.
                </p>
              </div>
            </div>
            <button
              type="submit"
              disabled={savingShipping}
              className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#FAF6EE] hover:bg-[#1B463F] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>
                {savingShipping
                  ? "SAVING..."
                  : shippingSaved
                  ? "SAVED ✓"
                  : "SAVE CHARGES & TAX"}
              </span>
            </button>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
            <div>
              <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                DELIVERY CHARGE (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={deliveryCharge}
                onChange={(e) => setDeliveryCharge(e.target.value)}
                className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                FREE DELIVERY OVER (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={freeThreshold}
                onChange={(e) => setFreeThreshold(e.target.value)}
                className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                GST (%)
              </label>
              <input
                type="number"
                min="0"
                max="50"
                step="0.5"
                value={gstPercent}
                onChange={(e) => setGstPercent(e.target.value)}
                className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                OTHER CHARGE LABEL
              </label>
              <input
                type="text"
                placeholder="Packaging & Handling"
                value={otherChargeLabel}
                onChange={(e) => setOtherChargeLabel(e.target.value)}
                className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-1.5 text-xs"
              />
            </div>
            <div>
              <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                OTHER CHARGE (₹)
              </label>
              <input
                type="number"
                min="0"
                step="1"
                value={otherChargeAmount}
                onChange={(e) => setOtherChargeAmount(e.target.value)}
                className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-1.5 text-xs"
              />
            </div>
          </div>
        </form>

        <Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">ALL ORDERS</div>
              <div className="mt-2 font-serif-display text-3xl font-semibold">{orders.length}</div>
            </div>
            <FileText className="h-5 w-5 text-[#13342F]" />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">PENDING</div>
              <div className="mt-2 font-serif-display text-3xl font-semibold text-[#994828]">
                {pendingCount}
              </div>
            </div>
            <Hourglass className="h-5 w-5 text-[#994828]" />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">PACKED</div>
              <div className="mt-2 font-serif-display text-3xl font-semibold">{packedCount}</div>
            </div>
            <Package className="h-5 w-5 text-[#13342F]" />
          </div>
          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">DISPATCHED</div>
              <div className="mt-2 font-serif-display text-3xl font-semibold">{dispatchedCount}</div>
            </div>
            <Truck className="h-5 w-5 text-[#13342F]" />
          </div>
        </div>
        </Reveal>

        <div className="grid gap-6 lg:grid-cols-12">
          {/* Orders Table */}
          <Reveal direction="left" className="rounded-lg border border-[#D8D2C5] bg-white p-5 lg:col-span-8">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D4] pb-4">
              <div className="flex flex-wrap gap-2">
                {["ALL", "PENDING", "PACKED", "DISPATCHED", "DELIVERED", "CANCELLED"].map((st) => (
                  <button
                    key={st}
                    onClick={() => setFilter(st)}
                    className={`rounded-full px-3.5 py-1 font-mono-label text-[10px] tracking-[0.08em] ${
                      filter === st
                        ? "bg-[#13342F] text-white"
                        : "border border-[#D8D2C5] text-[#4C5C58]"
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>
              <span className="font-mono-label text-[10px] text-[#5C6B67]">
                {filtered.length} ORDERS
              </span>
            </div>

            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-[#E6E0D4] font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    <th className="py-3 pr-3">ORDER</th>
                    <th className="py-3 pr-3">CUSTOMER</th>
                    <th className="py-3 pr-3">ITEMS</th>
                    <th className="py-3 pr-3">TOTAL</th>
                    <th className="py-3">STATUS</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E6E0D4]">
                  {filtered.map((o) => {
                    const isSelected = selected?.id === o.id;
                    const itemsText = o.items
                      .map((i) => `${i.product_name} × ${i.quantity}`)
                      .join(", ");
                    return (
                      <tr
                        key={o.id}
                        onClick={() => setSelectedId(o.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? "bg-[#FAF6EE]" : "hover:bg-[#FAF6EE]/60"
                        }`}
                      >
                        <td className="font-mono-label py-3.5 pr-3 font-semibold">
                          {o.order_number}
                        </td>
                        <td className="py-3.5 pr-3 font-medium">{o.customer_name}</td>
                        <td className="py-3.5 pr-3 text-[#4C5C58]">{itemsText}</td>
                        <td className="font-mono-label py-3.5 pr-3 font-semibold">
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
          </Reveal>

          {/* Right Order Inspector */}
          <Reveal direction="right" delay={120} className="rounded-lg border border-[#D8D2C5] bg-white p-6 lg:col-span-4">
            {selected ? (
              <>
                <div className="flex items-start justify-between border-b border-[#E6E0D4] pb-4">
                  <div>
                    <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                      ORDER INSPECTOR
                    </div>
                    <h2 className="mt-1 font-serif-display text-2xl font-semibold">
                      {selected.order_number}
                    </h2>
                  </div>
                  <span
                    className={`rounded-full px-3 py-0.5 font-mono-label text-[10px] font-semibold ${
                      selected.status === "CANCELLED"
                        ? "bg-red-100 text-red-700"
                        : "bg-[#D8EAE9] text-[#13342F]"
                    }`}
                  >
                    {selected.status}
                  </span>
                </div>

                <div className="mt-5 space-y-4 border-b border-[#E6E0D4] pb-5 text-xs">
                  <div>
                    <div className="font-mono-label text-[10px] text-[#5C6B67]">CUSTOMER</div>
                    <div className="mt-1 text-sm font-medium">{selected.customer_name}</div>
                  </div>
                  <div>
                    <div className="font-mono-label text-[10px] text-[#5C6B67]">
                      DELIVERY ADDRESS
                    </div>
                    <div className="mt-1 whitespace-pre-line leading-relaxed text-[#4C5C58]">
                      {selected.delivery_address}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono-label text-[10px] text-[#5C6B67]">
                      PACKETS &amp; LOT
                    </div>
                    <div className="mt-1 space-y-1 text-[#13342F]">
                      {selected.items.map((i, idx) => (
                        <div key={idx}>
                          {i.product_name} ({i.weight}) × {i.quantity} · Lot {i.lot_code}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-4 flex items-baseline justify-between">
                  <span className="font-mono-label text-[10px] text-[#5C6B67]">
                    ORDER TOTAL
                  </span>
                  <span className="font-serif-display text-2xl font-semibold">
                    {formatINR(selected.total)}
                  </span>
                </div>

                {selected.status !== "CANCELLED" && (
                  <button
                    disabled={updating || selected.status === "DELIVERED"}
                    onClick={() => handleUpdateStatus(selected)}
                    className="mt-5 flex w-full items-center justify-center gap-2 rounded bg-[#13342F] py-3 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F] disabled:opacity-60"
                  >
                    {selected.status === "DELIVERED" ? (
                      <>
                        <CheckCircle2 className="h-4 w-4" />
                        <span>DELIVERED</span>
                      </>
                    ) : (
                      <>
                        <Truck className="h-4 w-4" />
                        <span>
                          {updating
                            ? "UPDATING..."
                            : `MARK AS ${NEXT_STATUS[selected.status]}`}
                        </span>
                      </>
                    )}
                  </button>
                )}

                {selected.status !== "CANCELLED" ? (
                  <button
                    disabled={updating}
                    onClick={() => handleCancelOrder(selected)}
                    className="mt-2.5 flex w-full items-center justify-center gap-2 rounded border border-red-300 bg-red-50 py-2.5 font-mono-label text-[11px] font-semibold tracking-[0.08em] text-red-700 hover:bg-red-100 disabled:opacity-60"
                  >
                    <XCircle className="h-4 w-4" />
                    <span>{updating ? "CANCELLING..." : "CANCEL ORDER & RESTOCK"}</span>
                  </button>
                ) : (
                  <div className="mt-5 flex w-full items-center justify-center gap-2 rounded border border-red-200 bg-red-50 py-3 font-mono-label text-xs font-semibold tracking-[0.08em] text-red-700">
                    <XCircle className="h-4 w-4" />
                    <span>ORDER CANCELLED (STOCK RESTORED)</span>
                  </div>
                )}
              </>
            ) : (
              <div className="text-xs text-[#5C6B67]">Select an order to inspect.</div>
            )}
          </Reveal>
        </div>
      </div>
    </AdminGuard>
  );
}
