"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  Leaf,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Sun,
  Truck,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useCart } from "@/components/CartContext";
import { Reveal } from "@/components/Reveal";
import { DEFAULT_SITE_CONTENT } from "@/lib/default-content";
import { formatINR, applyDiscount } from "@/lib/currency";

interface Product {
  id: number;
  slug: string;
  sku: string;
  name: string;
  subtitle: string;
  category: string;
  badge: string;
  origin: string;
  weight: string;
  price: number;
  discount_percent?: number;
  is_seasonal?: boolean;
  tasting_notes: string;
  brew_profile: string;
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

interface HeroSlide {
  slide_tag: string;
  origin_tag: string;
  title: string;
  description: string;
  sku: string;
  batch_label: string;
  image_url: string;
  tab_label: string;
}

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    slide_tag: "PREMIUM ASSAM ORIGIN TEA",
    origin_tag: "JAGRITEE PRODUCTION",
    title: "Kuwoli Tea",
    description:
      "From Assam's heart to your cup. Available in 250g (₹100), 500g (₹190), and 50g Pack of 2 (₹55).",
    sku: "KW-TEA-250",
    batch_label: "250g · 500g · 50g×2",
    image_url: "/api/uploads/packets/kuwoli-tea-packet.jpg",
    tab_label: "Kuwoli Tea",
  },
];

