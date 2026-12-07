"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Clock, Lock, Package, Thermometer } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useCart } from "@/components/CartContext";
import { Reveal } from "@/components/Reveal";
import { formatINR, applyDiscount } from "@/lib/currency";

interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  category: string;
  badge: string;
  weight: string;
  price: number;
  discount_percent?: number;
  stock: number;
  tasting_notes: string;
  image_url: string;
  quantity_options?: Array<{
    label: string;
    price: number;
    image_url?: string;
    images?: string[];
  }>;
}

function getCardImage(p: Product) {
  const firstOpt = Array.isArray(p.quantity_options) ? p.quantity_options[0] : undefined;
  return firstOpt?.images?.[0] || firstOpt?.image_url || p.image_url;
}

export function PacketTeasClient({
  initialProducts,
}: {
  initialProducts: Product[];
}) {
  const [activeCategory, setActiveCategory] = useState("ALL BLENDS");
  const [sort, setSort] = useState("featured");
  const [addedId, setAddedId] = useState<number | null>(null);
  const { addItem } = useCart();

  const categories = useMemo(() => {
    const unique = Array.from(
      new Set(initialProducts.map((p) => p.category.toUpperCase()).filter(Boolean))
    );
    return ["ALL BLENDS", ...unique];
  }, [initialProducts]);

  const products = useMemo(() => {
    let list = initialProducts;
    if (activeCategory !== "ALL BLENDS") {
      const catLower = activeCategory.toLowerCase();
      list = list.filter((p) => p.category.toLowerCase() === catLower);
    }
    if (sort === "price-asc") {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sort === "price-desc") {
      return [...list].sort((a, b) => b.price - a.price);
    }
    if (sort === "newest") {
      return [...list].sort((a, b) => b.id - a.id);
    }
    return list;
  }, [initialProducts, activeCategory, sort]);

  const handleAdd = (p: Product) => {
    addItem({
      product_id: p.id,
      name: p.name,
      sku: p.sku,
      weight: p.weight,
      category: p.category,
      price: applyDiscount(p.price, p.discount_percent),
      image_url: getCardImage(p),
    });
    setAddedId(p.id);
    setTimeout(() => setAddedId(null), 1300);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      <Header />

      {/* Dark Green Header Band */}
      <section className="bg-[#13342F] text-[#FAF6EE]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-6 sm:flex-row sm:items-end sm:gap-6 sm:px-6 sm:py-12">
          <div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#DDA23F] sm:text-[11px]">
              JAGRITEE PRODUCTION · CATALOG
            </div>
            <h1 className="mt-1 font-serif-display text-2xl font-semibold sm:mt-2 sm:text-5xl">
              Assam Packet Teas
            </h1>
            <p className="mt-1.5 hidden max-w-xl text-sm leading-relaxed text-[#FAF6EE]/80 sm:block sm:mt-3">
              Small-batch gable-top tea packets sealed at source in Upper Assam. Choose your harvest flush, pack weight, and roast profile.
            </p>
          </div>
          <div className="hidden items-center gap-3 rounded border border-[#2B534D] bg-[#163C36] px-4 py-3 sm:inline-flex">
            <Package className="h-4 w-4 text-[#DDA23F]" />
            <div>
              <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#FAF6EE]/65">
                2026 HARVEST
              </div>
              <div className="text-xs font-medium">
                {products.length} Packet Blends
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Filter & Sort Bar */}
      <section className="border-b border-[#D8D2C5] bg-[#FAF6EE]">
        <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-6 sm:py-5">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
            {categories.map((cat) => {
              const active = activeCategory === cat;
              return (
                <button
                  key={cat}
                  onClick={() => setActiveCategory(cat)}
                  className={`shrink-0 rounded-full px-3.5 py-1 font-mono-label text-[10px] tracking-[0.08em] transition-colors sm:px-4 sm:py-1.5 sm:text-[11px] ${
                    active
                      ? "bg-[#13342F] text-[#FAF6EE]"
                      : "border border-[#D8D2C5] bg-white text-[#13342F] hover:border-[#13342F]"
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2.5 sm:justify-end">
            <span className="font-mono-label text-[10px] tracking-[0.1em] text-[#5C6B67] sm:hidden">
              {products.length} ITEMS
            </span>
            <div className="flex items-center gap-2">
              <span className="hidden font-mono-label text-[11px] tracking-[0.1em] text-[#5C6B67] sm:inline">
                SORT
              </span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="rounded border border-[#D8D2C5] bg-white px-2.5 py-1 text-xs text-[#13342F] focus:border-[#13342F] focus:outline-none sm:px-3 sm:py-1.5"
              >
                <option value="featured">Featured</option>
                <option value="price-asc">Price: Low to High</option>
                <option value="price-desc">Price: High to Low</option>
                <option value="newest">Newest Harvest</option>
              </select>
            </div>
          </div>
        </div>
      </section>

      {/* Product Grid */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-3 py-6 sm:px-6 sm:py-12">
        {products.length === 0 ? (
          <div className="rounded-lg border border-[#D8D2C5] bg-white p-12 text-center">
            <p className="font-serif-display text-xl">No blends found in this category.</p>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-3">
            {products.map((p, idx) => (
              <Reveal key={p.id} delay={(idx % 3) * 100}>
                <div className="group flex h-full flex-col justify-between rounded-lg border border-[#D8D2C5] bg-white p-2.5 transition-all duration-300 hover:-translate-y-1 hover:shadow-lg sm:p-4">
                <Link href={`/packet-teas/${p.slug}`} className="block">
                  <div className="overflow-hidden rounded bg-[#F3EFE6]">
                    <img
                      src={getCardImage(p)}
                      alt={p.name}
                      className="h-36 w-full object-cover transition-transform duration-500 group-hover:scale-105 sm:h-56"
                    />
                  </div>
                  <div className="mt-4 hidden items-center justify-between gap-2 sm:flex">
                    <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                      {p.category.toUpperCase()}
                    </span>
                    {p.badge && (
                      <span className="rounded-full bg-[#D8EAE9] px-2.5 py-0.5 font-mono-label text-[9px] font-semibold tracking-[0.08em] text-[#13342F]">
                        {p.badge}
                      </span>
                    )}
                  </div>
                  <div className="mt-2 flex flex-col gap-0.5 sm:flex-row sm:items-baseline sm:justify-between sm:gap-2">
                    <h2 className="font-serif-display text-sm font-semibold leading-snug transition-colors group-hover:text-[#994828] sm:text-xl">
                      {p.name}
                    </h2>
                    <span className="font-mono-label text-xs font-semibold text-[#994828] sm:text-sm">
                      {formatINR(applyDiscount(p.price, p.discount_percent))}
                      {(p.discount_percent ?? 0) > 0 && (
                        <span className="ml-1 text-[10px] text-[#5C6B67] line-through">
                          {formatINR(p.price)}
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="mt-2 hidden text-xs leading-relaxed text-[#4C5C58] sm:block">
                    {p.tasting_notes}
                  </p>
                </Link>

                <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-[#E6E0D4] pt-2.5 sm:mt-5 sm:pt-4">
                  <span className="font-mono-label text-[9px] tracking-[0.08em] text-[#5C6B67] sm:text-[10px] sm:tracking-[0.12em]">
                    {p.weight}
                  </span>
                  <button
                    onClick={() => handleAdd(p)}
                    className="rounded bg-[#13342F] px-2.5 py-1.5 font-mono-label text-[9px] font-semibold tracking-[0.08em] text-[#FAF6EE] transition-all hover:bg-[#1B463F] active:scale-95 sm:px-4 sm:py-2 sm:text-[11px] sm:tracking-[0.1em]"
                  >
                    {addedId === p.id ? "ADDED ✓" : "ADD"}
                  </button>
                </div>
              </div>
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Brewing Guide Band */}
      <section className="bg-[#D8EAE9] text-[#13342F]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
            <div>
              <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#994828]">
                BREWING GUIDE
              </div>
              <h2 className="mt-1 font-serif-display text-2xl font-semibold sm:text-3xl">
                Getting the Most From Every Packet
              </h2>
            </div>
            <div className="font-mono-label text-[11px] tracking-[0.12em] text-[#13342F]/75">
              1 TSP (2.5G) PER 200ML CUP
            </div>
          </div>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            <Reveal delay={0}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <Thermometer className="h-4 w-4 text-[#994828]" />
                <h3 className="mt-3 font-serif-display text-lg font-medium">
                  Water Temperature
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  Use 95°C water for Kuwoli Classic and Gold Reserve; cool to 80°C for Misty Green Leaf.
                </p>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <Clock className="h-4 w-4 text-[#994828]" />
                <h3 className="mt-3 font-serif-display text-lg font-medium">
                  Steep Time
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  Steep 3 to 4 minutes covered for full malty body, or simmer 5 minutes with milk for chai.
                </p>
              </div>
            </Reveal>
            <Reveal delay={240}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <Lock className="h-4 w-4 text-[#994828]" />
                <h3 className="mt-3 font-serif-display text-lg font-medium">
                  Aroma-Lock Fold
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  Roll down the gable-top collar tightly after each scoop and store away from direct sunlight.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Footer variant="with-form" />
    </div>
  );
}
