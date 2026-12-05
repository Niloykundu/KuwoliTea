"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { DEFAULT_SITE_CONTENT } from "@/lib/default-content";

interface FooterProps {
  variant?: "with-form" | "compact";
  ctaLabel?: string;
  ctaHref?: string;
  messagePlaceholder?: string;
}

export function Footer({
  variant = "compact",
  ctaLabel = "SHOP PACKET TEAS",
  ctaHref = "/packet-teas",
  messagePlaceholder = "Tell us which Kuwoli Tea packets you'd like to order...",
}: FooterProps) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [brand, setBrand] = useState(DEFAULT_SITE_CONTENT.footer_brand);
  const [siteBrand, setSiteBrand] = useState(DEFAULT_SITE_CONTENT.brand);

  useEffect(() => {
    fetch("/api/content")
      .then((r) => r.json())
      .then((d) => {
        if (d?.content?.footer_brand) setBrand(d.content.footer_brand);
        if (d?.content?.brand) setSiteBrand(d.content.brand);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !message.trim()) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, email, message, source: "footer" }),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
      setName("");
      setEmail("");
      setMessage("");
    } catch {
      setStatus("error");
    }
  };

  return (
    <footer className="bg-[#13342F] text-[#FAF6EE]">
      {variant === "with-form" ? (
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-12">
          <div className="md:col-span-5">
            {siteBrand.logo_url && (
              <img
                src={siteBrand.logo_url}
                alt={siteBrand.name || "Kuwoli"}
                className="mb-3 h-11 w-11 rounded-full border border-[#2B534D] bg-white object-cover"
              />
            )}
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#D8EAE9]/70">
              {brand.eyebrow}
            </div>
            <h2 className="mt-2 font-serif-display text-2xl font-medium sm:text-3xl">
              {brand.headline}
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-[#FAF6EE]/75">
              {brand.address_line}
              <br />
              Wholesale &amp; Tasting Inquiries: {brand.inquiry_email}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 md:col-span-7">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.14em] text-[#D8EAE9]/75">
                  YOUR NAME
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Aarav Sharma"
                  className="w-full rounded border border-[#2B534D] bg-[#0F2A26] px-3.5 py-2.5 text-sm text-[#FAF6EE] placeholder-[#FAF6EE]/35 focus:border-[#DDA23F] focus:outline-none"
                />
              </div>
              <div>
                <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.14em] text-[#D8EAE9]/75">
                  EMAIL ADDRESS
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded border border-[#2B534D] bg-[#0F2A26] px-3.5 py-2.5 text-sm text-[#FAF6EE] placeholder-[#FAF6EE]/35 focus:border-[#DDA23F] focus:outline-none"
                />
              </div>
            </div>
            <div>
              <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.14em] text-[#D8EAE9]/75">
                MESSAGE OR WHOLESALE ORDER
              </label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={messagePlaceholder}
                className="w-full rounded border border-[#2B534D] bg-[#0F2A26] px-3.5 py-2.5 text-sm text-[#FAF6EE] placeholder-[#FAF6EE]/35 focus:border-[#DDA23F] focus:outline-none"
              />
            </div>
            <div className="flex items-center justify-end gap-4">
              {status === "sent" && (
                <span className="font-mono-label text-xs text-[#D8EAE9]">
                  ✓ Inquiry received by Dibrugarh desk
                </span>
              )}
              {status === "error" && (
                <span className="font-mono-label text-xs text-[#DDA23F]">
                  Could not send. Please try again.
                </span>
              )}
              <button
                type="submit"
                disabled={status === "sending"}
                className="rounded bg-[#D8EAE9] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#13342F] transition-colors hover:bg-white disabled:opacity-60"
              >
                {status === "sending" ? "SENDING..." : "SEND MESSAGE"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 px-4 py-12 sm:flex-row sm:items-center sm:px-6">
          <div>
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#D8EAE9]/70">
              JAGRITEE PRODUCTION
            </div>
            <h2 className="mt-1.5 font-serif-display text-2xl font-medium">
              From Assam’s Heart To Your Cup
            </h2>
          </div>
          <Link
            href={ctaHref}
            className="rounded bg-[#D8EAE9] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#13342F] transition-colors hover:bg-white"
          >
            {ctaLabel}
          </Link>
        </div>
      )}

      <div className="border-t border-[#234B45]">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-5 sm:flex-row sm:px-6">
          <div className="font-mono-label text-[11px] text-[#FAF6EE]/60">
            {brand.copyright}
          </div>
          <div className="flex items-center gap-6 font-mono-label text-[11px] tracking-[0.1em] text-[#FAF6EE]/70">
            <Link href="/" className="hover:text-white">
              HOME
            </Link>
            <Link href="/packet-teas" className="hover:text-white">
              PACKET TEAS
            </Link>
            <Link href="/our-estate" className="hover:text-white">
              OUR ESTATE
            </Link>
            <Link href="/contact" className="hover:text-white">
              CONTACT
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
