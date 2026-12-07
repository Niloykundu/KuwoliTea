"use client";

import React, { useEffect, useState } from "react";
import { Check, Plus, Save, Trash2, Upload } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";
import { DEFAULT_SITE_CONTENT, SiteContent } from "@/lib/default-content";

interface HeroSlide {
  id: number;
  sort_order: number;
  slide_tag: string;
  origin_tag: string;
  title: string;
  description: string;
  sku: string;
  batch_label: string;
  image_url: string;
  tab_label: string;
}

interface Inquiry {
  id: number;
  name: string;
  email: string;
  topic: string;
  estimated_quantity: string;
  message: string;
  source: string;
  created_at: string;
}

type TabKey = "slides" | "home" | "estate" | "contact" | "inquiries";

export default function AdminContentPage() {
  const [tab, setTab] = useState<TabKey>("slides");
  const [slides, setSlides] = useState<HeroSlide[]>([]);
  const [content, setContent] = useState<SiteContent>(DEFAULT_SITE_CONTENT);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [uploadingField, setUploadingField] = useState<string | null>(null);
  const [showNewSlideForm, setShowNewSlideForm] = useState(false);
  const [newSlide, setNewSlide] = useState({
    slide_tag: "",
    origin_tag: "UPPER ASSAM",
    title: "",
    description: "",
    sku: "KW-TEA-250",
    batch_label: "250g · 100% Assam",
    image_url: "/api/uploads/packets/kuwoli-tea-packet.jpg",
    tab_label: "",
  });

  useEffect(() => {
    fetch("/api/slides")
      .then((r) => r.json())
      .then((d) => {
        if (d?.slides) setSlides(d.slides);
      });
    fetch("/api/content")
      .then((r) => r.json())
      .then((d) => {
        if (d?.content) setContent(d.content);
      });
    fetch("/api/inquiries")
      .then((r) => r.json())
      .then((d) => {
        if (d?.inquiries) setInquiries(d.inquiries);
      });
  }, []);

  const flashSaved = (label: string) => {
    setSavedMsg(label);
    setTimeout(() => setSavedMsg(null), 2500);
  };

  const uploadToNeon = async (file: File, fieldId: string, onUrl: (url: string) => void) => {
    setUploadingField(fieldId);
    try {
      const formData = new FormData();
      formData.append("file", file);
      const res = await fetch("/api/uploads", { method: "POST", body: formData });
      const data = await res.json();
      if (res.ok && data.url) {
        onUrl(data.url);
      }
    } finally {
      setUploadingField(null);
    }
  };

  const openNewSlideForm = () => {
    const nextNum = slides.length + 1;
    setNewSlide({
      slide_tag: `SLIDE 0${nextNum} · FEATURED`,
      origin_tag: "UPPER ASSAM",
      title: "",
      description: "",
      sku: "KW-TEA-250",
      batch_label: "250g · 100% Assam",
      image_url: "/api/uploads/packets/kuwoli-tea-packet.jpg",
      tab_label: `Slide 0${nextNum}`,
    });
    setShowNewSlideForm(true);
  };

  const createSlide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSlide.title.trim()) return;
    setSavingKey("add-slide");
    try {
      const res = await fetch("/api/slides", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSlide),
      });
      const data = await res.json();
      if (res.ok && data?.slide) {
        setSlides((prev) => [...prev, data.slide]);
        setShowNewSlideForm(false);
        flashSaved(`Added "${data.slide.title}"`);
      }
    } finally {
      setSavingKey(null);
    }
  };

  const deleteSlide = async (id: number, title: string) => {
    if (!confirm(`Delete slide "${title}"?`)) return;
    setSavingKey(`del-${id}`);
    try {
      const res = await fetch(`/api/slides?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setSlides((prev) => prev.filter((s) => s.id !== id));
        flashSaved("Deleted slide");
      }
    } finally {
      setSavingKey(null);
    }
  };

  const saveSlide = async (slide: HeroSlide) => {
    setSavingKey(`slide-${slide.id}`);
    try {
      const res = await fetch("/api/slides", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(slide),
      });
      if (res.ok) flashSaved(`Saved "${slide.title}"`);
    } finally {
      setSavingKey(null);
    }
  };

  const saveSection = async (key: keyof SiteContent, label: string) => {
    setSavingKey(key);
    try {
      const res = await fetch("/api/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value: content[key] }),
      });
      if (res.ok) flashSaved(`Saved ${label}`);
    } finally {
      setSavingKey(null);
    }
  };

  const updateField = <K extends keyof SiteContent>(
    section: K,
    field: keyof SiteContent[K],
    val: string
  ) => {
    setContent((prev) => ({
      ...prev,
      [section]: {
        ...prev[section],
        [field]: val,
      },
    }));
  };

  const renderImagePicker = (
    fieldId: string,
    label: string,
    value: string,
    onChange: (url: string) => void,
    recommendedSize?: string
  ) => (
    <div>
      <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
        <label className="font-mono-label block text-[10px] text-[#5C6B67]">
          {label}
        </label>
        {recommendedSize && (
          <span className="font-mono-label text-[10px] text-[#994828]">
            {recommendedSize}
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        {value ? (
          <img
            src={value}
            alt={label}
            className="h-14 w-20 rounded border border-[#D8D2C5] bg-[#F3EFE6] object-cover"
          />
        ) : (
          <div className="flex h-14 w-20 items-center justify-center rounded border border-dashed border-[#D8D2C5] bg-[#FAF6EE] font-mono-label text-[9px] text-[#5C6B67]">
            NONE
          </div>
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://... or /api/uploads/..."
          className="flex-1 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 font-mono-label text-[11px]"
        />
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded border border-[#13342F] bg-white px-3 py-2 font-mono-label text-[10px] font-semibold text-[#13342F] hover:bg-[#13342F] hover:text-white">
          <Upload className="h-3.5 w-3.5" />
          <span>{uploadingField === fieldId ? "UPLOADING..." : "UPLOAD"}</span>
          <input
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) uploadToNeon(f, fieldId, onChange);
            }}
          />
        </label>
      </div>
    </div>
  );

  return (
    <AdminGuard>
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
              STOREFRONT CMS · NEON POSTGRES &amp; STORAGE
            </div>
            <h1 className="mt-0.5 font-serif-display text-2xl font-semibold">
              Site Content &amp; Media
            </h1>
          </div>
          {savedMsg && (
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D8EAE9] px-3.5 py-1.5 font-mono-label text-[11px] font-semibold text-[#13342F]">
              <Check className="h-3.5 w-3.5" />
              <span>{savedMsg}</span>
            </div>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          {(
            [
              { id: "slides", label: "HERO SLIDES" },
              { id: "home", label: "BRAND, HOME & FOOTER" },
              { id: "estate", label: "OUR ESTATE" },
              { id: "contact", label: "CONTACT & FAQ" },
              { id: "inquiries", label: `INQUIRIES (${inquiries.length})` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`rounded-full px-4 py-1.5 font-mono-label text-[10px] tracking-[0.08em] ${
                tab === t.id
                  ? "bg-[#13342F] text-white"
                  : "border border-[#D8D2C5] bg-[#FAF6EE] text-[#4C5C58] hover:border-[#13342F]"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6 p-6">
        {tab === "slides" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#D8D2C5] bg-white px-5 py-4">
              <div>
                <div className="font-serif-display text-base font-semibold">
                  Homepage Hero Carousel ({slides.length} Slide{slides.length === 1 ? "" : "s"})
                </div>
                <p className="text-xs text-[#5C6B67]">
                  Add, edit, or remove slides shown in the homepage hero banner.
                </p>
              </div>
              <button
                type="button"
                onClick={() => (showNewSlideForm ? setShowNewSlideForm(false) : openNewSlideForm())}
                className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#FAF6EE] hover:bg-[#1B463F]"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>{showNewSlideForm ? "CLOSE FORM" : "ADD HERO SLIDE"}</span>
              </button>
            </div>

            {showNewSlideForm && (
              <form
                onSubmit={createSlide}
                className="rounded-lg border-2 border-[#13342F] bg-white p-6 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                  <h2 className="font-serif-display text-lg font-semibold text-[#13342F]">
                    New Hero Slide Details
                  </h2>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setShowNewSlideForm(false)}
                      className="rounded border border-[#D8D2C5] px-3 py-1.5 font-mono-label text-[10px] text-[#5C6B67] hover:border-[#13342F]"
                    >
                      CANCEL
                    </button>
                    <button
                      type="submit"
                      disabled={savingKey === "add-slide"}
                      className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-1.5 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F] disabled:opacity-50"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>{savingKey === "add-slide" ? "CREATING..." : "CREATE SLIDE"}</span>
                    </button>
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      SLIDE TITLE *
                    </label>
                    <input
                      type="text"
                      required
                      placeholder="e.g. Kuwoli Trial Pack"
                      value={newSlide.title}
                      onChange={(e) => setNewSlide((p) => ({ ...p, title: e.target.value }))}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      TAB LABEL
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Trial Pack"
                      value={newSlide.tab_label}
                      onChange={(e) => setNewSlide((p) => ({ ...p, tab_label: e.target.value }))}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      SLIDE TAG
                    </label>
                    <input
                      type="text"
                      value={newSlide.slide_tag}
                      onChange={(e) => setNewSlide((p) => ({ ...p, slide_tag: e.target.value }))}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      ORIGIN TAG
                    </label>
                    <input
                      type="text"
                      value={newSlide.origin_tag}
                      onChange={(e) => setNewSlide((p) => ({ ...p, origin_tag: e.target.value }))}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      BATCH LABEL
                    </label>
                    <input
                      type="text"
                      value={newSlide.batch_label}
                      onChange={(e) => setNewSlide((p) => ({ ...p, batch_label: e.target.value }))}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      LINKED PRODUCT SKU
                    </label>
                    <input
                      type="text"
                      value={newSlide.sku}
                      onChange={(e) => setNewSlide((p) => ({ ...p, sku: e.target.value }))}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 font-mono-label text-xs"
                    />
                  </div>
                </div>

                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    DESCRIPTION
                  </label>
                  <textarea
                    rows={2}
                    placeholder="Short description shown on the hero slide..."
                    value={newSlide.description}
                    onChange={(e) => setNewSlide((p) => ({ ...p, description: e.target.value }))}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2.5 text-xs"
                  />
                </div>

                {renderImagePicker(
                  "new-slide-img",
                  "SLIDE IMAGE",
                  newSlide.image_url,
                  (url) => setNewSlide((p) => ({ ...p, image_url: url })),
                  "Recommended: 1200 × 900 px (4:3 landscape, JPG/PNG/WebP)"
                )}
              </form>
            )}

            {slides.map((s, idx) => (
              <Reveal key={s.id} delay={idx * 80}>
                <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E6E0D4] pb-3">
                    <h2 className="font-serif-display text-lg font-semibold">
                      Slide 0{idx + 1}: {s.title}
                    </h2>
                    <div className="flex items-center gap-2">
                      {slides.length > 1 && (
                        <button
                          type="button"
                          onClick={() => deleteSlide(s.id, s.title)}
                          disabled={savingKey === `del-${s.id}`}
                          className="inline-flex items-center gap-1 rounded border border-[#994828]/40 bg-white px-3 py-2 font-mono-label text-[10px] font-semibold text-[#994828] hover:bg-[#994828] hover:text-white disabled:opacity-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>DELETE</span>
                        </button>
                      )}
                      <button
                        onClick={() => saveSlide(s)}
                        disabled={savingKey === `slide-${s.id}`}
                        className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F]"
                      >
                        <Save className="h-3.5 w-3.5" />
                        <span>
                          {savingKey === `slide-${s.id}` ? "SAVING..." : "SAVE SLIDE"}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        SLIDE TITLE
                      </label>
                      <input
                        type="text"
                        value={s.title}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((x) =>
                              x.id === s.id ? { ...x, title: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        SLIDE TAG
                      </label>
                      <input
                        type="text"
                        value={s.slide_tag}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((x) =>
                              x.id === s.id ? { ...x, slide_tag: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        ORIGIN TAG
                      </label>
                      <input
                        type="text"
                        value={s.origin_tag}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((x) =>
                              x.id === s.id ? { ...x, origin_tag: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        LINKED PRODUCT SKU
                      </label>
                      <input
                        type="text"
                        value={s.sku}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((x) =>
                              x.id === s.id ? { ...x, sku: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 font-mono-label text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        BATCH LABEL
                      </label>
                      <input
                        type="text"
                        value={s.batch_label}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((x) =>
                              x.id === s.id ? { ...x, batch_label: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        BOTTOM TAB LABEL
                      </label>
                      <input
                        type="text"
                        value={s.tab_label}
                        onChange={(e) =>
                          setSlides((prev) =>
                            prev.map((x) =>
                              x.id === s.id ? { ...x, tab_label: e.target.value } : x
                            )
                          )
                        }
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                  </div>

                  <div className="mt-4">
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      DESCRIPTION
                    </label>
                    <textarea
                      rows={2}
                      value={s.description}
                      onChange={(e) =>
                        setSlides((prev) =>
                          prev.map((x) =>
                            x.id === s.id ? { ...x, description: e.target.value } : x
                          )
                        )
                      }
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2.5 text-xs"
                    />
                  </div>

                  <div className="mt-4">
                    {renderImagePicker(
                      `slide-img-${s.id}`,
                      "SLIDE IMAGE",
                      s.image_url,
                      (url) =>
                        setSlides((prev) =>
                          prev.map((x) =>
                            x.id === s.id ? { ...x, image_url: url } : x
                          )
                        ),
                      "Recommended: 1200 × 900 px (4:3 landscape, JPG/PNG/WebP)"
                    )}
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        )}

        {tab === "home" && (
          <div className="space-y-6">
            <Reveal>
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                  <div>
                    <h2 className="font-serif-display text-lg font-semibold">
                      Website Logo &amp; Brand Identity
                    </h2>
                    <p className="mt-0.5 text-xs text-[#5C6B67]">
                      Displayed in the top navigation bar and footer across the store.
                    </p>
                  </div>
                  <button
                    onClick={() => saveSection("brand", "Brand & Logo")}
                    disabled={savingKey === "brand"}
                    className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingKey === "brand" ? "SAVING..." : "SAVE BRAND & LOGO"}</span>
                  </button>
                </div>

                <div className="mt-4 space-y-4">
                  {renderImagePicker(
                    "site-brand-logo",
                    "WEBSITE LOGO IMAGE",
                    content.brand?.logo_url || "",
                    (url) => updateField("brand", "logo_url", url),
                    "Recommended: 256 × 256 px (1:1 square, PNG/SVG/WebP)"
                  )}
                  {content.brand?.logo_url && (
                    <button
                      type="button"
                      onClick={() => updateField("brand", "logo_url", "")}
                      className="font-mono-label text-[10px] text-[#994828] hover:underline"
                    >
                      REMOVE CUSTOM LOGO (USE DEFAULT LEAF ICON)
                    </button>
                  )}
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        BRAND NAME
                      </label>
                      <input
                        type="text"
                        value={content.brand?.name || ""}
                        onChange={(e) => updateField("brand", "name", e.target.value)}
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        BRAND TAGLINE
                      </label>
                      <input
                        type="text"
                        value={content.brand?.tagline || ""}
                        onChange={(e) => updateField("brand", "tagline", e.target.value)}
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal>
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                  <h2 className="font-serif-display text-lg font-semibold">
                    Home Story, Pillars &amp; Seasonal Section
                  </h2>
                  <button
                    onClick={() => saveSection("home_story", "Home Story")}
                    disabled={savingKey === "home_story"}
                    className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingKey === "home_story" ? "SAVING..." : "SAVE HOME STORY"}</span>
                  </button>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PACKETS HEADING
                    </label>
                    <input
                      type="text"
                      value={content.home_story.packets_title}
                      onChange={(e) => updateField("home_story", "packets_title", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      ABOUT TITLE
                    </label>
                    <input
                      type="text"
                      value={content.home_story.about_title}
                      onChange={(e) => updateField("home_story", "about_title", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                </div>

                <div className="mt-4">
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    PACKETS SUBTITLE
                  </label>
                  <input
                    type="text"
                    value={content.home_story.packets_subtitle}
                    onChange={(e) => updateField("home_story", "packets_subtitle", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>

                <div className="mt-4">
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    ABOUT DESCRIPTION
                  </label>
                  <textarea
                    rows={3}
                    value={content.home_story.about_description}
                    onChange={(e) => updateField("home_story", "about_description", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2.5 text-xs"
                  />
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {renderImagePicker(
                    "home-about-img",
                    "ABOUT SECTION IMAGE",
                    content.home_story.about_image_url,
                    (url) => updateField("home_story", "about_image_url", url),
                    "Recommended: 1400 × 900 px (3:2 landscape, JPG/PNG/WebP)"
                  )}
                  {renderImagePicker(
                    "home-pillars-img",
                    "PILLARS SECTION IMAGE",
                    content.home_story.pillars_image_url,
                    (url) => updateField("home_story", "pillars_image_url", url),
                    "Recommended: 1000 × 1000 px (1:1 square, JPG/PNG/WebP)"
                  )}
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-3">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PILLAR 1 TITLE
                    </label>
                    <input
                      type="text"
                      value={content.home_story.pillar1_title}
                      onChange={(e) => updateField("home_story", "pillar1_title", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={content.home_story.pillar1_desc}
                      onChange={(e) => updateField("home_story", "pillar1_desc", e.target.value)}
                      className="mt-2 w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PILLAR 2 TITLE
                    </label>
                    <input
                      type="text"
                      value={content.home_story.pillar2_title}
                      onChange={(e) => updateField("home_story", "pillar2_title", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={content.home_story.pillar2_desc}
                      onChange={(e) => updateField("home_story", "pillar2_desc", e.target.value)}
                      className="mt-2 w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PILLAR 3 TITLE
                    </label>
                    <input
                      type="text"
                      value={content.home_story.pillar3_title}
                      onChange={(e) => updateField("home_story", "pillar3_title", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                    <textarea
                      rows={2}
                      value={content.home_story.pillar3_desc}
                      onChange={(e) => updateField("home_story", "pillar3_desc", e.target.value)}
                      className="mt-2 w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2 text-xs"
                    />
                  </div>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      SEASONAL SECTION TITLE
                    </label>
                    <input
                      type="text"
                      value={content.home_story.seasonal_title}
                      onChange={(e) => updateField("home_story", "seasonal_title", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      SEASONAL HARVEST TAG
                    </label>
                    <input
                      type="text"
                      value={content.home_story.seasonal_tag}
                      onChange={(e) => updateField("home_story", "seasonal_tag", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={100}>
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                  <h2 className="font-serif-display text-lg font-semibold">
                    Footer Branding &amp; Legal
                  </h2>
                  <button
                    onClick={() => saveSection("footer_brand", "Footer Branding")}
                    disabled={savingKey === "footer_brand"}
                    className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F]"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>{savingKey === "footer_brand" ? "SAVING..." : "SAVE FOOTER"}</span>
                  </button>
                </div>

                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      HEADLINE
                    </label>
                    <input
                      type="text"
                      value={content.footer_brand.headline}
                      onChange={(e) => updateField("footer_brand", "headline", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      INQUIRY EMAIL
                    </label>
                    <input
                      type="text"
                      value={content.footer_brand.inquiry_email}
                      onChange={(e) => updateField("footer_brand", "inquiry_email", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      ADDRESS LINE
                    </label>
                    <input
                      type="text"
                      value={content.footer_brand.address_line}
                      onChange={(e) => updateField("footer_brand", "address_line", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      COPYRIGHT
                    </label>
                    <input
                      type="text"
                      value={content.footer_brand.copyright}
                      onChange={(e) => updateField("footer_brand", "copyright", e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
              </div>
            </Reveal>
          </div>
        )}

        {tab === "estate" && (
          <Reveal>
            <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                <h2 className="font-serif-display text-lg font-semibold">
                  Our Estate Page Content &amp; Photos
                </h2>
                <button
                  onClick={() => saveSection("estate_page", "Our Estate")}
                  disabled={savingKey === "estate_page"}
                  className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F]"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingKey === "estate_page" ? "SAVING..." : "SAVE ESTATE PAGE"}</span>
                </button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    HERO TITLE
                  </label>
                  <input
                    type="text"
                    value={content.estate_page.hero_title}
                    onChange={(e) => updateField("estate_page", "hero_title", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    HERO ORIGIN TAG
                  </label>
                  <input
                    type="text"
                    value={content.estate_page.hero_origin}
                    onChange={(e) => updateField("estate_page", "hero_origin", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                  HERO DESCRIPTION
                </label>
                <textarea
                  rows={2}
                  value={content.estate_page.hero_description}
                  onChange={(e) => updateField("estate_page", "hero_description", e.target.value)}
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2.5 text-xs"
                />
              </div>

              <div className="mt-4">
                {renderImagePicker(
                  "estate-hero-img",
                  "ESTATE HERO IMAGE",
                  content.estate_page.hero_image_url,
                  (url) => updateField("estate_page", "hero_image_url", url),
                  "Recommended: 1600 × 900 px (16:9 wide landscape, JPG/PNG/WebP)"
                )}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-4">
                {([1, 2, 3, 4] as const).map((n) => (
                  <div key={n} className="rounded border border-[#E6E0D4] bg-[#FAF6EE] p-3">
                    <label className="font-mono-label block text-[10px] text-[#5C6B67]">
                      STAT {n}
                    </label>
                    <input
                      type="text"
                      value={content.estate_page[`stat${n}_value`]}
                      onChange={(e) =>
                        updateField("estate_page", `stat${n}_value`, e.target.value)
                      }
                      className="mt-1 w-full rounded border border-[#D8D2C5] bg-white px-2 py-1 text-xs font-semibold"
                    />
                    <input
                      type="text"
                      value={content.estate_page[`stat${n}_label`]}
                      onChange={(e) =>
                        updateField("estate_page", `stat${n}_label`, e.target.value)
                      }
                      className="mt-1.5 w-full rounded border border-[#D8D2C5] bg-white px-2 py-1 font-mono-label text-[10px]"
                    />
                  </div>
                ))}
              </div>

              <div className="mt-5 grid gap-6 sm:grid-cols-2">
                <div className="space-y-3 rounded border border-[#E6E0D4] p-4">
                  <input
                    type="text"
                    value={content.estate_page.story1_title}
                    onChange={(e) => updateField("estate_page", "story1_title", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs font-semibold"
                  />
                  <textarea
                    rows={3}
                    value={content.estate_page.story1_body}
                    onChange={(e) => updateField("estate_page", "story1_body", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2 text-xs"
                  />
                  {renderImagePicker(
                    "estate-story1-img",
                    "STORY 1 IMAGE",
                    content.estate_page.story1_image_url,
                    (url) => updateField("estate_page", "story1_image_url", url),
                    "Recommended: 1200 × 900 px (4:3 landscape, JPG/PNG/WebP)"
                  )}
                </div>

                <div className="space-y-3 rounded border border-[#E6E0D4] p-4">
                  <input
                    type="text"
                    value={content.estate_page.story2_title}
                    onChange={(e) => updateField("estate_page", "story2_title", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs font-semibold"
                  />
                  <textarea
                    rows={3}
                    value={content.estate_page.story2_body}
                    onChange={(e) => updateField("estate_page", "story2_body", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-2 text-xs"
                  />
                  {renderImagePicker(
                    "estate-story2-img",
                    "STORY 2 IMAGE",
                    content.estate_page.story2_image_url,
                    (url) => updateField("estate_page", "story2_image_url", url),
                    "Recommended: 1200 × 900 px (4:3 landscape, JPG/PNG/WebP)"
                  )}
                </div>
              </div>
            </div>
          </Reveal>
        )}

        {tab === "contact" && (
          <Reveal>
            <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
              <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                <h2 className="font-serif-display text-lg font-semibold">
                  Contact Page, Hours &amp; Quick Answers
                </h2>
                <button
                  onClick={() => saveSection("contact_page", "Contact Page")}
                  disabled={savingKey === "contact_page"}
                  className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F]"
                >
                  <Save className="h-3.5 w-3.5" />
                  <span>{savingKey === "contact_page" ? "SAVING..." : "SAVE CONTACT PAGE"}</span>
                </button>
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    HERO TITLE
                  </label>
                  <input
                    type="text"
                    value={content.contact_page.hero_title}
                    onChange={(e) => updateField("contact_page", "hero_title", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    TASTING ROOM HOURS
                  </label>
                  <input
                    type="text"
                    value={content.contact_page.hours_value}
                    onChange={(e) => updateField("contact_page", "hours_value", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    DIRECT EMAIL
                  </label>
                  <input
                    type="text"
                    value={content.contact_page.email}
                    onChange={(e) => updateField("contact_page", "email", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>
                <div>
                  <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                    WHOLESALE PHONE
                  </label>
                  <input
                    type="text"
                    value={content.contact_page.phone}
                    onChange={(e) => updateField("contact_page", "phone", e.target.value)}
                    className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                  />
                </div>
              </div>

              <div className="mt-4">
                <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                  ESTATE &amp; PACKING HOUSE ADDRESS
                </label>
                <input
                  type="text"
                  value={content.contact_page.address}
                  onChange={(e) => updateField("contact_page", "address", e.target.value)}
                  className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                />
              </div>

              <div className="mt-4">
                {renderImagePicker(
                  "contact-estate-img",
                  "CONTACT ESTATE PHOTO",
                  content.contact_page.estate_image_url,
                  (url) => updateField("contact_page", "estate_image_url", url),
                  "Recommended: 1200 × 900 px (4:3 landscape, JPG/PNG/WebP)"
                )}
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                {([1, 2, 3] as const).map((n) => (
                  <div key={n} className="rounded border border-[#E6E0D4] bg-[#FAF6EE] p-3">
                    <input
                      type="text"
                      value={content.contact_page[`faq${n}_title`]}
                      onChange={(e) =>
                        updateField("contact_page", `faq${n}_title`, e.target.value)
                      }
                      className="w-full rounded border border-[#D8D2C5] bg-white px-2 py-1 text-xs font-semibold"
                    />
                    <textarea
                      rows={3}
                      value={content.contact_page[`faq${n}_desc`]}
                      onChange={(e) =>
                        updateField("contact_page", `faq${n}_desc`, e.target.value)
                      }
                      className="mt-2 w-full rounded border border-[#D8D2C5] bg-white p-2 text-xs"
                    />
                  </div>
                ))}
              </div>
            </div>
          </Reveal>
        )}

        {tab === "inquiries" && (
          <Reveal>
            <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
              <h2 className="border-b border-[#E6E0D4] pb-3 font-serif-display text-lg font-semibold">
                Customer &amp; Wholesale Inquiries
              </h2>
              {inquiries.length === 0 ? (
                <p className="py-8 text-center text-xs text-[#5C6B67]">
                  No inquiries submitted yet.
                </p>
              ) : (
                <div className="divide-y divide-[#E6E0D4]">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="py-4 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <span className="font-semibold text-[#13342F]">{inq.name}</span>{" "}
                          <span className="text-[#5C6B67]">({inq.email})</span>
                        </div>
                        <span className="rounded-full bg-[#D8EAE9] px-2.5 py-0.5 font-mono-label text-[9px] font-semibold text-[#13342F]">
                          {inq.topic}
                        </span>
                      </div>
                      <p className="mt-2 text-[#4C5C58]">{inq.message}</p>
                      {inq.estimated_quantity && (
                        <div className="font-mono-label mt-1 text-[10px] text-[#994828]">
                          EST. QTY: {inq.estimated_quantity}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </Reveal>
        )}
      </div>
    </AdminGuard>
  );
}
