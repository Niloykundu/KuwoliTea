"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Leaf, Package, Search, Trash2 } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";

interface Product {
  id: number;
  name: string;
  subtitle: string;
  sku: string;
  weight: string;
  category: string;
  lot_code: string;
  stock: number;
  low_stock_threshold: number;
  image_url: string;
}

export default function AdminStockPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filter, setFilter] = useState<"ALL" | "IN_STOCK" | "LOW_STOCK">("ALL");
  const [search, setSearch] = useState("");
  const [restockingId, setRestockingId] = useState<number | null>(null);
  const [customStock, setCustomStock] = useState<Record<number, string>>({});
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const loadProducts = async () => {
    const res = await fetch("/api/products?includeDrafts=true");
    const data = await res.json();
    if (data?.products) {
      setProducts(data.products);
      const nextMap: Record<number, string> = {};
      for (const p of data.products as Product[]) {
        nextMap[p.id] = String(p.stock);
      }
      setCustomStock(nextMap);
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const handleSetStock = async (id: number, exactStock: number) => {
    setRestockingId(id);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stock: Math.max(0, Math.round(exactStock)) }),
      });
      if (res.ok) await loadProducts();
    } finally {
      setRestockingId(null);
    }
  };

  const handleRestock = async (id: number, delta = 25) => {
    setRestockingId(id);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ stockDelta: delta }),
      });
      if (res.ok) await loadProducts();
    } finally {
      setRestockingId(null);
    }
  };

  const handleDeleteProduct = async (p: Product) => {
    if (!confirm(`Delete "${p.name}" (${p.sku}) from catalog and stock?`)) return;
    setDeletingId(p.id);
    try {
      const res = await fetch(`/api/products/${p.id}`, { method: "DELETE" });
      if (res.ok) await loadProducts();
    } finally {
      setDeletingId(null);
    }
  };

  const totalSealed = products.reduce((s, p) => s + p.stock, 0);
  const lowStockCount = products.filter(
    (p) => p.stock <= p.low_stock_threshold
  ).length;
  const healthyCount = products.length - lowStockCount;
  const activeLots = new Set(products.map((p) => p.lot_code)).size;

  const filtered = products.filter((p) => {
    const isLow = p.stock <= p.low_stock_threshold;
    const matchesFilter =
      filter === "ALL" ||
      (filter === "LOW_STOCK" && isLow) ||
      (filter === "IN_STOCK" && !isLow);
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q) ||
      p.lot_code.toLowerCase().includes(q);
    return matchesFilter && matchesSearch;
  });

  return (
    <AdminGuard>
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              DIBRUGARH PACKING HOUSE
            </div>
            <h1 className="mt-0.5 font-serif-display text-2xl font-semibold">
              Packet Stock &amp; Lots
            </h1>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C6B67]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search SKU, blend, lot..."
              className="w-60 rounded border border-[#D8D2C5] bg-[#FAF6EE] py-2 pl-8 pr-3 text-xs focus:border-[#13342F] focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <Reveal>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">
                TOTAL SEALED
              </div>
              <div className="mt-2 font-serif-display text-3xl font-semibold">
                {totalSealed}
              </div>
            </div>
            <Package className="h-5 w-5 text-[#13342F]" />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">
                HEALTHY SKUS
              </div>
              <div className="mt-2 font-serif-display text-3xl font-semibold">
                {healthyCount}
              </div>
            </div>
            <CheckCircle2 className="h-5 w-5 text-[#13342F]" />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">
                LOW STOCK
              </div>
              <div className="mt-2 font-serif-display text-3xl font-semibold text-[#994828]">
                {lowStockCount}
              </div>
            </div>
            <AlertTriangle className="h-5 w-5 text-[#994828]" />
          </div>

          <div className="flex items-center justify-between rounded-lg border border-[#D8D2C5] bg-white p-5">
            <div>
              <div className="font-mono-label text-[10px] text-[#5C6B67]">
                ACTIVE LOTS
              </div>
              <div className="mt-2 font-serif-display text-3xl font-semibold">
                {activeLots}
              </div>
            </div>
            <Leaf className="h-5 w-5 text-[#13342F]" />
          </div>
        </div>
        </Reveal>

        <Reveal delay={100}>
        <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D4] pb-4">
            <div className="flex flex-wrap gap-2">
              {(
                [
                  { id: "ALL", label: "ALL SKUS" },
                  { id: "IN_STOCK", label: "IN STOCK" },
                  { id: "LOW_STOCK", label: "LOW STOCK" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  className={`rounded-full px-3.5 py-1 font-mono-label text-[10px] tracking-[0.08em] ${
                    filter === tab.id
                      ? "bg-[#13342F] text-white"
                      : "border border-[#D8D2C5] text-[#4C5C58]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <span className="font-mono-label text-[10px] text-[#5C6B67]">
              {filtered.length} SKUS
            </span>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E6E0D4] font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                  <th className="py-3 pr-4">PACKET BLEND</th>
                  <th className="py-3 pr-4">SKU</th>
                  <th className="py-3 pr-4">LOT</th>
                  <th className="py-3 pr-4">AVAILABLE</th>
                  <th className="py-3 pr-4">STATUS</th>
                  <th className="py-3 text-right">ACTION</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E6E0D4]">
                {filtered.map((p) => {
                  const isLow = p.stock <= p.low_stock_threshold;
                  return (
                    <tr key={p.id} className="hover:bg-[#FAF6EE]/60">
                      <td className="py-4 pr-4">
                        <div className="flex items-center gap-3">
                          <img
                            src={p.image_url}
                            alt={p.name}
                            className="h-11 w-11 rounded bg-[#F3EFE6] object-cover"
                          />
                          <div>
                            <div className="font-serif-display text-sm font-semibold">
                              {p.name}
                            </div>
                            <div className="font-mono-label text-[10px] text-[#5C6B67]">
                              {p.weight} · {p.subtitle || p.category}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="font-mono-label py-4 pr-4 text-[#4C5C58]">
                        {p.sku}
                      </td>
                      <td className="font-mono-label py-4 pr-4 text-[#4C5C58]">
                        {p.lot_code}
                      </td>
                      <td
                        className={`font-mono-label py-4 pr-4 ${
                          isLow ? "font-semibold text-[#994828]" : ""
                        }`}
                      >
                        {p.stock} packs
                      </td>
                      <td className="py-4 pr-4">
                        <span
                          className={`rounded-full px-2.5 py-0.5 font-mono-label text-[9px] font-semibold ${
                            isLow
                              ? "bg-[#994828]/15 text-[#994828]"
                              : "bg-[#D8EAE9] text-[#13342F]"
                          }`}
                        >
                          {isLow ? "LOW STOCK" : "IN STOCK"}
                        </span>
                      </td>
                      <td className="py-4 text-right">
                        <div className="inline-flex flex-wrap items-center justify-end gap-2">
                          <input
                            type="number"
                            min="0"
                            step="1"
                            value={customStock[p.id] ?? String(p.stock)}
                            onChange={(e) =>
                              setCustomStock((prev) => ({
                                ...prev,
                                [p.id]: e.target.value,
                              }))
                            }
                            className="w-20 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-2.5 py-1.5 text-center font-mono-label text-xs focus:border-[#13342F] focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={restockingId === p.id}
                            onClick={() =>
                              handleSetStock(p.id, Number(customStock[p.id] ?? p.stock) || 0)
                            }
                            className="rounded bg-[#13342F] px-3 py-1.5 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#FAF6EE] hover:bg-[#1B463F] disabled:opacity-50"
                          >
                            {restockingId === p.id ? "SAVING..." : "UPDATE"}
                          </button>
                          <button
                            type="button"
                            disabled={restockingId === p.id}
                            onClick={() => handleRestock(p.id, 25)}
                            className="rounded border border-[#13342F] bg-white px-2.5 py-1.5 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#13342F] hover:bg-[#13342F] hover:text-white disabled:opacity-50"
                          >
                            +25
                          </button>
                          <button
                            type="button"
                            disabled={deletingId === p.id}
                            onClick={() => handleDeleteProduct(p)}
                            title="Delete SKU"
                            className="inline-flex items-center gap-1 rounded border border-[#994828]/40 bg-white px-2.5 py-1.5 font-mono-label text-[10px] font-semibold text-[#994828] hover:bg-[#994828] hover:text-white disabled:opacity-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>{deletingId === p.id ? "..." : "DELETE"}</span>
                          </button>
                        </div>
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
