"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { Reveal } from "@/components/Reveal";
import { formatINR } from "@/lib/currency";

const ARTWORK_OPTIONS = [
  "/api/uploads/packets/kuwoli-classic.jpg",
  "/api/uploads/packets/gold-reserve.jpg",
  "/api/uploads/packets/misty-green-leaf.jpg",
  "/api/uploads/packets/assam-spiced-chai.jpg",
  "/api/uploads/packets/silver-tips-reserve.jpg",
  "/api/uploads/packets/assam-ritual-trio.jpg",
];

export default function EditBlendPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Second Flush");
  const [badge, setBadge] = useState("");
  const [origin, setOrigin] = useState("");
  const [weight, setWeight] = useState("250G");
  const [price, setPrice] = useState("14");
  const [stock, setStock] = useState("100");
  const [lowStockThreshold, setLowStockThreshold] = useState("35");
  const [lotCode, setLotCode] = useState("#AS-26");
  const [tastingNotes, setTastingNotes] = useState("");
  const [description, setDescription] = useState("");
  const [waterTemp, setWaterTemp] = useState("");
  const [steepTime, setSteepTime] = useState("");
  const [brewProfile, setBrewProfile] = useState("");
  const [imageUrl, setImageUrl] = useState(ARTWORK_OPTIONS[0]);
  const [images, setImages] = useState<string[]>([ARTWORK_OPTIONS[0]]);
  const [quantityOptions, setQuantityOptions] = useState<Array<{ label: string; price: string }>>([]);
  const [status, setStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");

  useEffect(() => {
    fetch(`/api/products/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        const p = d.product;
        if (!p) {
          setError("Blend not found");
          return;
        }
        setName(p.name || "");
        setSku(p.sku || "");
        setSubtitle(p.subtitle || "");
        setCategory(p.category || "Second Flush");
        setBadge(p.badge || "");
        setOrigin(p.origin || "");
        setWeight(p.weight || "250G");
        setPrice(String(p.price ?? 480));
        setStock(String(p.stock ?? 0));
        setLowStockThreshold(String(p.low_stock_threshold ?? 35));
        setLotCode(p.lot_code || "#AS-26");
        setTastingNotes(p.tasting_notes || "");
        setDescription(p.description || p.tasting_notes || "");
        setWaterTemp(p.water_temp || "");
        setSteepTime(p.steep_time || "");
        setBrewProfile(p.brew_profile || "");
        const primary = p.image_url || ARTWORK_OPTIONS[0];
        setImageUrl(primary);
        const loadedImages: string[] = Array.isArray(p.images) && p.images.length > 0
          ? p.images
          : [primary];
        setImages(loadedImages);
        const loadedOpts = Array.isArray(p.quantity_options)
          ? p.quantity_options.map((o: { label: string; price: number }) => ({
              label: String(o.label || ""),
              price: String(o.price ?? ""),
            }))
          : [];
        setQuantityOptions(loadedOpts);
        setStatus(p.status === "DRAFT" ? "DRAFT" : "PUBLISHED");
      })
      .finally(() => setLoading(false));
  }, [params.id]);

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setUploadingImage(true);
    setError("");
    try {
      const uploadedUrls: string[] = [];
      for (const file of files) {
        const formData = new FormData();
        formData.append("file", file);
        const res = await fetch("/api/uploads", { method: "POST", body: formData });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        uploadedUrls.push(data.url);
      }
      setImages((prev) => {
        const next = [...prev, ...uploadedUrls.filter((u) => !prev.includes(u))];
        if (next[0]) setImageUrl(next[0]);
        return next;
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Image upload failed");
    } finally {
      setUploadingImage(false);
    }
  };

  const addGalleryImage = (url: string) => {
    setImages((prev) => {
      if (prev.includes(url)) return prev;
      return [...prev, url];
    });
    if (!imageUrl) setImageUrl(url);
  };

  const setPrimaryImage = (url: string) => {
    setImageUrl(url);
    setImages((prev) => [url, ...prev.filter((u) => u !== url)]);
  };

  const removeGalleryImage = (url: string) => {
    setImages((prev) => {
      const next = prev.filter((u) => u !== url);
      if (imageUrl === url) {
        setImageUrl(next[0] || ARTWORK_OPTIONS[0]);
      }
      return next.length > 0 ? next : [ARTWORK_OPTIONS[0]];
    });
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    try {
      const cleanedOptions = quantityOptions
        .map((o) => ({ label: o.label.trim(), price: Number(o.price) }))
        .filter((o) => o.label && Number.isFinite(o.price) && o.price >= 0);

      const res = await fetch(`/api/products/${params.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          sku,
          subtitle,
          category,
          badge,
          origin,
          weight,
          price: Number(price),
          stock: Number(stock),
          low_stock_threshold: Number(lowStockThreshold),
          lot_code: lotCode,
          tasting_notes: tastingNotes,
          description,
          water_temp: waterTemp,
          steep_time: steepTime,
          brew_profile: brewProfile,
          image_url: images[0] || imageUrl,
          images,
          quantity_options: cleanedOptions,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update blend");
      router.push("/admin/catalog");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm(`Delete ${name}? This cannot be undone.`)) return;
    await fetch(`/api/products/${params.id}`, { method: "DELETE" });
    router.push("/admin/catalog");
  };

  return (
    <AdminGuard>
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Link
              href="/admin/catalog"
              className="flex h-9 w-9 items-center justify-center rounded border border-[#D8D2C5] text-[#13342F] hover:bg-[#FAF6EE]"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="font-mono-label text-[10px] tracking-[0.14em] text-[#994828]">
                CATALOG · EDIT SKU
              </div>
              <h1 className="font-serif-display text-2xl font-semibold">
                {loading ? "Loading..." : `Edit ${name}`}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded border border-[#994828]/40 bg-white px-4 py-2 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#994828] hover:bg-[#994828] hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>DELETE</span>
            </button>
            <button
              type="button"
              disabled={saving || loading}
              onClick={handleSave}
              className="inline-flex items-center gap-1.5 rounded bg-[#13342F] px-4 py-2 font-mono-label text-[11px] font-semibold tracking-[0.1em] text-[#FAF6EE] hover:bg-[#1B463F] disabled:opacity-50"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{saving ? "SAVING..." : "SAVE CHANGES"}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {error && (
          <div className="mb-4 rounded border border-[#994828] bg-[#994828]/10 px-4 py-2 text-xs text-[#994828]">
            {error}
          </div>
        )}

        {!loading && (
          <div className="grid gap-6 lg:grid-cols-12">
            <Reveal direction="left" className="space-y-6 lg:col-span-7">
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <h2 className="font-serif-display text-lg font-semibold">
                  Blend Identity
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      BLEND NAME
                    </label>
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      SKU CODE
                    </label>
                    <input
                      type="text"
                      value={sku}
                      onChange={(e) => setSku(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 font-mono-label text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      CATEGORY
                    </label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    >
                      <option>Second Flush</option>
                      <option>First Flush</option>
                      <option>Green &amp; Spiced</option>
                      <option>Gift Sets</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      BADGE TAG
                    </label>
                    <input
                      type="text"
                      value={badge}
                      onChange={(e) => setBadge(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      ORIGIN
                    </label>
                    <input
                      type="text"
                      value={origin}
                      onChange={(e) => setOrigin(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      LOT CODE
                    </label>
                    <input
                      type="text"
                      value={lotCode}
                      onChange={(e) => setLotCode(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 font-mono-label text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <h2 className="font-serif-display text-lg font-semibold">
                  Pricing &amp; Stock
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-4">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      WEIGHT
                    </label>
                    <input
                      type="text"
                      value={weight}
                      onChange={(e) => setWeight(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PRICE (₹ INR)
                    </label>
                    <input
                      type="number"
                      step="1"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      STOCK
                    </label>
                    <input
                      type="number"
                      value={stock}
                      onChange={(e) => setStock(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      LOW-STOCK ALERT
                    </label>
                    <input
                      type="number"
                      value={lowStockThreshold}
                      onChange={(e) => setLowStockThreshold(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                    />
                  </div>
                </div>
                {/* Quantity / Pack Options Builder */}
                <div className="mt-5 border-t border-[#E6E0D4] pt-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-mono-label text-[10px] font-semibold tracking-[0.1em] text-[#13342F]">
                        QUANTITY / PACK OPTIONS (₹)
                      </div>
                      <p className="mt-0.5 text-[11px] text-[#5C6B67]">
                        Customers can choose from these pack sizes on the product page.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setQuantityOptions((prev) => [
                          ...prev,
                          { label: "500G", price: String(Number(price || 0) * 2) },
                        ])
                      }
                      className="inline-flex items-center gap-1 rounded border border-[#13342F] px-2.5 py-1.5 font-mono-label text-[10px] font-semibold text-[#13342F] hover:bg-[#13342F] hover:text-white"
                    >
                      <Plus className="h-3 w-3" />
                      <span>ADD OPTION</span>
                    </button>
                  </div>

                  {quantityOptions.length > 0 && (
                    <div className="mt-3 space-y-2">
                      {quantityOptions.map((opt, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="e.g. 100G, 250G, 500G"
                            value={opt.label}
                            onChange={(e) =>
                              setQuantityOptions((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, label: e.target.value } : row
                                )
                              )
                            }
                            className="flex-1 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                          />
                          <input
                            type="number"
                            step="1"
                            placeholder="Price in ₹"
                            value={opt.price}
                            onChange={(e) =>
                              setQuantityOptions((prev) =>
                                prev.map((row, i) =>
                                  i === idx ? { ...row, price: e.target.value } : row
                                )
                              )
                            }
                            className="w-32 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setQuantityOptions((prev) => prev.filter((_, i) => i !== idx))
                            }
                            className="rounded border border-[#D8D2C5] p-2 text-[#994828] hover:bg-[#994828] hover:text-white"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <h2 className="font-serif-display text-lg font-semibold">
                  Description, Tasting Notes &amp; Brew Profile
                </h2>
                <div className="mt-4 space-y-4">
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PRODUCT DESCRIPTION
                    </label>
                    <textarea
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Detailed product story, harvest notes, and preparation..."
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      TASTING NOTES
                    </label>
                    <textarea
                      rows={2}
                      value={tastingNotes}
                      onChange={(e) => setTastingNotes(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3 text-xs"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        WATER TEMP
                      </label>
                      <input
                        type="text"
                        value={waterTemp}
                        onChange={(e) => setWaterTemp(e.target.value)}
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        STEEP TIME
                      </label>
                      <input
                        type="text"
                        value={steepTime}
                        onChange={(e) => setSteepTime(e.target.value)}
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                    <div>
                      <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                        BREW PROFILE
                      </label>
                      <input
                        type="text"
                        value={brewProfile}
                        onChange={(e) => setBrewProfile(e.target.value)}
                        className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <h2 className="font-serif-display text-lg font-semibold">
                  Packet Gallery ({images.length} Image{images.length > 1 ? "s" : ""})
                </h2>
                <p className="mt-1 text-xs text-[#5C6B67]">
                  Add multiple photos for the product detail gallery. The first image is the primary card photo.{" "}
                  <span className="font-mono-label text-[10px] font-semibold text-[#994828]">
                    Recommended: 1000 × 1000 px (1:1 square, JPG/PNG/WebP, max 5 MB)
                  </span>
                </p>

                <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4">
                  {images.map((url, idx) => (
                    <div
                      key={`${url}-${idx}`}
                      className={`relative overflow-hidden rounded border-2 bg-[#FAF6EE] p-1 ${
                        idx === 0 ? "border-[#13342F]" : "border-[#D8D2C5]"
                      }`}
                    >
                      <img src={url} alt={`Gallery ${idx + 1}`} className="h-20 w-full rounded object-cover" />
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <button
                          type="button"
                          onClick={() => setPrimaryImage(url)}
                          className="font-mono-label text-[9px] text-[#13342F] hover:underline"
                        >
                          {idx === 0 ? "PRIMARY" : "SET PRIMARY"}
                        </button>
                        {images.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeGalleryImage(url)}
                            className="text-[#994828] hover:opacity-75"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-4 border-t border-[#E6E0D4] pt-4">
                  <div className="font-mono-label mb-2 text-[10px] text-[#5C6B67]">
                    ADD FROM STUDIO PRESETS
                  </div>
                  <div className="grid grid-cols-6 gap-2.5">
                    {ARTWORK_OPTIONS.map((url) => (
                      <button
                        key={url}
                        type="button"
                        onClick={() => addGalleryImage(url)}
                        className={`overflow-hidden rounded border-2 ${
                          images.includes(url)
                            ? "border-[#13342F]"
                            : "border-transparent opacity-70 hover:opacity-100"
                        }`}
                      >
                        <img src={url} alt="Artwork" className="h-12 w-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-4 border-t border-[#E6E0D4] pt-4">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded border border-[#13342F] bg-[#FAF6EE] px-3.5 py-2 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-[#13342F] hover:bg-[#13342F] hover:text-white">
                    <Upload className="h-3.5 w-3.5" />
                    <span>
                      {uploadingImage
                        ? "UPLOADING TO NEON STORAGE..."
                        : "UPLOAD PHOTO(S)"}
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleImageUpload}
                      disabled={uploadingImage}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </Reveal>

            <Reveal direction="right" delay={120} className="space-y-6 lg:col-span-5">
              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <div className="flex items-center justify-between border-b border-[#E6E0D4] pb-3">
                  <h2 className="font-serif-display text-lg font-semibold">
                    Live Card Preview
                  </h2>
                  <span className="rounded-full bg-[#D8EAE9] px-2.5 py-0.5 font-mono-label text-[9px] font-semibold text-[#13342F]">
                    {status}
                  </span>
                </div>
                <div className="mt-5 rounded-lg border border-[#D8D2C5] p-4">
                  <img
                    src={imageUrl}
                    alt={name}
                    className="h-52 w-full rounded bg-[#F3EFE6] object-cover"
                  />
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-mono-label text-[10px] text-[#5C6B67]">
                      {sku} · {weight}
                    </span>
                    <span className="rounded-full bg-[#EFECE3] px-2.5 py-0.5 font-mono-label text-[9px] font-semibold text-[#13342F]">
                      {badge || category.toUpperCase()}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline justify-between">
                    <h3 className="font-serif-display text-xl font-semibold">
                      {name}
                    </h3>
                    <span className="font-mono-label text-sm font-semibold text-[#994828]">
                      {formatINR(Number(price || 0))}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                    {tastingNotes}
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                <h2 className="font-serif-display text-lg font-semibold">
                  Catalog Visibility
                </h2>
                <div className="mt-4 space-y-3">
                  <label className="flex cursor-pointer items-start gap-3 rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3.5">
                    <input
                      type="radio"
                      name="visibility"
                      checked={status === "PUBLISHED"}
                      onChange={() => setStatus("PUBLISHED")}
                      className="mt-0.5 accent-[#13342F]"
                    />
                    <div>
                      <div className="font-mono-label text-[11px] font-semibold">
                        PUBLISHED
                      </div>
                      <div className="text-xs text-[#5C6B67]">
                        Visible immediately on Packet Teas.
                      </div>
                    </div>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3.5">
                    <input
                      type="radio"
                      name="visibility"
                      checked={status === "DRAFT"}
                      onChange={() => setStatus("DRAFT")}
                      className="mt-0.5 accent-[#13342F]"
                    />
                    <div>
                      <div className="font-mono-label text-[11px] font-semibold">
                        DRAFT
                      </div>
                      <div className="text-xs text-[#5C6B67]">
                        Hidden from storefront until published.
                      </div>
                    </div>
                  </label>
                </div>
              </div>
            </Reveal>
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
