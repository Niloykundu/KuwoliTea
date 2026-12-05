"use client";

import React, { useEffect, useState } from "react";
import { Clock, Mail, MapPin, Phone, Send } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Reveal } from "@/components/Reveal";
import { DEFAULT_SITE_CONTENT } from "@/lib/default-content";

export default function ContactPage() {
  const [content, setContent] = useState(DEFAULT_SITE_CONTENT.contact_page);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState("Packet Tea Order");
  const [estimatedQuantity, setEstimatedQuantity] = useState("");
  const [message, setMessage] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    fetch("/api/content")
      .then((r) => r.json())
      .then((d) => {
        if (d?.content?.contact_page) setContent(d.content.contact_page);
      })
      .catch(() => {});
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email,
          topic,
          estimated_quantity: estimatedQuantity,
          message,
          source: "contact",
        }),
      });
      if (!res.ok) throw new Error();
      setStatus("sent");
      setName("");
      setEmail("");
      setEstimatedQuantity("");
      setMessage("");
    } catch {
      setStatus("error");
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF6EE]">
      <Header />

      {/* Hero Band */}
      <section className="bg-[#13342F] text-[#FAF6EE]">
        <div className="mx-auto flex max-w-6xl flex-col justify-between gap-6 px-4 py-12 sm:flex-row sm:items-end sm:px-6">
          <div>
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#DDA23F]">
              {content.hero_eyebrow}
            </div>
            <h1 className="mt-2 font-serif-display text-4xl font-semibold sm:text-5xl">
              {content.hero_title}
            </h1>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-[#FAF6EE]/80">
              {content.hero_description}
            </p>
          </div>
          <div className="inline-flex items-center gap-3 rounded border border-[#2B534D] bg-[#163C36] px-4 py-3">
            <Clock className="h-4 w-4 text-[#DDA23F]" />
            <div>
              <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#FAF6EE]/65">
                {content.hours_label}
              </div>
              <div className="text-xs font-medium">
                {content.hours_value}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto w-full max-w-6xl flex-1 px-4 py-14 sm:px-6">
        <div className="grid gap-8 lg:grid-cols-12">
          {/* Left Column */}
          <Reveal direction="left" className="space-y-6 lg:col-span-5">
            <div className="overflow-hidden rounded-lg border border-[#D8D2C5] bg-[#F3EFE6]">
              <img
                src={content.estate_image_url}
                alt="Dibrugarh Tea Estate"
                className="h-56 w-full object-cover"
              />
            </div>

            <div className="divide-y divide-[#E6E0D4] rounded-lg border border-[#D8D2C5] bg-white p-6">
              <div className="flex items-start gap-3 pb-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#994828]" />
                <div>
                  <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    ESTATE &amp; PACKING HOUSE
                  </div>
                  <div className="mt-1 text-sm text-[#13342F]">
                    {content.address}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 py-4">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#994828]" />
                <div>
                  <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    DIRECT EMAIL
                  </div>
                  <div className="mt-1 text-sm text-[#13342F]">
                    {content.email}
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 pt-4">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-[#994828]" />
                <div>
                  <div className="font-mono-label text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    WHOLESALE DESK
                  </div>
                  <div className="mt-1 text-sm text-[#13342F]">
                    {content.phone}
                  </div>
                </div>
              </div>
            </div>
          </Reveal>

          {/* Right Column Form */}
          <Reveal direction="right" delay={120} className="rounded-lg border border-[#D8D2C5] bg-white p-6 sm:p-8 lg:col-span-7">
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#994828]">
              WRITE TO JAGRITEE
            </div>
            <h2 className="mt-1.5 border-b border-[#E6E0D4] pb-4 font-serif-display text-2xl font-semibold">
              Send an Inquiry
            </h2>

            <form onSubmit={handleSubmit} className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    FULL NAME
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Aarav Sharma"
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3.5 py-2.5 text-sm text-[#13342F] focus:border-[#13342F] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    EMAIL ADDRESS
                  </label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3.5 py-2.5 text-sm text-[#13342F] focus:border-[#13342F] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    TOPIC
                  </label>
                  <select
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3.5 py-2.5 text-sm text-[#13342F] focus:border-[#13342F] focus:outline-none"
                  >
                    <option>Packet Tea Order</option>
                    <option>Café &amp; Hospitality Wholesale</option>
                    <option>Private Estate Tasting</option>
                    <option>Corporate Gift Sets</option>
                  </select>
                </div>
                <div>
                  <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.12em] text-[#5C6B67]">
                    ESTIMATED QUANTITY
                  </label>
                  <input
                    type="text"
                    value={estimatedQuantity}
                    onChange={(e) => setEstimatedQuantity(e.target.value)}
                    placeholder="e.g. 12 × 250g packets"
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3.5 py-2.5 text-sm text-[#13342F] focus:border-[#13342F] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="font-mono-label mb-1.5 block text-[10px] tracking-[0.12em] text-[#5C6B67]">
                  MESSAGE
                </label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Share which Kuwoli Tea blends you're interested in or any shipping notes..."
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3.5 py-2.5 text-sm text-[#13342F] focus:border-[#13342F] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-4">
                {status === "sent" && (
                  <span className="font-mono-label text-xs text-[#13342F]">
                    ✓ Inquiry sent! Our Dibrugarh team will reply shortly.
                  </span>
                )}
                {status === "error" && (
                  <span className="font-mono-label text-xs text-[#994828]">
                    Failed to send inquiry.
                  </span>
                )}
                <button
                  type="submit"
                  disabled={status === "sending"}
                  className="inline-flex items-center gap-2 rounded bg-[#13342F] px-5 py-2.5 font-mono-label text-xs font-semibold tracking-[0.1em] text-[#FAF6EE] transition-colors hover:bg-[#1B463F] disabled:opacity-60"
                >
                  <Send className="h-3.5 w-3.5" />
                  <span>{status === "sending" ? "SENDING..." : "SEND INQUIRY"}</span>
                </button>
              </div>
            </form>
          </Reveal>
        </div>
      </section>

      {/* Quick Answers */}
      <section className="bg-[#D8EAE9] text-[#13342F]">
        <div className="mx-auto max-w-6xl px-4 py-14 sm:px-6">
          <Reveal>
            <div className="font-mono-label text-[11px] tracking-[0.14em] text-[#994828]">
              QUICK ANSWERS
            </div>
            <h2 className="mt-1 font-serif-display text-2xl font-semibold sm:text-3xl">
              Orders, Wholesale &amp; Visits
            </h2>
          </Reveal>

          <div className="mt-7 grid gap-5 md:grid-cols-3">
            <Reveal delay={0}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <h3 className="font-serif-display text-lg font-medium">
                  {content.faq1_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  {content.faq1_desc}
                </p>
              </div>
            </Reveal>
            <Reveal delay={120}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <h3 className="font-serif-display text-lg font-medium">
                  {content.faq2_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  {content.faq2_desc}
                </p>
              </div>
            </Reveal>
            <Reveal delay={240}>
              <div className="h-full rounded-lg border border-[#C3D9D8] bg-white p-6 transition-transform duration-300 hover:-translate-y-1">
                <h3 className="font-serif-display text-lg font-medium">
                  {content.faq3_title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                  {content.faq3_desc}
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Footer variant="compact" ctaLabel="SHOP PACKET TEAS" ctaHref="/packet-teas" />
    </div>
  );
}