export function HomeClient({
  initialProducts,
  initialSlides,
  initialStory,
}: {
  initialProducts: Product[];
  initialSlides: HeroSlide[];
  initialStory: typeof DEFAULT_SITE_CONTENT.home_story;
}) {
  const [products] = useState<Product[]>(initialProducts);
  const [slides] = useState<HeroSlide[]>(
    initialSlides.length > 0 ? initialSlides : FALLBACK_SLIDES
  );
  const [story] = useState(initialStory);
  const [slideIdx, setSlideIdx] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [addedId, setAddedId] = useState<number | null>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const { addItem } = useCart();

  useEffect(() => {
    if (isPaused || slides.length <= 1) return;
    const timer = setInterval(() => {
      setSlideIdx((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [isPaused, slides.length]);

  const currentSlide = slides[slideIdx] || slides[0];
  const slideProduct =
    products.find((p) => p.sku === currentSlide.sku) || products[0];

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
    setTimeout(() => setAddedId(null), 1400);
  };

  const classicProduct = products[0];
  const goldProduct = products[1];
  const seasonalProducts = products.filter((p) => Boolean(p.is_seasonal));

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      <Header />

      {/* HERO CAROUSEL */}
      <section
        className="relative bg-[#13342F] text-[#FAF6EE]"
        onTouchStart={(e) => setTouchStartX(e.touches[0]?.clientX ?? null)}
        onTouchEnd={(e) => {
          if (touchStartX === null || slides.length <= 1) return;
          const endX = e.changedTouches[0]?.clientX ?? touchStartX;
          const diff = touchStartX - endX;
          if (Math.abs(diff) > 40) {
            if (diff > 0) setSlideIdx((prev) => (prev + 1) % slides.length);
            else setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length);
          }
          setTouchStartX(null);
        }}
      >
        <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-12 lg:py-16">
          <div className="overflow-hidden">
            <div
              className="flex transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
              style={{ transform: `translateX(-${slideIdx * 100}%)` }}
            >
              {slides.map((slide, idx) => {
                return (
                  <div
                    key={`${slide.sku}-${idx}`}
                    className="grid w-full shrink-0 items-center gap-6 sm:gap-10 lg:grid-cols-12"
                  >
                    <div className="order-2 lg:order-1 lg:col-span-6">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                        <span className="rounded-full bg-[#D8EAE9] px-2.5 py-0.5 font-mono-label text-[9px] font-semibold tracking-[0.12em] text-[#13342F] sm:px-3 sm:py-1 sm:text-[10px]">
                          {slide.slide_tag}
                        </span>
                        <span className="font-mono-label text-[9px] tracking-[0.14em] text-[#FAF6EE]/70 sm:text-[10px]">
                          {slide.origin_tag}
                        </span>
                      </div>

                      <h1 className="mt-3 font-serif-display text-3xl font-semibold tracking-tight sm:mt-5 sm:text-5xl lg:text-6xl">
                        {slide.title}
                      </h1>

                      <p className="mt-2.5 max-w-lg text-sm leading-relaxed text-[#FAF6EE]/80 sm:mt-4 sm:text-base">
                        {slide.description}
                      </p>

                      <div className="mt-5 flex flex-wrap items-center gap-3 sm:mt-8">
                        <Link
                          href="/packet-teas"
                          className="inline-flex items-center rounded bg-[#DDA23F] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#13342F] transition-all hover:bg-[#e8b154] hover:-translate-y-0.5 active:scale-95 sm:py-3"
                        >
                          EXPLORE BLENDS
                        </Link>
                        <span className="inline-flex items-center gap-1.5 rounded border border-[#2B534D] bg-[#163C36] px-3 py-2 font-mono-label text-[10px] text-[#FAF6EE]/85 sm:hidden">
                          <Sparkles className="h-3 w-3 text-[#DDA23F]" />
                          <span>{slide.batch_label}</span>
                        </span>
                      </div>
                    </div>

                    <div className="order-1 grid grid-cols-12 gap-4 lg:order-2 lg:col-span-6">
                      <div className="col-span-12 overflow-hidden rounded-xl bg-[#D8EAE9] shadow-lg group sm:col-span-8">
                        <img
                          src={slide.image_url}
                          alt={slide.title}
                          className="h-60 w-full object-cover transition-transform duration-500 group-hover:scale-105 sm:h-80"
                        />
                      </div>
                      <div className="hidden flex-col justify-between gap-4 sm:col-span-4 sm:flex">
                        <div className="h-44 overflow-hidden rounded-lg border border-[#2B534D] bg-[#163C36]">
                          <img
                            src="/api/uploads/packets/assam-estate-mist.jpg"
                            alt="Upper Assam Morning Mist"
                            className="h-full w-full object-cover opacity-90"
                          />
                        </div>
                        <div className="rounded-lg border border-[#2B534D] bg-[#163C36] p-3.5">
                          <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#D8EAE9]/70">
                            HARVEST BATCH
                          </div>
                          <div className="mt-1 flex items-center justify-between text-xs font-medium text-[#FAF6EE]">
                            <span>{slide.batch_label}</span>
                            <Sparkles className="h-3.5 w-3.5 text-[#DDA23F]" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Carousel Controls */}
          <button
            aria-label="Previous slide"
            onClick={() =>
              setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
            }
            className="hidden xl:flex absolute left-4 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full border border-[#34615A] bg-[#13342F]/80 text-[#FAF6EE] hover:bg-[#1B463F]"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            aria-label="Next slide"
            onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
            className="hidden xl:flex absolute right-4 top-1/2 -translate-y-1/2 h-9 w-9 items-center justify-center rounded-full border border-[#34615A] bg-[#13342F]/80 text-[#FAF6EE] hover:bg-[#1B463F]"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <div className="mt-6 flex items-center justify-between gap-4 border-t border-[#234B45] pt-4 sm:mt-10 sm:pt-5">
            <div className="flex items-center gap-5 overflow-x-auto sm:gap-8">
              {slides.map((s, idx) => (
                <button
                  key={`${s.sku}-tab-${idx}`}
                  onClick={() => setSlideIdx(idx)}
                  className={`shrink-0 text-left transition-colors ${
                    idx === slideIdx
                      ? "border-b-2 border-[#DDA23F] pb-1 text-[#FAF6EE]"
                      : "text-[#FAF6EE]/50 hover:text-[#FAF6EE]/80"
                  }`}
                >
                  <div className="font-mono-label text-[9px] sm:text-[10px]">
                    0{idx + 1}
                  </div>
                  <div className="text-[11px] font-medium sm:text-xs">{s.tab_label}</div>
                </button>
              ))}
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {slides.length > 1 && (
                <div className="flex items-center gap-1.5 xl:hidden">
                  <button
                    type="button"
                    aria-label="Previous slide"
                    onClick={() =>
                      setSlideIdx((prev) => (prev - 1 + slides.length) % slides.length)
                    }
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#34615A] bg-[#163C36] text-[#FAF6EE]"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next slide"
                    onClick={() => setSlideIdx((prev) => (prev + 1) % slides.length)}
                    className="flex h-7 w-7 items-center justify-center rounded-full border border-[#34615A] bg-[#163C36] text-[#FAF6EE]"
                  >
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              <div className="hidden items-center gap-2 sm:flex">
                {slides.map((s, idx) => (
                  <button
                    key={`${s.sku}-dot-${idx}`}
                    aria-label={`Slide ${idx + 1}`}
                    onClick={() => setSlideIdx(idx)}
                    className={`h-1.5 rounded-full transition-all ${
                      idx === slideIdx ? "w-6 bg-[#DDA23F]" : "w-1.5 bg-[#34615A]"
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CRAFTED IN UPPER ASSAM */}
      <section className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
        <Reveal>
          <div className="flex flex-col justify-between gap-4 border-b border-[#D8D2C5] pb-6 md:flex-row md:items-end">
            <div>
              <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#994828]">
                {story.packets_eyebrow}
              </div>
              <h2 className="mt-1.5 font-serif-display text-3xl font-semibold sm:text-4xl">
                {story.packets_title}
              </h2>
            </div>
            <div className="flex flex-col items-start gap-3 md:items-end md:text-right">
              <p className="max-w-sm text-xs leading-relaxed text-[#4C5C58]">
                {story.packets_subtitle}
              </p>
              <Link
                href="/packet-teas"
                className="inline-flex items-center rounded border border-[#13342F] bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#FAF6EE] transition-colors hover:bg-[#1B463F]"
              >
                VIEW ALL →
              </Link>
            </div>
          </div>
        </Reveal>

        <div className="divide-y divide-[#D8D2C5]">
          {classicProduct && (
            <div className="grid items-center gap-8 py-12 md:grid-cols-12">
              <Reveal direction="left" className="md:col-span-4">
                <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
                  PACKET TEA · 01
                </div>
                <Link href={`/packet-teas/${classicProduct.slug}`} className="group block">
                  <h3 className="mt-1.5 font-serif-display text-2xl font-medium group-hover:text-[#994828] transition-colors">
                    {classicProduct.name}
                  </h3>
                </Link>
                <p className="mt-3 text-sm leading-relaxed text-[#4C5C58]">
                  {classicProduct.tasting_notes}
                </p>
                <div className="mt-5 flex items-center gap-3 font-mono-label text-xs">
                  <span className="text-[#5C6B67]">{classicProduct.weight} · UPPER ASSAM</span>
                  <span className="font-semibold text-[#994828]">
                    {formatINR(applyDiscount(classicProduct.price, classicProduct.discount_percent))}
                    {(classicProduct.discount_percent ?? 0) > 0 && (
                      <span className="ml-1.5 text-[10px] text-[#5C6B67] line-through">
                        {formatINR(classicProduct.price)}
                      </span>
                    )}
                  </span>
                </div>
              </Reveal>

              <Reveal delay={120} className="md:col-span-4">
                <Link
                  href={`/packet-teas/${classicProduct.slug}`}
                  className="group block overflow-hidden rounded-lg bg-[#D8EAE9] p-2"
                >
                  <img
                    src={getCardImage(classicProduct)}
                    alt={classicProduct.name}
                    className="h-64 w-full rounded object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
              </Reveal>

              <Reveal direction="right" delay={200} className="flex flex-col items-start md:col-span-4 md:items-end md:text-right">
                <div className="hidden h-16 w-16 flex-col items-center justify-center rounded-full border border-[#D8D2C5] bg-white text-center md:flex">
                  <Leaf className="h-3.5 w-3.5 text-[#13342F]" />
                  <span className="font-mono-label mt-0.5 text-[7px] leading-tight text-[#13342F]">
                    JAGRITEE
                    <br />
                    ORIGIN
                  </span>
                </div>
                <div className="font-mono-label mt-4 text-[10px] tracking-[0.12em] text-[#5C6B67]">
                  BREW PROFILE
                </div>
                <div className="mt-1 text-sm font-medium text-[#13342F]">
                  {classicProduct.brew_profile}
                </div>
                <button
                  onClick={() => handleAdd(classicProduct)}
                  className="mt-4 inline-flex items-center gap-2 rounded bg-[#13342F] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] transition-all hover:bg-[#1B463F] active:scale-95"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>
                    {addedId === classicProduct.id
                      ? "ADDED ✓"
                      : `SHOP NOW · ${formatINR(applyDiscount(classicProduct.price, classicProduct.discount_percent))}`}
                  </span>
                </button>
              </Reveal>
            </div>
          )}

          {goldProduct && (
            <div className="grid items-center gap-8 py-12 md:grid-cols-12">
              <Reveal direction="left" className="md:col-span-4">
                <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
                  PACKET TEA · 02
                </div>
                <Link href={`/packet-teas/${goldProduct.slug}`} className="group block">
                  <h3 className="mt-1.5 font-serif-display text-2xl font-medium group-hover:text-[#994828] transition-colors">
                    {goldProduct.name}
                  </h3>
                </Link>
                <p className="mt-3 text-sm leading-relaxed text-[#4C5C58]">
                  {goldProduct.tasting_notes}
                </p>
                <div className="mt-5 flex items-center gap-3 font-mono-label text-xs">
                  <span className="text-[#5C6B67]">{goldProduct.weight} · SECOND FLUSH</span>
                  <span className="font-semibold text-[#994828]">
                    {formatINR(goldProduct.price)}
                  </span>
                </div>
              </Reveal>

              <Reveal delay={120} className="md:col-span-4">
                <Link
                  href={`/packet-teas/${goldProduct.slug}`}
                  className="group block overflow-hidden rounded-lg bg-[#F3EFE6] p-2"
                >
                  <img
                    src={getCardImage(goldProduct)}
                    alt={goldProduct.name}
                    className="h-64 w-full rounded object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </Link>
              </Reveal>

              <Reveal direction="right" delay={200} className="flex flex-col items-start md:col-span-4 md:items-end md:text-right">
                <div className="hidden h-16 w-16 flex-col items-center justify-center rounded-full border border-[#D8D2C5] bg-white text-center md:flex">
                  <Sun className="h-3.5 w-3.5 text-[#DDA23F]" />
                  <span className="font-mono-label mt-0.5 text-[7px] leading-tight text-[#13342F]">
                    GOLDEN
                    <br />
                    TIPS
                  </span>
                </div>
                <div className="font-mono-label mt-4 text-[10px] tracking-[0.12em] text-[#5C6B67]">
                  BREW PROFILE
                </div>
                <div className="mt-1 text-sm font-medium text-[#13342F]">
                  {goldProduct.brew_profile}
                </div>
                <button
                  onClick={() => handleAdd(goldProduct)}
                  className="mt-4 inline-flex items-center gap-2 rounded bg-[#994828] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] transition-all hover:bg-[#b25531] active:scale-95"
                >
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>
                    {addedId === goldProduct.id
                      ? "ADDED ✓"
                      : `SHOP NOW · ${formatINR(applyDiscount(goldProduct.price, goldProduct.discount_percent))}`}
                  </span>
                </button>
              </Reveal>
            </div>
          )}
        </div>
      </section>

      {/* ASSAM'S MORNING MIST (TERRACOTTA + FOREST GREEN) */}
      <section className="bg-[#994828] text-[#FAF6EE]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-16 sm:px-6 md:grid-cols-12">
          <Reveal direction="left" className="md:col-span-6">
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#FAF6EE]/75">
              {story.about_eyebrow}
            </div>
            <h2 className="mt-2 font-serif-display text-3xl font-semibold sm:text-4xl">
              {story.about_title}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-[#FAF6EE]/90">
              {story.about_description}
            </p>
          </Reveal>
          <Reveal direction="right" delay={120} className="md:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#FAF6EE]/20 shadow-md">
              <img
                src={story.about_image_url}
                alt={story.about_title}
                className="h-60 w-full object-cover"
              />
            </div>
          </Reveal>
        </div>
      </section>

      <section className="bg-[#13342F] text-[#FAF6EE]">
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-4 py-14 sm:px-6 lg:grid-cols-12">
          <Reveal direction="left" className="lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#2B534D]">
              <img
                src={story.pillars_image_url}
                alt="Single-origin Kuwoli packet"
                className="h-56 w-full object-cover"
              />
            </div>
          </Reveal>
          <div className="grid gap-4 sm:grid-cols-3 lg:col-span-7">
            <Reveal delay={0}>
              <div className="h-full rounded-lg border border-[#2B534D] bg-[#163C36] p-5 transition-transform duration-300 hover:-translate-y-1">
                <ShieldCheck className="h-4 w-4 text-[#D8EAE9]" />
                <h3 className="mt-3 font-serif-display text-base font-medium">
                  {story.pillar1_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#FAF6EE]/75">
                  {story.pillar1_desc}
                </p>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-lg border border-[#2B534D] bg-[#163C36] p-5 transition-transform duration-300 hover:-translate-y-1">
                <Lock className="h-4 w-4 text-[#D8EAE9]" />
                <h3 className="mt-3 font-serif-display text-base font-medium">
                  {story.pillar2_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#FAF6EE]/75">
                  {story.pillar2_desc}
                </p>
              </div>
            </Reveal>
            <Reveal delay={240}>
              <div className="h-full rounded-lg border border-[#2B534D] bg-[#163C36] p-5 transition-transform duration-300 hover:-translate-y-1">
                <Truck className="h-4 w-4 text-[#D8EAE9]" />
                <h3 className="mt-3 font-serif-display text-base font-medium">
                  {story.pillar3_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#FAF6EE]/75">
                  {story.pillar3_desc}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* CHECK NEW BLENDS (AMBER BAND) */}
      {seasonalProducts.length > 0 && (
      <section className="bg-[#DDA23F] text-[#13342F]">
        <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <Reveal>
            <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
              <div>
                <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#13342F]/75">
                  {story.seasonal_eyebrow}
                </div>
                <h2 className="mt-1 font-serif-display text-3xl font-semibold sm:text-4xl">
                  {story.seasonal_title}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#13342F]/80">
                  {story.seasonal_tag}
                </div>
                <Link
                  href="/packet-teas"
                  className="inline-flex items-center rounded border border-[#13342F] bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#FAF6EE] transition-colors hover:bg-[#1B463F]"
                >
                  VIEW ALL →
                </Link>
              </div>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-6 md:grid-cols-2">
            {seasonalProducts.map((p, idx) => {
              return (
                <Reveal key={p.id} delay={idx * 150}>
                  <div className="group overflow-hidden rounded-lg border border-[#D8D2C5] bg-white p-5 shadow-sm transition-all duration-300 hover:-translate-y-1 hover:shadow-lg">
                    <Link href={`/packet-teas/${p.slug}`} className="block">
                      <div className="overflow-hidden rounded bg-[#F3EFE6]">
                        <img
                          src={getCardImage(p)}
                          alt={p.name}
                          className="h-60 w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                      <div className="mt-5 flex items-baseline justify-between gap-4">
                        <h3 className="font-serif-display text-xl font-semibold group-hover:text-[#994828] transition-colors">
                          {p.name}
                        </h3>
                        <span className="font-mono-label text-sm font-semibold text-[#994828]">
                          {formatINR(p.price)}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                        {p.tasting_notes}
                      </p>
                    </Link>
                    <div className="mt-5 flex items-center justify-between border-t border-[#E6E0D4] pt-4">
                      <span className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                        {p.weight} PACKET
                      </span>
                      <button
                        onClick={() => handleAdd(p)}
                        className="rounded bg-[#13342F] px-4 py-2 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#FAF6EE] transition-all hover:bg-[#1B463F] active:scale-95"
                      >
                        {addedId === p.id ? "ADDED ✓" : "ADD TO CART"}
                      </button>
                    </div>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>
      )}

      <Footer variant="with-form" />
    </div>
  );
}
