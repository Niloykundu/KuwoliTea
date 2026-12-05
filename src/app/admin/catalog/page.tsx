"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";
import { formatINR } from "@/lib/currency";

interface Product {
  id: number;
  name: string;
  sku: string;
  weight: string;
  category: string;
  price: number;
  lot_code: string;
  tasting_notes: string;
  image_url: string;
  status: "PUBLISHED" | "DRAFT";
}

const CATEGORIES = [
  "ALL BLENDS",
  "SECOND FLUSH",
  "FIRST FLUSH",
  "GREEN & SPICED",
  "GIFT SETS",
];

export default function AdminCatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [category, setCategory] = useState("ALL BLENDS");
  const [search, setSearch] = useState("");
  const [adjustingId, setAdjustingId] = useState<number | null>(null);

  const loadProducts = async () => {
    const res = await fetch("/api/products?includeDrafts=true");
    const data = await res.json();
    if (data?.products) setProducts(data.products);
  };

  useEffect(() => {
    loadProducts();
  }, []);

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
              className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F]"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>ADD BLEND</span>
            </Link>
          </div>
        </div>
      </div>

      <div className="space-y-6 p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {CATEGORIES.map((cat) => (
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
                    {formatINR(p.price)}
                  </span>
                </div>
                <p className="mt-2 line-clamp-2 text-xs text-[#4C5C58]">
                  {p.category} · {p.tasting_notes}
                </p>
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
