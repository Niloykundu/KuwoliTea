"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Leaf, Lock, Plus, ShieldCheck, Sparkles, Trash2, Truck } from "lucide-react";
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
  validateAddressParts,
} from "@/components/AddressFields";

interface Product {
  id: number;
  name: string;
  sku: string;
  weight: string;
  category: string;
  price: number;
  image_url: string;
}

interface SavedAddress {
  id: number;
  label: string;
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pin_code: string;
  is_default: boolean;
}

export default function CartPage() {
  const { items, totalCount, subtotal, addItem, updateQuantity, removeItem, clearCart } =
    useCart();
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState("");
  const [appliedPromoPct, setAppliedPromoPct] = useState(0);
  const [appliedPromoTarget, setAppliedPromoTarget] = useState<{
    productId: number | null;
    category: string;
  }>({ productId: null, category: "" });
  const [promoMsg, setPromoMsg] = useState("");
  const [giftCard, setGiftCard] = useState(false);
  const [upsells, setUpsells] = useState<Product[]>([]);
  const [showCheckout, setShowCheckout] = useState(false);
  const [customerName, setCustomerName] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [addressParts, setAddressParts] = useState<AddressParts>(EMPTY_ADDRESS);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null);
  const [newAddressLabel, setNewAddressLabel] = useState("Home");
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [checkoutError, setCheckoutError] = useState("");
  const [placedOrder, setPlacedOrder] = useState<{
    order_number: string;
    total: number;
  } | null>(null);
  const [deliveryCharge, setDeliveryCharge] = useState(49);
  const [freeShippingThreshold, setFreeShippingThreshold] = useState(999);
  const [gstPercent, setGstPercent] = useState(0);
  const [otherChargeLabel, setOtherChargeLabel] = useState("Packaging & Handling");
  const [otherChargeAmount, setOtherChargeAmount] = useState(0);

  useEffect(() => {
    fetch("/api/products")
      .then((r) => r.json())
      .then((data) => {
        const list: Product[] = data.products || [];
        setUpsells(
          list.filter((p) => p.sku === "KW-SC-250" || p.sku === "KW-MG-200")
        );
      })
      .catch(() => {});

    Promise.all([
      fetch("/api/auth/me").then((r) => r.json()),
      fetch("/api/addresses").then((r) => r.json()),
      fetch("/api/content").then((r) => r.json()),
    ])
      .then(([meData, addrData, contentData]) => {
        const s = contentData?.content?.shipping_settings;
        if (s) {
          setDeliveryCharge(Math.max(0, Number(s.delivery_charge ?? 49)));
          setFreeShippingThreshold(Math.max(0, Number(s.free_delivery_threshold ?? 999)));
          setGstPercent(Math.min(50, Math.max(0, Number(s.gst_percent ?? 0))));
          setOtherChargeLabel(String(s.other_charge_label || "Packaging & Handling"));
          setOtherChargeAmount(Math.max(0, Number(s.other_charge_amount ?? 0)));
        }
        if (meData?.user) {
          setIsLoggedIn(true);
          setCustomerName(meData.user.name || "");
          setCustomerEmail(meData.user.email || "");
          const list: SavedAddress[] = addrData?.addresses || [];
          if (list.length > 0) {
            setSavedAddresses(list);
            setSelectedAddressId(list[0].id);
            setAddressParts({
              line1: list[0].line1,
              line2: list[0].line2,
              landmark: list[0].landmark,
              city: list[0].city,
              state: list[0].state,
              pinCode: list[0].pin_code,
            });
          } else {
            const parsed = parseAddress(meData.user.address || "");
            setAddressParts(parsed);
          }
        }
      })
      .catch(() => {});
  }, []);

  const selectSavedAddress = (addr: SavedAddress) => {
    setSelectedAddressId(addr.id);
    setAddressParts({
      line1: addr.line1,
      line2: addr.line2,
      landmark: addr.landmark,
      city: addr.city,
      state: addr.state,
      pinCode: addr.pin_code,
    });
    setCheckoutError("");
  };

  const handleSaveNewAddress = async () => {
    const err = validateAddressParts(addressParts);
    if (err) {
      setCheckoutError(err);
      return;
    }
    setCheckoutError("");
    const res = await fetch("/api/addresses", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        label: newAddressLabel,
        ...addressParts,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      setCheckoutError(data.error || "Could not save address");
      return;
    }
    const created: SavedAddress = data.address;
    setSavedAddresses((prev) => [created, ...prev]);
    selectSavedAddress(created);
    setShowCheckout(false);
  };

  const handleDeleteSavedAddress = async (id: number) => {
    const res = await fetch(`/api/addresses?id=${id}`, { method: "DELETE" });
    const data = await res.json();
    if (res.ok) {
      const nextList: SavedAddress[] = data.addresses || [];
      setSavedAddresses(nextList);
      if (nextList.length > 0) {
        selectSavedAddress(nextList[0]);
      } else {
        setSelectedAddressId(null);
        setAddressParts(EMPTY_ADDRESS);
      }
    }
  };

  const eligiblePromoSubtotal = appliedPromoTarget.productId
    ? items
        .filter((i) => i.product_id === appliedPromoTarget.productId)
        .reduce((sum, i) => sum + i.price * i.quantity, 0)
    : appliedPromoTarget.category
    ? items
        .filter(
          (i) =>
            i.category.toLowerCase() === appliedPromoTarget.category.toLowerCase()
        )
        .reduce((sum, i) => sum + i.price * i.quantity, 0)
    : subtotal;
  const discount =
    appliedPromoPct > 0
      ? Number(((eligiblePromoSubtotal * appliedPromoPct) / 100).toFixed(2))
      : 0;
  const discountedSubtotal = Math.max(0, subtotal - discount);
  const remainingForFree =
    freeShippingThreshold > 0
      ? Math.max(0, freeShippingThreshold - discountedSubtotal)
      : 0;
  const progressPct =
    freeShippingThreshold > 0
      ? Math.min(100, (discountedSubtotal / freeShippingThreshold) * 100)
      : 100;
  const shipping =
    items.length === 0
      ? 0
      : freeShippingThreshold > 0 && remainingForFree === 0
      ? 0
      : deliveryCharge;
  const gstAmount =
    items.length === 0 || gstPercent <= 0
      ? 0
      : Number(((discountedSubtotal * gstPercent) / 100).toFixed(2));
  const otherCharge = items.length === 0 ? 0 : otherChargeAmount;
  const total = Number((discountedSubtotal + shipping + gstAmount + otherCharge).toFixed(2));

  const handleApplyPromo = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    try {
      const emailQuery = customerEmail.trim()
        ? `&email=${encodeURIComponent(customerEmail.trim())}`
        : "";
      const res = await fetch(`/api/discounts?code=${encodeURIComponent(code)}${emailQuery}`);
      const data = await res.json();
      if (res.ok && data?.promo) {
        const targetProdId = data.promo.target_product_id
          ? Number(data.promo.target_product_id)
          : null;
        const targetCat = String(data.promo.target_category || "");
        const targetLabel =
          data.promo.target_product_name || targetCat || "all items";
        setAppliedPromo(data.promo.code);
        setAppliedPromoPct(Number(data.promo.discount_percent) || 0);
        setAppliedPromoTarget({ productId: targetProdId, category: targetCat });
        setPromoMsg(
          `${data.promo.discount_percent}% discount (${data.promo.code}) applied for ${targetLabel}${
            data.promo.first_order_only ? " · 1st order only" : ""
          }`
        );
      } else {
        setAppliedPromo("");
        setAppliedPromoPct(0);
        setAppliedPromoTarget({ productId: null, category: "" });
        setPromoMsg(data.error || "Invalid or inactive promo code");
      }
    } catch {
      setAppliedPromo("");
      setAppliedPromoPct(0);
      setPromoMsg("Could not verify promo code");
    }
  };

  const startOrderProcessingSound = (): (() => void) => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return () => {};
      const ctx = new AudioCtx();
      let step = 0;
      const playPulse = () => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const now = ctx.currentTime;
        osc.type = "triangle";
        osc.frequency.setValueAtTime(step % 2 === 0 ? 329.63 : 392.0, now);
        gain.gain.setValueAtTime(0.001, now);
        gain.gain.exponentialRampToValueAtTime(0.055, now + 0.03);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now);
        osc.stop(now + 0.26);
        step += 1;
      };
      playPulse();
      const interval = setInterval(playPulse, 320);
      return () => {
        clearInterval(interval);
        ctx.close().catch(() => {});
      };
    } catch {
      return () => {};
    }
  };

  const playOrderConfirmationSound = () => {
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const start = ctx.currentTime + idx * 0.09;
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.14, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.48);
      });
    } catch {
      // ignore audio errors if blocked by browser policy
    }
  };

  const handlePlaceOrder = async (e?: React.FormEvent) => {
    e?.preventDefault();
    const addrError = validateAddressParts(addressParts);
    if (addrError) {
      setCheckoutError(addrError);
      return;
    }
    setPlacing(true);
    setCheckoutError("");
    const stopProcessingSound = startOrderProcessingSound();
    const startedAt = Date.now();
    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer_name: customerName,
          customer_email: customerEmail,
          delivery_address: formatAddress(addressParts),
          address_parts: addressParts,
          promo_code: appliedPromo,
          gift_card: giftCard,
          items: items.map((i) => ({
            product_id: i.product_id,
            quantity: i.quantity,
            selected_weight: i.selected_weight || i.weight,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      const elapsed = Date.now() - startedAt;
      if (elapsed < 2000) {
        await new Promise((r) => setTimeout(r, 2000 - elapsed));
      }
      stopProcessingSound();
      setPlacedOrder(data.order);
      setShowCheckout(false);
      playOrderConfirmationSound();
      clearCart();
    } catch (err) {
      stopProcessingSound();
      setCheckoutError(err instanceof Error ? err.message : "Checkout failed");
    } finally {
      setPlacing(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      <Header />

      {/* Dark Green Header */}
      <section className="bg-[#13342F] text-[#FAF6EE]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-4 px-4 py-10 sm:flex-row sm:items-end sm:px-6">
          <div>
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#DDA23F]">
              JAGRITEE PRODUCTION · DIRECT DISPATCH
            </div>
            <h1 className="mt-2 font-serif-display text-4xl font-semibold">
              Your Tea Basket
            </h1>
          </div>
          <Link
            href="/packet-teas"
            className="inline-flex items-center gap-2 font-mono-label text-xs tracking-[0.1em] text-[#FAF6EE]/80 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>CONTINUE SHOPPING</span>
          </Link>
        </div>
      </section>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-12 sm:px-6">
        {placing ? (
          <div className="animate-fade-up mx-auto max-w-lg rounded-lg border border-[#D8D2C5] bg-white p-10 text-center shadow-sm">
            <div className="relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#13342F] text-[#DDA23F]">
              <Leaf className="h-7 w-7 animate-pulse" />
              <span className="animate-steam absolute -top-3 left-4 h-3 w-1 rounded-full bg-[#DDA23F]/70" />
              <span
                className="animate-steam absolute -top-4 left-7 h-4 w-1 rounded-full bg-[#13342F]/40"
                style={{ animationDelay: "0.4s" }}
              />
              <span
                className="animate-steam absolute -top-3 right-4 h-3 w-1 rounded-full bg-[#DDA23F]/70"
                style={{ animationDelay: "0.8s" }}
              />
            </div>
            <div className="font-mono-label mt-5 text-[11px] tracking-[0.14em] text-[#994828]">
              DIBRUGARH PACKING HOUSE
            </div>
            <h2 className="mt-2 font-serif-display text-2xl font-semibold">
              Sealing Your Assam Dispatch...
            </h2>
            <p className="mt-2 text-xs text-[#5C6B67]">
              Reserving fresh garden-sealed packets and generating your lot dispatch slip.
            </p>
            <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
              <div className="h-full w-2/3 animate-pulse rounded-full bg-[#DDA23F]" />
            </div>
          </div>
        ) : placedOrder ? (
          <div className="animate-fade-up mx-auto max-w-xl rounded-lg border border-[#D8D2C5] bg-white p-8 text-center shadow-sm">
            <div className="animate-check-pop relative mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[#D8EAE9] text-[#13342F]">
              <CheckCircle2 className="h-9 w-9" />
              <Sparkles className="absolute -right-1 -top-1 h-5 w-5 text-[#DDA23F]" />
            </div>
            <div className="font-mono-label mt-4 text-xs tracking-[0.14em] text-[#994828]">
              DISPATCH CONFIRMED
            </div>
            <h2 className="mt-2 font-serif-display text-3xl font-semibold">
              Order {placedOrder.order_number}
            </h2>
            <p className="mt-3 text-sm text-[#4C5C58]">
              Thank you! Your Upper Assam tea packets ({formatINR(placedOrder.total)}) are queued for packing at our Dibrugarh tea house.
            </p>
            <div className="mt-7 flex flex-wrap justify-center gap-3">
              <Link
                href="/account"
                className="rounded bg-[#13342F] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] transition-all hover:bg-[#1B463F] active:scale-95"
              >
                VIEW ORDER HISTORY
              </Link>
              <Link
                href="/packet-teas"
                className="rounded border border-[#D8D2C5] px-5 py-2.5 font-mono-label text-xs tracking-[0.1em] text-[#13342F] transition-all hover:border-[#13342F] active:scale-95"
              >
                BROWSE MORE TEAS
              </Link>
            </div>
          </div>
        ) : (
          <div className="grid gap-8 lg:grid-cols-12">
            {/* Left Basket Items */}
            <Reveal direction="left" className="space-y-5 lg:col-span-7">
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-4">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span>
                    {remainingForFree > 0 ? (
                      <>
                        Add{" "}
                        <strong className="font-semibold">
                          {formatINR(remainingForFree)}
                        </strong>{" "}
                        more for complimentary Assam direct shipping.
                      </>
                    ) : (
                      <strong className="text-[#13342F]">
                        ✓ Complimentary Assam direct shipping unlocked!
                      </strong>
                    )}
                  </span>
                  <span className="font-mono-label text-[10px] tracking-[0.1em] text-[#994828]">
                    {freeShippingThreshold > 0
                      ? `FREE @ ${formatINR(freeShippingThreshold)}`
                      : `DELIVERY ${formatINR(deliveryCharge)}`}
                  </span>
                </div>
                <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[#EFECE3]">
                  <div
                    className="h-full bg-[#13342F] transition-all duration-700 ease-out"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>

              {items.length === 0 ? (
                <div className="rounded-lg border border-[#D8D2C5] bg-white p-10 text-center">
                  <p className="font-serif-display text-xl">
                    Your tea basket is currently empty.
                  </p>
                  <Link
                    href="/packet-teas"
                    className="mt-5 inline-block rounded bg-[#13342F] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE]"
                  >
                    EXPLORE PACKET TEAS
                  </Link>
                </div>
              ) : (
                items.map((item) => (
                  <div
                    key={`${item.product_id}-${item.selected_weight || item.weight}`}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-[#D8D2C5] bg-white p-4"
                  >
                    <div className="flex items-center gap-4">
                      <img
                        src={item.image_url}
                        alt={item.name}
                        className="h-20 w-20 rounded bg-[#F3EFE6] object-cover"
                      />
                      <div>
                        <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                          {item.weight} · {item.category.toUpperCase()}
                        </div>
                        <h3 className="mt-1 font-serif-display text-lg font-semibold">
                          {item.name}
                        </h3>
                        <div className="font-mono-label mt-1 text-xs text-[#994828]">
                          {formatINR(item.price)} each
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="inline-flex items-center rounded border border-[#D8D2C5] bg-[#FAF6EE]">
                        <button
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity - 1, item.selected_weight ?? "")
                          }
                          className="px-3 py-1.5 text-sm hover:bg-[#EFECE3]"
                        >
                          -
                        </button>
                        <span className="font-mono-label px-3 text-xs font-semibold">
                          {item.quantity}
                        </span>
                        <button
                          onClick={() =>
                            updateQuantity(item.product_id, item.quantity + 1, item.selected_weight ?? "")
                          }
                          className="px-3 py-1.5 text-sm hover:bg-[#EFECE3]"
                        >
                          +
                        </button>
                      </div>

                      <div className="text-right">
                        <div className="font-serif-display text-base font-semibold">
                          {formatINR(item.price * item.quantity)}
                        </div>
                        <button
                          onClick={() => removeItem(item.product_id, item.selected_weight ?? "")}
                          className="font-mono-label mt-1 text-[10px] tracking-[0.1em] text-[#5C6B67] hover:text-[#994828]"
                        >
                          REMOVE
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}

              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#D8D2C5] bg-white p-4 text-xs text-[#13342F]">
                <input
                  type="checkbox"
                  checked={giftCard}
                  onChange={(e) => setGiftCard(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D8D2C5] accent-[#13342F]"
                />
                <span>Include a complimentary handwritten Assam tea card</span>
              </label>

              {/* Pair with your basket */}
              {upsells.length > 0 && (
                <div className="border-t border-[#D8D2C5] pt-6">
                  <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
                    PAIR WITH YOUR BASKET
                  </div>
                  <div className="mt-4 grid gap-4 sm:grid-cols-2">
                    {upsells.map((u) => (
                      <div
                        key={u.id}
                        className="flex items-center gap-3 rounded-lg border border-[#D8D2C5] bg-white p-3.5"
                      >
                        <img
                          src={u.image_url}
                          alt={u.name}
                          className="h-14 w-14 rounded bg-[#F3EFE6] object-cover"
                        />
                        <div className="flex-1">
                          <div className="font-serif-display text-sm font-semibold">
                            {u.name}
                          </div>
                          <div className="font-mono-label text-[10px] text-[#994828]">
                            {u.weight} · {formatINR(u.price)}
                          </div>
                          <button
                            onClick={() =>
                              addItem({
                                product_id: u.id,
                                name: u.name,
                                sku: u.sku,
                                weight: u.weight,
                                category: u.category,
                                price: u.price,
                                image_url: u.image_url,
                              })
                            }
                            className="mt-2 rounded border border-[#13342F] px-2.5 py-1 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#13342F] hover:bg-[#13342F] hover:text-white"
                          >
                            ADD +
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </Reveal>

            {/* Right Order Summary */}
            <Reveal direction="right" delay={120} className="lg:col-span-5">
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <div className="flex items-baseline justify-between border-b border-[#E6E0D4] pb-4">
                  <h2 className="font-serif-display text-2xl font-semibold">
                    Order Summary
                  </h2>
                  <span className="font-mono-label text-[11px] text-[#5C6B67]">
                    {totalCount} {totalCount === 1 ? "ITEM" : "ITEMS"}
                  </span>
                </div>

                <form onSubmit={handleApplyPromo} className="mt-5">
                  <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    PROMO CODE
                  </label>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value)}
                      placeholder="Try KUWOLI10"
                      className="flex-1 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs text-[#13342F] focus:border-[#13342F] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="rounded border border-[#D8D2C5] bg-white px-4 py-2 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#13342F] hover:border-[#13342F]"
                    >
                      APPLY
                    </button>
                  </div>
                  {promoMsg && (
                    <p className="mt-1.5 font-mono-label text-[10px] text-[#994828]">
                      {promoMsg}
                    </p>
                  )}
                </form>

                <div className="mt-6 space-y-3 border-t border-[#E6E0D4] pt-5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-[#4C5C58]">Subtotal</span>
                    <span className="font-medium">{formatINR(subtotal)}</span>
                  </div>
                  {discount > 0 && (
                    <div className="flex justify-between text-[#994828]">
                      <span>Promo ({appliedPromo})</span>
                      <span>-{formatINR(discount)}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-[#4C5C58]">Assam Direct Shipping</span>
                    <span className="font-medium">
                      {shipping === 0 ? "FREE" : formatINR(shipping)}
                    </span>
                  </div>
                  {gstAmount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#4C5C58]">GST ({gstPercent}%)</span>
                      <span className="font-medium">{formatINR(gstAmount)}</span>
                    </div>
                  )}
                  {otherCharge > 0 && (
                    <div className="flex justify-between">
                      <span className="text-[#4C5C58]">{otherChargeLabel}</span>
                      <span className="font-medium">{formatINR(otherCharge)}</span>
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-baseline justify-between border-t border-[#E6E0D4] pt-4">
                  <span className="font-serif-display text-lg font-semibold">
                    Total
                  </span>
                  <span className="font-serif-display text-2xl font-semibold">
                    {formatINR(total)}
                  </span>
                </div>

                {!showCheckout ? (
                  savedAddresses.length > 0 ||
                  (customerName.trim() &&
                    customerEmail.trim() &&
                    validateAddressParts(addressParts) === null) ? (
                    <div className="mt-5 space-y-3 border-t border-[#E6E0D4] pt-4">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                          SAVED DELIVERY ADDRESSES
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setAddressParts(EMPTY_ADDRESS);
                            setNewAddressLabel("Home");
                            setShowCheckout(true);
                          }}
                          className="inline-flex items-center gap-1 font-mono-label text-[10px] font-semibold text-[#13342F] hover:underline"
                        >
                          <Plus className="h-3 w-3" />
                          <span>ADD ANOTHER</span>
                        </button>
                      </div>

                      {savedAddresses.length > 0 ? (
                        <div className="space-y-2">
                          {savedAddresses.map((addr) => {
                            const selected = selectedAddressId === addr.id;
                            return (
                              <div
                                key={addr.id}
                                onClick={() => selectSavedAddress(addr)}
                                className={`cursor-pointer rounded border p-3 text-xs transition-colors ${
                                  selected
                                    ? "border-[#13342F] bg-[#FAF6EE]"
                                    : "border-[#D8D2C5] bg-white hover:border-[#13342F]/50"
                                }`}
                              >
                                <div className="flex items-center justify-between">
                                  <div className="flex items-center gap-2">
                                    <input
                                      type="radio"
                                      name="saved_addr"
                                      checked={selected}
                                      onChange={() => selectSavedAddress(addr)}
                                      className="accent-[#13342F]"
                                    />
                                    <span className="font-mono-label text-[10px] font-semibold text-[#13342F]">
                                      {addr.label.toUpperCase()}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteSavedAddress(addr.id);
                                    }}
                                    title="Delete saved address"
                                    className="inline-flex items-center gap-1 font-mono-label text-[10px] text-[#994828] hover:underline"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                    <span>DELETE</span>
                                  </button>
                                </div>
                                <div className="mt-1.5 pl-5 text-[11px] leading-relaxed text-[#4C5C58]">
                                  {addr.line1}, {addr.line2}
                                  <br />
                                  Landmark: {addr.landmark}
                                  <br />
                                  {addr.city}, {addr.state} - {addr.pin_code}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      ) : (
                        <div className="rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-mono-label text-[10px] font-semibold text-[#13342F]">
                              {customerName}
                            </span>
                            <button
                              type="button"
                              onClick={() => setShowCheckout(true)}
                              className="font-mono-label text-[10px] font-semibold text-[#994828] hover:underline"
                            >
                              EDIT / ADD NEW
                            </button>
                          </div>
                          <div className="mt-1 whitespace-pre-line text-[11px] leading-relaxed text-[#4C5C58]">
                            {formatAddress(addressParts)}
                          </div>
                        </div>
                      )}

                      {checkoutError && (
                        <p className="text-xs text-[#994828]">{checkoutError}</p>
                      )}
                      <button
                        disabled={items.length === 0 || placing}
                        onClick={() => handlePlaceOrder()}
                        className="flex w-full items-center justify-center gap-2 rounded bg-[#DDA23F] py-3 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#13342F] transition-colors hover:bg-[#e8b154] disabled:opacity-50"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        <span>{`PLACE ORDER · ${formatINR(total)}`}</span>
                      </button>
                    </div>
                  ) : (
                    <button
                      disabled={items.length === 0}
                      onClick={() => setShowCheckout(true)}
                      className="mt-6 flex w-full items-center justify-center gap-2 rounded bg-[#13342F] py-3 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] transition-colors hover:bg-[#1B463F] disabled:opacity-50"
                    >
                      <Lock className="h-3.5 w-3.5" />
                      <span>PROCEED TO CHECKOUT</span>
                    </button>
                  )
                ) : (
                  <form
                    onSubmit={handlePlaceOrder}
                    className="mt-6 space-y-3 border-t border-[#E6E0D4] pt-5"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                        {savedAddresses.length > 0 ? "ADD ANOTHER ADDRESS" : "DISPATCH DETAILS"}
                      </span>
                      {savedAddresses.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            selectSavedAddress(savedAddresses[0]);
                            setShowCheckout(false);
                          }}
                          className="font-mono-label text-[10px] text-[#5C6B67] hover:underline"
                        >
                          BACK TO SAVED
                        </button>
                      )}
                    </div>
                    {isLoggedIn && (
                      <input
                        type="text"
                        value={newAddressLabel}
                        onChange={(e) => setNewAddressLabel(e.target.value)}
                        placeholder="Label (e.g. Home, Office)"
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    )}
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Full Name"
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                    <input
                      type="email"
                      required
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email Address"
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                    <AddressFields
                      value={addressParts}
                      onChange={setAddressParts}
                      requiredAll
                      compact
                    />
                    {checkoutError && (
                      <p className="text-xs text-[#994828]">{checkoutError}</p>
                    )}
                    <div className="flex gap-2">
                      {isLoggedIn && savedAddresses.length > 0 && (
                        <button
                          type="button"
                          onClick={handleSaveNewAddress}
                          className="rounded border border-[#13342F] px-3 py-3 font-mono-label text-[10px] font-semibold text-[#13342F] hover:bg-[#13342F] hover:text-white"
                        >
                          SAVE ONLY
                        </button>
                      )}
                      <button
                        type="submit"
                        disabled={placing}
                        className="flex-1 rounded bg-[#DDA23F] py-3 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#13342F] hover:bg-[#e8b154] disabled:opacity-60"
                      >
                        {placing
                          ? "CONFIRMING ORDER..."
                          : `PLACE ORDER · ${formatINR(total)}`}
                      </button>
                    </div>
                  </form>
                )}

                <div className="mt-5 flex items-center justify-center gap-6 border-t border-[#E6E0D4] pt-4 font-mono-label text-[10px] tracking-[0.1em] text-[#5C6B67]">
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" /> FRESH 48H SEAL
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5" /> TRACKED POST
                  </span>
                </div>
              </div>
            </Reveal>
          </div>
        )}
      </main>

      <Footer
        variant="compact"
        ctaLabel="NEED HELP? CONTACT US"
        ctaHref="/contact"
      />
    </div>
  );
}
