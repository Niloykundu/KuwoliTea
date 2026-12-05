"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { DEFAULT_SITE_CONTENT } from "@/lib/default-content";

export default function OurEstatePage() {
  const [content, setContent] = useState(DEFAULT_SITE_CONTENT.estate_page);

  useEffect(() => {
    fetch("/api/content")
      .then((r) => r.json())
      .then((d) => {
        if (d?.content?.estate_page) setContent(d.content.estate_page);
      })
      .catch(() => {});
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      <Header />

      {/* Estate Hero */}
      <section className="bg-[#13342F] text-[#FAF6EE]">
        <div className="mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 sm:px-6 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full bg-[#D8EAE9] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.12em] text-[#13342F]">
                {content.hero_tag}
              </span>
              <span className="font-mono-label text-[10px] tracking-[0.14em] text-[#FAF6EE]/70">
                {content.hero_origin}
              </span>
            </div>

            <h1 className="mt-5 font-serif-display text-4xl font-semibold sm:text-5xl">
              {content.hero_title}
            </h1>
            <p className="mt-4 text-sm leading-relaxed text-[#FAF6EE]/80 sm:text-base">
              {content.hero_description}
            </p>

            <div className="mt-7 flex flex-wrap gap-3">
              <Link
                href="/packet-teas"
                className="rounded bg-[#DDA23F] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#13342F] transition-colors hover:bg-[#e8b154]"
              >
                SHOP PACKET TEAS
              </Link>
              <a
                href="#harvest-process"
                className="rounded border border-[#34615A] px-5 py-2.5 font-mono-label text-xs tracking-[0.1em] text-[#FAF6EE] transition-colors hover:bg-[#1B463F]"
              >
                HARVEST PROCESS
              </a>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#2B534D]">
              <img
                src={content.hero_image_url}
                alt={content.hero_title}
                className="h-72 w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      {/* Golden 4-Stat Bar */}
      <section className="bg-[#DDA23F] text-[#13342F]">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-8 sm:px-6 md:grid-cols-4">
          <Reveal delay={0}>
            <div className="font-serif-display text-3xl font-semibold">{content.stat1_value}</div>
            <div className="font-mono-label mt-1 text-[10px] tracking-[0.12em] text-[#13342F]/80">
              {content.stat1_label}
            </div>
          </Reveal>
          <Reveal delay={100}>
            <div className="font-serif-display text-3xl font-semibold">{content.stat2_value}</div>
            <div className="font-mono-label mt-1 text-[10px] tracking-[0.12em] text-[#13342F]/80">
              {content.stat2_label}
            </div>
          </Reveal>
          <Reveal delay={200}>
            <div className="font-serif-display text-3xl font-semibold">{content.stat3_value}</div>
            <div className="font-mono-label mt-1 text-[10px] tracking-[0.12em] text-[#13342F]/80">
              {content.stat3_label}
            </div>
          </Reveal>
          <Reveal delay={300}>
            <div className="font-serif-display text-3xl font-semibold">{content.stat4_value}</div>
            <div className="font-mono-label mt-1 text-[10px] tracking-[0.12em] text-[#13342F]/80">
              {content.stat4_label}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Harvest Process Alternating Stories */}
      <section id="harvest-process" className="mx-auto max-w-6xl space-y-16 px-4 py-16 sm:px-6">
        <div className="grid items-center gap-10 md:grid-cols-12">
          <Reveal direction="left" className="md:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#D8D2C5] bg-[#F3EFE6]">
              <img
                src={content.story1_image_url}
                alt={content.story1_title}
                className="h-64 w-full object-cover"
              />
            </div>
          </Reveal>
          <Reveal direction="right" delay={120} className="md:col-span-6">
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              {content.story1_eyebrow}
            </div>
            <h2 className="mt-2 font-serif-display text-3xl font-semibold">
              {content.story1_title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4C5C58]">
              {content.story1_body}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#D8EAE9] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#13342F]">
                HAND-SELECTED
              </span>
              <span className="rounded-full bg-[#EFECE3] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#4C5C58]">
                ZERO MECHANICAL SHEAR
              </span>
            </div>
          </Reveal>
        </div>

        <div className="grid items-center gap-10 md:grid-cols-12">
          <Reveal direction="left" className="order-2 md:order-1 md:col-span-6">
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              {content.story2_eyebrow}
            </div>
            <h2 className="mt-2 font-serif-display text-3xl font-semibold">
              {content.story2_title}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#4C5C58]">
              {content.story2_body}
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#D8EAE9] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#13342F]">
                GABLE-TOP KRAFT
              </span>
              <span className="rounded-full bg-[#EFECE3] px-3 py-1 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#4C5C58]">
                LOT TRACEABLE
              </span>
            </div>
          </Reveal>
          <Reveal direction="right" delay={120} className="order-1 md:order-2 md:col-span-6">
            <div className="overflow-hidden rounded-lg border border-[#D8D2C5] bg-[#F3EFE6]">
              <img
                src={content.story2_image_url}
                alt={content.story2_title}
                className="h-64 w-full object-cover"
              />
            </div>
          </Reveal>
        </div>
      </section>

      {/* Harvest Calendar */}
      <section className="bg-[#D8EAE9] text-[#13342F]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal>
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
              <div>
                <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#994828]">
                  {content.calendar_eyebrow}
                </div>
                <h2 className="mt-1 font-serif-display text-2xl font-semibold sm:text-3xl">
                  {content.calendar_title}
                </h2>
              </div>
              <Link
                href="/packet-teas"
                className="inline-flex items-center rounded bg-[#13342F] px-5 py-2.5 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F]"
              >
                BROWSE ALL PACKETS
              </Link>
            </div>
          </Reveal>

          <div className="mt-8 grid gap-5 md:grid-cols-3">
            <Reveal delay={0}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                  {content.flush1_dates}
                </div>
                <h3 className="mt-2 font-serif-display text-xl font-medium">
                  {content.flush1_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  {content.flush1_desc}
                </p>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                  {content.flush2_dates}
                </div>
                <h3 className="mt-2 font-serif-display text-xl font-medium">
                  {content.flush2_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  {content.flush2_desc}
                </p>
              </div>
            </Reveal>
            <Reveal delay={240}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#994828]">
                  {content.flush3_dates}
                </div>
                <h3 className="mt-2 font-serif-display text-xl font-medium">
                  {content.flush3_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  {content.flush3_desc}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Footer
        variant="with-form"
        messagePlaceholder="Ask about estate tours, harvest lots, or wholesale packet orders..."
      />
    </div>
  );
}
