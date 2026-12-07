"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Clock,
  Leaf,
  MapPin,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Thermometer,
  Truck,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useCart } from "@/components/CartContext";
import { formatINR, applyDiscount } from "@/lib/currency";
import type { CachedProduct } from "@/lib/data-cache";

export function ProductDetailClient({
  product,
  freeDeliveryThreshold = 999,
}: {
  product: CachedProduct;
  freeDeliveryThreshold?: number;
}) {
  const { addItem } = useCart();

  const quantityOptions = useMemo(() => {
    const opts = Array.isArray(product.quantity_options)
      ? product.quantity_options.filter(
          (o) => o && typeof o.label === "string" && o.label.trim() && Number.isFinite(Number(o.price))
        )
      : [];
    if (opts.length > 0) {
      return opts.map((o) => {
        const optImgs = Array.isArray(o.images) && o.images.length > 0
          ? Array.from(new Set(o.images.map((u) => String(u || "").trim()).filter(Boolean)))
          : o.image_url && String(o.image_url).trim()
          ? [String(o.image_url).trim()]
          : [];
        return {
          label: o.label.trim(),
          price: Number(o.price),
          pack_count: o.pack_count ? Number(o.pack_count) : undefined,
          badge: o.badge ? String(o.badge).trim() : "",
          image_url: optImgs[0] || "",
          images: optImgs,
        };
      });
    }
    return [{ label: product.weight, price: Number(product.price), pack_count: 1, badge: "", image_url: "", images: [] as string[] }];
  }, [product.quantity_options, product.weight, product.price]);

  const [selectedIdx, setSelectedIdx] = useState(0);
  const selectedOption = quantityOptions[selectedIdx] || quantityOptions[0];

  const getGalleryForOption = (opt: (typeof quantityOptions)[number] | undefined) => {
    if (opt && opt.images.length > 0) {
      return opt.images;
    }
    const baseImgs = Array.isArray(product.images)
      ? product.images.filter((u) => typeof u === "string" && u.trim())
      : [];
    const allBase = baseImgs.length > 0 ? baseImgs : [product.image_url].filter(Boolean);
    const assignedElsewhere = new Set(quantityOptions.flatMap((o) => o.images));
    const generalOnly = allBase.filter((u) => !assignedElsewhere.has(u));
    return generalOnly.length > 0 ? generalOnly : allBase;
  };

  const gallery = useMemo(
    () => getGalleryForOption(selectedOption),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedOption, product.images, product.image_url, quantityOptions]
  );

  const comboItems = useMemo(() => {
    return Array.isArray(product.combo_items)
      ? product.combo_items.filter((c) => c && typeof c.name === "string" && c.name.trim())
      : [];
  }, [product.combo_items]);

  const [activeImage, setActiveImage] = useState(
    () => getGalleryForOption(quantityOptions[0])[0] || product.image_url
  );
  const [packetCount, setPacketCount] = useState(1);
  const [added, setAdded] = useState(false);

  const displayedImage = gallery.includes(activeImage) ? activeImage : (gallery[0] || product.image_url);
  const discountPct = Math.min(90, Math.max(0, Number(product.discount_percent) || 0));
  const unitSalePrice = applyDiscount(selectedOption.price, discountPct);
  const totalPrice = unitSalePrice * packetCount;
  const fullDescription =
    (product.description && product.description.trim()) || product.tasting_notes;

  const handleSelectOption = (idx: number) => {
    setSelectedIdx(idx);
    const nextGallery = getGalleryForOption(quantityOptions[idx]);
    setActiveImage(nextGallery[0] || product.image_url);
  };

  const handleAddToCart = () => {
    addItem(
      {
        product_id: product.id,
        name: product.name,
        sku: product.sku,
        weight: selectedOption.label,
        selected_weight: selectedOption.label,
        category: product.category,
        price: unitSalePrice,
        image_url: selectedOption.image_url || gallery[0] || product.image_url,
      },
      packetCount
    );
    setAdded(true);
    setTimeout(() => setAdded(false), 1800);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      <Header />

      <div className="border-b border-[#D8D2C5] bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link
            href="/packet-teas"
            className="inline-flex items-center gap-2 font-mono-label text-[11px] tracking-[0.1em] text-[#13342F] hover:text-[#994828]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>BACK TO PACKET TEAS</span>
          </Link>
          <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
            SKU {product.sku} · LOT {product.lot_code}
          </span>
        </div>
      </div>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:py-14">
        <div className="grid gap-10 lg:grid-cols-12">
          {/* Left: Multi-Image Gallery */}
          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-xl border border-[#D8D2C5] bg-white p-3 shadow-sm">
              <div className="overflow-hidden rounded-lg bg-[#F3EFE6]">
                <img
                  src={displayedImage}
                  alt={product.name}
                  className="h-[420px] w-full object-cover sm:h-[480px]"
                />
              </div>
            </div>

            {gallery.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {gallery.map((imgUrl, idx) => {
                  const active = displayedImage === imgUrl;
                  return (
                    <button
                      key={`${imgUrl}-${idx}`}
                      type="button"
                      onClick={() => setActiveImage(imgUrl)}
                      className={`overflow-hidden rounded-lg border-2 bg-white p-1 transition-all ${
                        active
                          ? "border-[#13342F] ring-2 ring-[#13342F]/15"
                          : "border-[#D8D2C5] opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={imgUrl}
                        alt={`${product.name} view ${idx + 1}`}
                        className="h-16 w-full rounded object-cover"
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Details, Quantity Designer & Add to Cart */}
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#D8EAE9] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#13342F]">
                {product.category.toUpperCase()}
              </span>
              {product.badge && (
                <span className="rounded-full border border-[#D8D2C5] bg-white px-3 py-1 font-mono-label text-[10px] tracking-[0.1em] text-[#994828]">
                  {product.badge}
                </span>
              )}
              <span className="ml-auto font-mono-label text-[10px] tracking-[0.1em] text-[#5C6B67]">
                {product.stock > 0 ? `${product.stock} PACKETS IN STOCK` : "OUT OF STOCK"}
              </span>
            </div>

            <h1 className="mt-4 font-serif-display text-3xl font-semibold text-[#13342F] sm:text-4xl">
              {product.name}
            </h1>

            <div className="mt-3 flex items-baseline gap-3">
              <span className="font-serif-display text-3xl font-semibold text-[#994828]">
                {formatINR(unitSalePrice)}
              </span>
              {discountPct > 0 && (
                <>
                  <span className="text-base text-[#5C6B67] line-through">
                    {formatINR(selectedOption.price)}
                  </span>
                  <span className="rounded-full bg-[#994828] px-2.5 py-0.5 font-mono-label text-[10px] font-semibold text-white">
                    {discountPct}% OFF
                  </span>
                </>
              )}
              <span className="font-mono-label text-xs tracking-[0.08em] text-[#5C6B67]">
                PER {selectedOption.label} PACKET
              </span>
            </div>

            <p className="mt-5 text-sm leading-relaxed text-[#4C5C58]">
              {fullDescription}
            </p>

            {product.tasting_notes && product.tasting_notes !== fullDescription && (
              <div className="mt-4 rounded-lg border border-[#E6E0D4] bg-white/70 p-3.5 text-xs text-[#4C5C58]">
                <span className="font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#13342F]">
                  TASTING NOTES:{" "}
                </span>
                {product.tasting_notes}
              </div>
            )}

            {(product.is_combo || comboItems.length > 0) && comboItems.length > 0 && (
              <div className="mt-5 rounded-lg border border-[#D8D2C5] bg-white p-4">
                <div className="font-mono-label text-[10px] font-semibold tracking-[0.12em] text-[#994828]">
                  WHAT&apos;S INSIDE THIS COMBO PACK
                </div>
                <ul className="mt-2.5 space-y-1.5 text-xs text-[#13342F]">
                  {comboItems.map((ci, idx) => (
                    <li key={idx} className="flex items-center justify-between border-b border-[#EFECE3] pb-1.5 last:border-b-0 last:pb-0">
                      <span className="font-medium">
                        {ci.qty} × {ci.name}
                      </span>
                      {ci.weight && (
                        <span className="font-mono-label text-[10px] text-[#5C6B67]">
                          {ci.weight}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* Pack Size / Multi-Pack Options (hidden for single-price combo packs) */}
            {!(product.is_combo && quantityOptions.length <= 1) && (
            <div className="mt-7 border-t border-[#D8D2C5] pt-6">
              <div className="flex items-center justify-between">
                <span className="font-mono-label text-[11px] font-semibold tracking-[0.12em] text-[#13342F]">
                  SELECT PACK / NUMBER OF PACKS
                </span>
                <span className="font-mono-label text-[10px] text-[#5C6B67]">
                  {quantityOptions.length} OPTION{quantityOptions.length > 1 ? "S" : ""}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
                {quantityOptions.map((opt, idx) => {
                  const isSelected = idx === selectedIdx;
                  return (
                    <button
                      key={`${opt.label}-${idx}`}
                      type="button"
                      onClick={() => handleSelectOption(idx)}
                      className={`rounded-lg border px-4 py-3 text-left transition-all ${
                        isSelected
                          ? "border-[#13342F] bg-[#13342F] text-[#FAF6EE] shadow-sm"
                          : "border-[#D8D2C5] bg-white text-[#13342F] hover:border-[#13342F]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-mono-label text-xs font-semibold tracking-[0.06em]">
                          {opt.label}
                        </span>
                      </div>
                      <div className="mt-1 flex items-baseline justify-between gap-2">
                        <span
                          className={`text-sm font-semibold ${
                            isSelected ? "text-[#DDA23F]" : "text-[#994828]"
                          }`}
                        >
                          {formatINR(applyDiscount(opt.price, discountPct))}
                        </span>
                        {opt.badge && (
                          <span
                            className={`rounded-full px-1.5 py-0.5 font-mono-label text-[8px] font-semibold ${
                              isSelected
                                ? "bg-[#DDA23F]/20 text-[#DDA23F]"
                                : "bg-[#D8EAE9] text-[#13342F]"
                            }`}
                          >
                            {opt.badge}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
            )}

            {/* Packet Count + Add to Basket */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div className="inline-flex items-center rounded-lg border border-[#D8D2C5] bg-white">
                <button
                  type="button"
                  aria-label="Decrease quantity"
                  onClick={() => setPacketCount((c) => Math.max(1, c - 1))}
                  className="px-3.5 py-3 text-[#13342F] hover:bg-[#FAF6EE]"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="font-mono-label min-w-10 text-center text-sm font-semibold">
                  {packetCount}
                </span>
                <button
                  type="button"
                  aria-label="Increase quantity"
                  onClick={() =>
                    setPacketCount((c) => Math.min(Math.max(1, product.stock), c + 1))
                  }
                  className="px-3.5 py-3 text-[#13342F] hover:bg-[#FAF6EE]"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={handleAddToCart}
                className="flex flex-1 items-center justify-center gap-2.5 rounded-lg bg-[#13342F] px-6 py-3.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] transition-all hover:bg-[#1B463F] active:scale-[0.99] disabled:opacity-50"
              >
                {added ? (
                  <>
                    <Check className="h-4 w-4 text-[#DDA23F]" />
                    <span>ADDED TO BASKET ✓</span>
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" />
                    <span>ADD TO BASKET · {formatINR(totalPrice)}</span>
                  </>
                )}
              </button>
            </div>

            {/* Brew & Origin Specs */}
            <div className="mt-8 grid gap-3 rounded-lg border border-[#D8D2C5] bg-white p-5 sm:grid-cols-3">
              <div>
                <div className="flex items-center gap-1.5 font-mono-label text-[10px] tracking-[0.1em] text-[#5C6B67]">
                  <MapPin className="h-3.5 w-3.5 text-[#994828]" />
                  <span>ORIGIN</span>
                </div>
                <div className="mt-1 text-xs font-medium text-[#13342F]">
                  {product.origin}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 font-mono-label text-[10px] tracking-[0.1em] text-[#5C6B67]">
                  <Thermometer className="h-3.5 w-3.5 text-[#994828]" />
                  <span>WATER TEMP</span>
                </div>
                <div className="mt-1 text-xs font-medium text-[#13342F]">
                  {product.water_temp}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-1.5 font-mono-label text-[10px] tracking-[0.1em] text-[#5C6B67]">
                  <Clock className="h-3.5 w-3.5 text-[#994828]" />
                  <span>STEEP TIME</span>
                </div>
                <div className="mt-1 text-xs font-medium text-[#13342F]">
                  {product.steep_time}
                </div>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center gap-6 font-mono-label text-[10px] tracking-[0.1em] text-[#5C6B67]">
              <span className="inline-flex items-center gap-1.5">
                <Leaf className="h-3.5 w-3.5 text-[#13342F]" /> 100% SINGLE-ORIGIN ASSAM
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-[#13342F]" /> SEALED WITHIN 48H
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-[#13342F]" />{" "}
                {freeDeliveryThreshold > 0
                  ? `FREE SHIPPING OVER ${formatINR(freeDeliveryThreshold)}`
                  : "DIRECT ASSAM SHIPPING"}
              </span>
            </div>
          </div>
        </div>
      </main>

      <Footer variant="compact" />
    </div>
  );
}
