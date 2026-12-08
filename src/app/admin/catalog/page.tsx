"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search, Tag, Trash2 } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";
import { formatINR, applyDiscount } from "@/lib/currency";

interface PromoCode {
  id: number;
  code: string;
  discount_percent: number;
  target_product_id?: number | null;
  target_category?: string;
  target_product_name?: string | null;
  first_order_only?: boolean;
  active: boolean;
}

interface Product {
  id: number;
  name: string;
  sku: string;
  weight: string;
  category: string;
  price: number;
  discount_percent?: number;
  is_seasonal?: boolean;
  lot_code: string;
  tasting_notes: string;
  image_url: string;
  status: "PUBLISHED" | "DRAFT";
}

export default function AdminCatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState("ALL BLENDS");
  const [search, setSearch] = useState("");
  const [adjustingId, setAdjustingId] = useState<number | null>(null);
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [newPromoCode, setNewPromoCode] = useState("");
  const [newPromoPct, setNewPromoPct] = useState("10");
  const [newPromoTarget, setNewPromoTarget] = useState("");
  const [newPromoFirstOrderOnly, setNewPromoFirstOrderOnly] = useState(false);
  const [savingPromo, setSavingPromo] = useState(false);

  const categories = [
    "ALL BLENDS",
    ...Array.from(
      new Set(products.map((p) => p.category.toUpperCase()).filter(Boolean))
    ),
  ];

  const loadProducts = async () => {
    const res = await fetch("/api/products?includeDrafts=true");
    const data = await res.json();
    if (data?.products) setProducts(data.products);
  };

  const loadPromos = async () => {
    const res = await fetch("/api/discounts");
    const data = await res.json();
    if (data?.promos) setPromos(data.promos);
  };

  useEffect(() => {
    loadProducts();
    loadPromos();
  }, []);

  const handleAddPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPromoCode.trim()) return;
    setSavingPromo(true);
    try {
      const target_product_id = newPromoTarget.startsWith("prod:")
        ? Number(newPromoTarget.slice(5))
        : null;
      const target_category = newPromoTarget.startsWith("cat:")
        ? newPromoTarget.slice(4)
        : "";
      const res = await fetch("/api/discounts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: newPromoCode,
          discount_percent: Number(newPromoPct) || 10,
          target_product_id,
          target_category,
          first_order_only: newPromoFirstOrderOnly,
        }),
      });
      if (res.ok) {
        setNewPromoCode("");
        setNewPromoTarget("");
        setNewPromoFirstOrderOnly(false);
        await loadPromos();
      }
    } finally {
      setSavingPromo(false);
    }
  };

  const handleTogglePromo = async (promo: PromoCode) => {
    await fetch("/api/discounts", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: promo.id, active: !promo.active }),
    });
    await loadPromos();
  };

  const handleDeletePromo = async (id: number) => {
    await fetch(`/api/discounts?id=${id}`, { method: "DELETE" });
    await loadPromos();
  };

  const handleAdjustPrice = async (id: number) => {
    setAdjustingId(id);
    try {
      const res = await fetch(`/api/products/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ priceDelta: 10 }),
      });
      if (res.ok) await loadProducts();
    } finally {
      setAdjustingId(null);
    }
  };

  const handleToggleSeasonal = async (p: Product) => {
    const res = await fetch(`/api/products/${p.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ is_seasonal: !p.is_seasonal }),
    });
    if (res.ok) await loadProducts();
  };

  const filtered = products.filter((p) => {
    const matchesCat =
      category === "ALL BLENDS" ||
      p.category.toUpperCase() === category.toUpperCase();
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.sku.toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  const publishedCount = products.filter((p) => p.status === "PUBLISHED").length;

  return (
    <AdminGuard>
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              STOREFRONT MERCHANDISING
            </div>
            <h1 className="mt-0.5 font-serif-display text-2xl font-semibold">
              Packet Tea Catalog
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#5C6B67]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search blend or SKU..."
                className="w-52 rounded border border-[#D8D2C5] bg-[#FAF6EE] py-2 pl-8 pr-3 text-xs focus:border-[#13342F] focus:outline-none"
              />
            </div>
            <Link
              href="/admin/catalog/new"
              className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-3.5 py-2 font-mono-label text-[11px] font-semibold tracking-[0.08em] text-[#FAF6EE] hover:bg-[#1B463F]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ADD BLEND</span>
            </Link>
            <Link
              href="/admin/catalog/new?type=combo"
              className="inline-flex items-center gap-1.5 rounded border border-[#994828] bg-[#994828] px-3.5 py-2 font-mono-label text-[11px] font-semibold tracking-[0.08em] text-[#FAF6EE] hover:bg-[#b25531]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ADD COMBO</span>
            </Link>
            <Link
              href="/admin/catalog/new?type=trial"
              className="inline-flex items-center gap-1.5 rounded border border-[#13342F] bg-white px-3.5 py-2 font-mono-label text-[11px] font-semibold tracking-[0.08em] text-[#13342F] hover:bg-[#13342F] hover:text-[#FAF6EE]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ADD TRIAL PACK</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        {/* Promo & Discount Codes Manager */}
        <div className="rounded-lg border border-[#D8D2C5] bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E6E0D4] pb-3">
            <div className="flex items-center gap-2">
              <Tag className="h-4 w-4 text-[#994828]" />
              <div>
                <h2 className="font-serif-display text-base font-semibold">
                  Checkout Discount &amp; Promo Codes
                </h2>
                <p className="text-[11px] text-[#5C6B67]">
                  Create coupon codes customers can apply at checkout (e.g. KUWOLI10, FESTIVE15).
                </p>
              </div>
            </div>
            <form onSubmit={handleAddPromo} className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder="CODE (e.g. SAVE15)"
                value={newPromoCode}
                onChange={(e) => setNewPromoCode(e.target.value.toUpperCase())}
                className="w-36 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-1.5 font-mono-label text-xs uppercase"
              />
              <input
                type="number"
                min="1"
                max="90"
                value={newPromoPct}
                onChange={(e) => setNewPromoPct(e.target.value)}
                className="w-20 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-2.5 py-1.5 text-xs"
              />
              <span className="font-mono-label text-[10px] text-[#5C6B67]">% OFF</span>
              <select
                value={newPromoTarget}
                onChange={(e) => setNewPromoTarget(e.target.value)}
                className="rounded border border-[#D8D2C5] bg-[#FAF6EE] px-2.5 py-1.5 text-xs text-[#13342F]"
              >
                <option value="">Applies to: All Products</option>
                {Array.from(
                  new Set([
                    "Trial Packs",
                    "Combo Packs",
                    ...products.map((p) => p.category).filter(Boolean),
                  ])
                ).map((cat) => (
                  <option key={cat} value={`cat:${cat}`}>
                    Category: {cat}
                  </option>
                ))}
                {products.map((p) => (
                  <option key={p.id} value={`prod:${p.id}`}>
                    Product: {p.name}
                  </option>
                ))}
              </select>
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-2.5 py-1.5 font-mono-label text-[10px] font-semibold text-[#13342F]">
                <input
                  type="checkbox"
                  checked={newPromoFirstOrderOnly}
                  onChange={(e) => setNewPromoFirstOrderOnly(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#13342F]"
                />
                <span>NEW USER 1ST ORDER ONLY</span>
              </label>
              <button
                type="submit"
                disabled={savingPromo}
                className="rounded bg-[#13342F] px-3.5 py-1.5 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#FAF6EE] hover:bg-[#1B463F] disabled:opacity-50"
              >
                {savingPromo ? "ADDING..." : "ADD CODE"}
              </button>
            </form>
          </div>

          {promos.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {promos.map((pr) => (
                <div
                  key={pr.id}
                  className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 font-mono-label text-[10px] ${
                    pr.active
                      ? "border-[#13342F]/30 bg-[#D8EAE9]/50 text-[#13342F]"
                      : "border-[#D8D2C5] bg-[#FAF6EE] text-[#5C6B67] opacity-70"
                  }`}
                >
                  <span className="font-semibold">{pr.code}</span>
                  <span>· {pr.discount_percent}% OFF</span>
                  {(pr.target_product_name || pr.target_category) && (
                    <span className="text-[#994828]">
                      ({pr.target_product_name || pr.target_category})
                    </span>
                  )}
                  {pr.first_order_only && (
                    <span className="rounded bg-[#994828]/15 px-1.5 py-0.5 text-[9px] font-semibold text-[#994828]">
                      1ST ORDER ONLY
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => handleTogglePromo(pr)}
                    className="underline hover:text-[#994828]"
                  >
                    {pr.active ? "PAUSE" : "ENABLE"}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeletePromo(pr.id)}
                    className="text-[#994828] hover:opacity-75"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setCategory(cat)}
                className={`rounded-full px-3.5 py-1.5 font-mono-label text-[10px] tracking-[0.08em] ${
                  category === cat
                    ? "bg-[#13342F] text-white"
                    : "border border-[#D8D2C5] bg-white text-[#4C5C58]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <span className="font-mono-label text-[10px] text-[#5C6B67]">
            {publishedCount} PUBLISHED SKUS
          </span>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((p, idx) => (
            <Reveal key={p.id} delay={(idx % 3) * 100}>
            <div
              className="group flex h-full flex-col justify-between rounded-lg border border-[#D8D2C5] bg-white p-4 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg"
            >
              <div>
                <div className="overflow-hidden rounded bg-[#F3EFE6]">
                  <img
                    src={p.image_url}
                    alt={p.name}
                    className="h-48 w-full object-cover"
                  />
                </div>
                <div className="mt-4 flex items-center justify-between">
                  <span className="font-mono-label text-[10px] text-[#5C6B67]">
                    {p.sku} · {p.weight}
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono-label text-[9px] font-semibold ${
                      p.status === "PUBLISHED"
                        ? "bg-[#D8EAE9] text-[#13342F]"
                        : "bg-[#EFECE3] text-[#5C6B67]"
                    }`}
                  >
                    {p.status}
                  </span>
                </div>
                <div className="mt-2 flex items-baseline justify-between">
                  <h2 className="font-serif-display text-lg font-semibold">
                    {p.name}
                  </h2>
                  <span className="font-mono-label text-sm font-semibold text-[#994828]">
                    {formatINR(applyDiscount(p.price, p.discount_percent))}
                    {(p.discount_percent ?? 0) > 0 && (
                      <span className="ml-1.5 text-[10px] text-[#5C6B67]">
                        ({p.discount_percent}% OFF)
                      </span>
                    )}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-[#4C5C58]">
                  {p.category} · {p.tasting_notes}
                </p>
                <label className="mt-3 flex cursor-pointer items-center gap-2 rounded border border-[#E6E0D4] bg-[#FAF6EE] px-2.5 py-1.5 text-[11px] font-medium text-[#13342F]">
                  <input
                    type="checkbox"
                    checked={Boolean(p.is_seasonal)}
                    onChange={() => handleToggleSeasonal(p)}
                    className="h-3.5 w-3.5 accent-[#13342F]"
                  />
                  <span>Show in &ldquo;Check New Blends&rdquo;</span>
                </label>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[#E6E0D4] pt-3">
                <span className="font-mono-label text-[10px] text-[#5C6B67]">
                  LOT {p.lot_code}
                </span>
                <div className="flex items-center gap-2">
                  <Link
                    href={`/admin/catalog/${p.id}/edit`}
                    className="rounded border border-[#13342F] bg-[#13342F] px-3 py-1 font-mono-label text-[10px] font-semibold text-[#FAF6EE] hover:bg-[#1B463F]"
                  >
                    EDIT
                  </Link>
                  <button
                    disabled={adjustingId === p.id}
                    onClick={() => handleAdjustPrice(p.id)}
                    className="rounded border border-[#D8D2C5] px-3 py-1 font-mono-label text-[10px] font-semibold text-[#13342F] hover:border-[#13342F]"
                  >
                    {adjustingId === p.id ? "SAVING..." : "ADJUST +₹10"}
                  </button>
                </div>
              </div>
            </div>
            </Reveal>
          ))}
        </div>
      </div>
    </AdminGuard>
  );
}
