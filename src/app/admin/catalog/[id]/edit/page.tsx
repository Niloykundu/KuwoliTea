"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeft, Plus, Save, Trash2, Upload, X } from "lucide-react";
import { AdminGuard } from "@/components/AdminGuard";
import { formatINR, applyDiscount } from "@/lib/currency";

const ARTWORK_OPTIONS = [
  "/api/uploads/packets/kuwoli-tea-packet.jpg",
  "/api/uploads/packets/kuwoli-classic.jpg",
  "/api/uploads/packets/gold-reserve.jpg",
  "/api/uploads/packets/misty-green-leaf.jpg",
  "/api/uploads/packets/assam-spiced-chai.jpg",
  "/api/uploads/packets/silver-tips-reserve.jpg",
  "/api/uploads/packets/assam-ritual-trio.jpg",
];

type EditTab = "basics" | "images" | "description" | "advanced";

export default function EditBlendPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<EditTab>("basics");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [error, setError] = useState("");

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [subtitle, setSubtitle] = useState("");
  const [category, setCategory] = useState("Assam Origin Tea");
  const [availableCategories, setAvailableCategories] = useState<string[]>([
    "Assam Origin Tea",
    "Trial Packs",
    "Combo Packs",
    "Second Flush",
    "First Flush",
    "Green & Spiced",
    "Gift Sets",
  ]);
  const [addingCategory, setAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [badge, setBadge] = useState("");
  const [origin, setOrigin] = useState("");
  const [weight, setWeight] = useState("250G");
  const [price, setPrice] = useState("100");
  const [discountPercent, setDiscountPercent] = useState("0");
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
  const [quantityOptions, setQuantityOptions] = useState<
    Array<{
      label: string;
      price: string;
      pack_count?: string;
      badge?: string;
      image_url?: string;
      images?: string[];
    }>
  >([]);
  const [isCombo, setIsCombo] = useState(false);
  const [isSeasonal, setIsSeasonal] = useState(false);
  const [comboItems, setComboItems] = useState<
    Array<{ name: string; weight: string; qty: string }>
  >([]);
  const [status, setStatus] = useState<"PUBLISHED" | "DRAFT">("PUBLISHED");

  useEffect(() => {
    fetch(`/api/products/${params.id}`)
      .then((r) => r.json())
      .then((d) => {
        const p = d.product;
        if (!p) {
          setError("Product not found");
          return;
        }
        setName(p.name || "");
        setSku(p.sku || "");
        setSubtitle(p.subtitle || "");
        setCategory(p.category || "Assam Origin Tea");
        if (p.category) {
          setAvailableCategories((prev) =>
            Array.from(new Set([...prev, String(p.category).trim()]))
          );
        }
        setBadge(p.badge || "");
        setOrigin(p.origin || "");
        setWeight(p.weight || "250G");
        setPrice(String(p.price ?? 100));
        setDiscountPercent(String(p.discount_percent ?? 0));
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
        const loadedImages: string[] =
          Array.isArray(p.images) && p.images.length > 0 ? p.images : [primary];
        setImages(loadedImages);
        const loadedOpts = Array.isArray(p.quantity_options)
          ? p.quantity_options.map(
              (o: {
                label: string;
                price: number;
                pack_count?: number;
                badge?: string;
                image_url?: string;
                images?: string[];
              }) => {
                const optImgs = Array.isArray(o.images) && o.images.length > 0
                  ? o.images.map((u) => String(u || "").trim()).filter(Boolean)
                  : o.image_url
                  ? [String(o.image_url).trim()]
                  : [];
                return {
                  label: String(o.label || ""),
                  price: String(o.price ?? ""),
                  pack_count: String(o.pack_count ?? "1"),
                  badge: String(o.badge ?? ""),
                  image_url: optImgs[0] || "",
                  images: optImgs,
                };
              }
            )
          : [];
        setQuantityOptions(loadedOpts);
        setIsCombo(Boolean(p.is_combo));
        setIsSeasonal(Boolean(p.is_seasonal));
        setComboItems(
          Array.isArray(p.combo_items)
            ? p.combo_items.map(
                (c: { name: string; weight: string; qty: number }) => ({
                  name: String(c.name || ""),
                  weight: String(c.weight || ""),
                  qty: String(c.qty ?? "1"),
                })
              )
            : []
        );
        setStatus(p.status === "DRAFT" ? "DRAFT" : "PUBLISHED");
      })
      .finally(() => setLoading(false));

    fetch("/api/products?includeDrafts=true")
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.products)) {
          const fromDb = d.products
            .map((p: { category?: string }) => String(p.category || "").trim())
            .filter(Boolean);
          setAvailableCategories((prev) =>
            Array.from(new Set([...prev, ...fromDb]))
          );
        }
      })
      .catch(() => {});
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
        const res = await fetch("/api/uploads", {
          method: "POST",
          body: formData,
        });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Upload failed");
        uploadedUrls.push(data.url);
      }
      setImages((prev) => {
        const next = [
          ...prev,
          ...uploadedUrls.filter((u) => !prev.includes(u)),
        ];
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
    setImages((prev) => (prev.includes(url) ? prev : [...prev, url]));
    if (!imageUrl) setImageUrl(url);
  };

  const setPrimaryImage = (url: string) => {
    setImageUrl(url);
    setImages((prev) => [url, ...prev.filter((u) => u !== url)]);
  };

  const toggleImageForWeight = (optIdx: number, url: string) => {
    setQuantityOptions((prev) =>
      prev.map((opt, i) => {
        if (i !== optIdx) return opt;
        const current = opt.images && opt.images.length > 0 ? opt.images : opt.image_url ? [opt.image_url] : [];
        const next = current.includes(url) ? current.filter((u) => u !== url) : [...current, url];
        return { ...opt, images: next, image_url: next[0] || "" };
      })
    );
  };

  const removeGalleryImage = (url: string) => {
    setImages((prev) => {
      const next = prev.filter((u) => u !== url);
      if (imageUrl === url) {
        setImageUrl(next[0] || "");
      }
      return next;
    });
    setQuantityOptions((prev) =>
      prev.map((opt) => {
        const nextImgs = (opt.images || (opt.image_url ? [opt.image_url] : [])).filter((u) => u !== url);
        return { ...opt, images: nextImgs, image_url: nextImgs[0] || "" };
      })
    );
  };

  const handleSave = async () => {
    setSaving(true);
    setError("");
    setSavedNotice(false);
    try {
      const cleanedOptions = quantityOptions
        .map((o) => {
          const optImgs = o.images && o.images.length > 0 ? o.images : o.image_url ? [o.image_url] : [];
          return {
            label: o.label.trim(),
            price: Number(o.price),
            pack_count: Math.max(1, Number(o.pack_count) || 1),
            badge: (o.badge || "").trim(),
            image_url: (optImgs[0] || "").trim(),
            images: optImgs,
          };
        })
        .filter((o) => o.label && Number.isFinite(o.price) && o.price >= 0);

      const cleanedComboItems = isCombo
        ? comboItems
            .map((c) => ({
              name: c.name.trim(),
              weight: c.weight.trim(),
              qty: Math.max(1, Number(c.qty) || 1),
            }))
            .filter((c) => c.name)
        : [];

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
          discount_percent: Math.min(
            90,
            Math.max(0, Math.round(Number(discountPercent) || 0))
          ),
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
          is_combo: isCombo,
          combo_items: cleanedComboItems,
          is_seasonal: isSeasonal,
          status,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Update failed");
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 2500);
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

  const TABS: Array<{ id: EditTab; label: string }> = [
    { id: "basics", label: "1. BASICS & PRICING" },
    { id: "images", label: `2. IMAGES (${images.length})` },
    { id: "description", label: "3. DESCRIPTION & BREW" },
    { id: "advanced", label: "4. COMBO & VISIBILITY" },
  ];

  return (
    <AdminGuard>
      {/* Top Bar */}
      <div className="border-b border-[#D8D2C5] bg-white px-6 py-4">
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
                EDIT PRODUCT · {sku || "SKU"}
              </div>
              <h1 className="font-serif-display text-2xl font-semibold">
                {loading ? "Loading..." : name || "Untitled Product"}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {savedNotice && (
              <span className="rounded-full bg-[#D8EAE9] px-3 py-1 font-mono-label text-[10px] font-semibold text-[#13342F]">
                SAVED ✓
              </span>
            )}
            <button
              type="button"
              onClick={handleDelete}
              className="inline-flex items-center gap-1.5 rounded border border-[#994828]/40 bg-white px-3.5 py-2 font-mono-label text-[11px] font-semibold tracking-[0.08em] text-[#994828] hover:bg-[#994828] hover:text-white"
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

        {/* Simple 4-Step Tabs */}
        <div className="mt-4 flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-full px-4 py-1.5 font-mono-label text-[10px] font-semibold tracking-[0.08em] transition-colors ${
                activeTab === t.id
                  ? "bg-[#13342F] text-[#FAF6EE]"
                  : "border border-[#D8D2C5] bg-[#FAF6EE] text-[#4C5C58] hover:border-[#13342F]"
              }`}
            >
              {t.label}
            </button>
          ))}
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
            {/* Left Editor Column */}
            <div className="space-y-6 lg:col-span-7">
              {activeTab === "basics" && (
                <div className="space-y-6">
                  <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                    <h2 className="font-serif-display text-lg font-semibold">
                      Product Name, Category &amp; Price
                    </h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                          PRODUCT NAME
                        </label>
                        <input
                          type="text"
                          value={name}
                          onChange={(e) => setName(e.target.value)}
                          className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                        />
                      </div>

                      <div>
                        <div className="mb-1 flex items-center justify-between">
                          <label className="font-mono-label block text-[10px] text-[#5C6B67]">
                            HARVEST FLUSH / CATEGORY
                          </label>
                          <button
                            type="button"
                            onClick={() => setAddingCategory((v) => !v)}
                            className="font-mono-label text-[10px] font-semibold text-[#994828] hover:underline"
                          >
                            {addingCategory ? "CANCEL" : "+ ADD NEW"}
                          </button>
                        </div>
                        {addingCategory ? (
                          <div className="flex gap-2">
                            <input
                              type="text"
                              placeholder="e.g. Autumn Flush"
                              value={newCategoryName}
                              onChange={(e) => setNewCategoryName(e.target.value)}
                              className="flex-1 rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const trimmed = newCategoryName.trim();
                                if (!trimmed) return;
                                setAvailableCategories((prev) =>
                                  Array.from(new Set([...prev, trimmed]))
                                );
                                setCategory(trimmed);
                                setNewCategoryName("");
                                setAddingCategory(false);
                              }}
                              className="rounded bg-[#13342F] px-3 py-2 font-mono-label text-[10px] font-semibold text-[#FAF6EE]"
                            >
                              USE
                            </button>
                          </div>
                        ) : (
                          <select
                            value={category}
                            onChange={(e) => setCategory(e.target.value)}
                            className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                          >
                            {availableCategories.map((cat) => (
                              <option key={cat} value={cat}>
                                {cat}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>

                      <div>
                        <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                          DEFAULT PACK WEIGHT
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
                          STOCK (PACKETS)
                        </label>
                        <input
                          type="number"
                          min="0"
                          value={stock}
                          onChange={(e) => setStock(e.target.value)}
                          className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                        />
                      </div>

                      <div>
                        <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                          {isCombo ? "COMBO OVERALL PRICE (₹ INR)" : "BASE PRICE (₹ INR)"}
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
                          DISCOUNT (%)
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="90"
                          step="1"
                          value={discountPercent}
                          onChange={(e) => setDiscountPercent(e.target.value)}
                          className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Pack Sizes / Multi-Pack Options */}
                  <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h2 className="font-serif-display text-lg font-semibold">
                          Pack Sizes &amp; Multi-Pack Options (₹)
                        </h2>
                        <p className="mt-0.5 text-xs text-[#5C6B67]">
                          Customers choose from these options on the product page.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          setQuantityOptions((prev) => [
                            ...prev,
                            {
                              label: "500g Pack",
                              pack_count: "1",
                              price: String(Math.round(Number(price || 100) * 1.9)),
                              badge: "",
                              image_url: "",
                            },
                          ])
                        }
                        className="inline-flex items-center gap-1 rounded bg-[#13342F] px-3 py-1.5 font-mono-label text-[10px] font-semibold text-white hover:bg-[#1B463F]"
                      >
                        <Plus className="h-3 w-3" />
                        <span>ADD PACK OPTION</span>
                      </button>
                    </div>

                    {quantityOptions.length === 0 ? (
                      <div className="mt-4 rounded border border-dashed border-[#D8D2C5] bg-[#FAF6EE] p-4 text-center text-xs text-[#5C6B67]">
                        No extra pack options added — customers will order the default {weight} packet at {formatINR(Number(price || 0))}.
                      </div>
                    ) : (
                      <div className="mt-4 space-y-3">
                        {quantityOptions.map((opt, idx) => (
                          <div
                            key={idx}
                            className="space-y-2 rounded border border-[#E6E0D4] bg-[#FAF6EE]/60 p-3"
                          >
                            <div className="grid grid-cols-12 items-center gap-2">
                              <input
                                type="text"
                                placeholder="e.g. 250g Pack"
                                value={opt.label}
                                onChange={(e) =>
                                  setQuantityOptions((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, label: e.target.value } : row
                                    )
                                  )
                                }
                                className="col-span-5 rounded border border-[#D8D2C5] bg-white px-2.5 py-2 text-xs"
                              />
                              <input
                                type="number"
                                step="1"
                                placeholder="₹ Price"
                                value={opt.price}
                                onChange={(e) =>
                                  setQuantityOptions((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, price: e.target.value } : row
                                    )
                                  )
                                }
                                className="col-span-3 rounded border border-[#D8D2C5] bg-white px-2.5 py-2 text-xs"
                              />
                              <input
                                type="text"
                                placeholder="Tag (Popular)"
                                value={opt.badge || ""}
                                onChange={(e) =>
                                  setQuantityOptions((prev) =>
                                    prev.map((row, i) =>
                                      i === idx ? { ...row, badge: e.target.value } : row
                                    )
                                  )
                                }
                                className="col-span-3 rounded border border-[#D8D2C5] bg-white px-2.5 py-2 text-xs"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setQuantityOptions((prev) =>
                                    prev.filter((_, i) => i !== idx)
                                  )
                                }
                                className="col-span-1 flex justify-center rounded border border-[#D8D2C5] bg-white p-2 text-[#994828] hover:bg-[#994828] hover:text-white"
                              >
                                <X className="h-3.5 w-3.5" />
                              </button>
                            </div>

                            {(() => {
                              const optImgs =
                                opt.images && opt.images.length > 0
                                  ? opt.images
                                  : opt.image_url
                                  ? [opt.image_url]
                                  : [];
                              const availablePool = Array.from(new Set([...images, ...ARTWORK_OPTIONS])).filter(
                                (u) => !optImgs.includes(u)
                              );
                              return (
                                <div className="space-y-2 rounded border border-[#E6E0D4] bg-white p-2.5">
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="font-mono-label text-[9px] font-semibold tracking-[0.08em] text-[#13342F]">
                                      IMAGES FOR {opt.label || `WEIGHT #${idx + 1}`} ({optImgs.length})
                                    </span>
                                    <div className="flex flex-wrap items-center gap-2">
                                      {availablePool.length > 0 && (
                                        <select
                                          value=""
                                          onChange={(e) => {
                                            const chosen = e.target.value;
                                            if (!chosen) return;
                                            if (!images.includes(chosen)) {
                                              setImages((prev) => [...prev, chosen]);
                                            }
                                            toggleImageForWeight(idx, chosen);
                                          }}
                                          className="rounded border border-[#D8D2C5] bg-[#FAF6EE] px-2 py-1 text-[10px] text-[#13342F]"
                                        >
                                          <option value="">+ Add from gallery...</option>
                                          {availablePool.map((u, uIdx) => (
                                            <option key={u} value={u}>
                                              Image #{uIdx + 1} ({u.split("/").pop()})
                                            </option>
                                          ))}
                                        </select>
                                      )}
                                      <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-[#13342F] bg-[#FAF6EE] px-2.5 py-1 font-mono-label text-[9px] font-semibold text-[#13342F] hover:bg-[#13342F] hover:text-white">
                                        <Upload className="h-3 w-3" />
                                        <span>UPLOAD IMAGE(S)</span>
                                        <input
                                          type="file"
                                          accept="image/*"
                                          multiple
                                          className="hidden"
                                          onChange={async (e) => {
                                            const files = Array.from(e.target.files || []);
                                            e.target.value = "";
                                            if (files.length === 0) return;
                                            setUploadingImage(true);
                                            try {
                                              const uploaded: string[] = [];
                                              for (const f of files) {
                                                const fd = new FormData();
                                                fd.append("file", f);
                                                const r = await fetch("/api/uploads", { method: "POST", body: fd });
                                                const d = await r.json();
                                                if (r.ok && d.url) uploaded.push(d.url);
                                              }
                                              if (uploaded.length > 0) {
                                                setImages((prev) => Array.from(new Set([...prev, ...uploaded])));
                                                setQuantityOptions((prev) =>
                                                  prev.map((row, i) => {
                                                    if (i !== idx) return row;
                                                    const existingImgs = row.images && row.images.length > 0 ? row.images : row.image_url ? [row.image_url] : [];
                                                    const nextImgs = Array.from(new Set([...existingImgs, ...uploaded]));
                                                    return { ...row, images: nextImgs, image_url: nextImgs[0] || "" };
                                                  })
                                                );
                                              }
                                            } finally {
                                              setUploadingImage(false);
                                            }
                                          }}
                                        />
                                      </label>
                                    </div>
                                  </div>
                                  {optImgs.length === 0 ? (
                                    <div className="text-[10px] text-[#5C6B67]">
                                      No weight-specific images yet — using default gallery. Upload or add multiple images above.
                                    </div>
                                  ) : (
                                    <div className="flex flex-wrap gap-2">
                                      {optImgs.map((u, uIdx) => (
                                        <div key={`${u}-${uIdx}`} className="group relative h-12 w-12 overflow-hidden rounded border border-[#D8D2C5] bg-[#FAF6EE]">
                                          <img src={u} alt={`${opt.label} ${uIdx + 1}`} className="h-full w-full object-cover" />
                                          <button
                                            type="button"
                                            title="Remove image from this weight"
                                            onClick={() => toggleImageForWeight(idx, u)}
                                            className="absolute right-0.5 top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#994828] text-white opacity-90 hover:opacity-100"
                                          >
                                            <X className="h-2.5 w-2.5" />
                                          </button>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === "images" && (
                <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                  <h2 className="font-serif-display text-lg font-semibold">
                    Packet Gallery ({images.length} Image{images.length === 1 ? "" : "s"})
                  </h2>
                  <p className="mt-1 text-xs text-[#5C6B67]">
                    Upload or remove product photos. Click weight badges under any photo to show it only when that size is selected.{" "}
                    <span className="font-mono-label text-[10px] font-semibold text-[#994828]">
                      Recommended: 1000 × 1000 px (1:1 square, JPG/PNG/WebP, max 5 MB)
                    </span>
                  </p>

                  {images.length === 0 ? (
                    <div className="mt-4 rounded border border-dashed border-[#D8D2C5] bg-[#FAF6EE] p-4 text-center text-xs text-[#5C6B67]">
                      No images in Packet Gallery yet. Upload a photo or choose a preset below.
                    </div>
                  ) : (
                    <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {images.map((url, idx) => (
                        <div
                          key={`${url}-${idx}`}
                          className={`relative overflow-hidden rounded border-2 bg-[#FAF6EE] p-1.5 ${
                            idx === 0 ? "border-[#13342F]" : "border-[#D8D2C5]"
                          }`}
                        >
                          <img
                            src={url}
                            alt={`Gallery ${idx + 1}`}
                            className="h-24 w-full rounded object-cover"
                          />
                          <div className="mt-1.5 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => setPrimaryImage(url)}
                              className="font-mono-label text-[9px] text-[#13342F] hover:underline"
                            >
                              {idx === 0 ? "PRIMARY" : "SET PRIMARY"}
                            </button>
                            <button
                              type="button"
                              onClick={() => removeGalleryImage(url)}
                              className="inline-flex items-center gap-0.5 font-mono-label text-[9px] font-semibold text-[#994828] hover:underline"
                            >
                              <X className="h-3 w-3" />
                              <span>DELETE</span>
                            </button>
                          </div>
                          {quantityOptions.length > 0 && (
                            <div className="mt-1.5 border-t border-[#E6E0D4] pt-1.5">
                              <div className="font-mono-label mb-1 text-[8px] text-[#5C6B67]">
                                SHOW FOR WEIGHT:
                              </div>
                              <div className="flex flex-wrap gap-1">
                                {quantityOptions.map((opt, optIdx) => {
                                  const optImgs = opt.images && opt.images.length > 0 ? opt.images : opt.image_url ? [opt.image_url] : [];
                                  const active = optImgs.includes(url);
                                  return (
                                    <button
                                      key={`${opt.label}-${optIdx}`}
                                      type="button"
                                      onClick={() => toggleImageForWeight(optIdx, url)}
                                      className={`rounded px-1.5 py-0.5 font-mono-label text-[8px] font-semibold transition-colors ${
                                        active
                                          ? "bg-[#13342F] text-white"
                                          : "border border-[#D8D2C5] bg-white text-[#5C6B67] hover:border-[#13342F]"
                                      }`}
                                    >
                                      {active ? "✓ " : ""}
                                      {opt.label || `Size ${optIdx + 1}`}
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-5 border-t border-[#E6E0D4] pt-4">
                    <label className="inline-flex cursor-pointer items-center gap-2 rounded bg-[#13342F] px-4 py-2.5 font-mono-label text-[10px] font-semibold tracking-[0.08em] text-white hover:bg-[#1B463F]">
                      <Upload className="h-3.5 w-3.5" />
                      <span>
                        {uploadingImage ? "UPLOADING..." : "UPLOAD PHOTO(S)"}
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

                  <div className="mt-5 border-t border-[#E6E0D4] pt-4">
                    <div className="font-mono-label mb-2 text-[10px] text-[#5C6B67]">
                      OR ADD FROM STUDIO PRESETS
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
                          <img
                            src={url}
                            alt="Artwork"
                            className="h-12 w-full object-cover"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === "description" && (
                <div className="rounded-lg border border-[#D8D2C5] bg-white p-6 space-y-4">
                  <h2 className="font-serif-display text-lg font-semibold">
                    Description &amp; Brew Guide
                  </h2>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      PRODUCT DESCRIPTION
                    </label>
                    <textarea
                      rows={4}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3 text-xs"
                    />
                  </div>
                  <div>
                    <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                      TASTING NOTES (SHORT SUMMARY)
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
                  </div>
                </div>
              )}

              {activeTab === "advanced" && (
                <div className="space-y-6">
                  <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                    <label className="flex cursor-pointer items-center justify-between gap-3">
                      <div>
                        <h2 className="font-serif-display text-lg font-semibold">
                          Combo Pack Contents
                        </h2>
                        <p className="mt-0.5 text-xs text-[#5C6B67]">
                          Enable only if this product is a Combo Pack containing multiple teas.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={isCombo}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setIsCombo(checked);
                          if (checked && comboItems.length === 0) {
                            setComboItems([
                              { name: "Kuwoli Tea", weight: "250G", qty: "1" },
                            ]);
                          }
                        }}
                        className="h-4 w-4 accent-[#13342F]"
                      />
                    </label>

                    {isCombo && (
                      <div className="mt-4 space-y-2 rounded border border-[#E6E0D4] bg-[#FAF6EE] p-3">
                        {comboItems.map((ci, idx) => (
                          <div key={idx} className="grid grid-cols-12 items-center gap-2">
                            <input
                              type="text"
                              placeholder="Tea / Blend Name"
                              value={ci.name}
                              onChange={(e) =>
                                setComboItems((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, name: e.target.value } : row
                                  )
                                )
                              }
                              className="col-span-6 rounded border border-[#D8D2C5] bg-white px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="text"
                              placeholder="Weight"
                              value={ci.weight}
                              onChange={(e) =>
                                setComboItems((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, weight: e.target.value } : row
                                  )
                                )
                              }
                              className="col-span-3 rounded border border-[#D8D2C5] bg-white px-2.5 py-1.5 text-xs"
                            />
                            <input
                              type="number"
                              min="1"
                              placeholder="Qty"
                              value={ci.qty}
                              onChange={(e) =>
                                setComboItems((prev) =>
                                  prev.map((row, i) =>
                                    i === idx ? { ...row, qty: e.target.value } : row
                                  )
                                )
                              }
                              className="col-span-2 rounded border border-[#D8D2C5] bg-white px-2.5 py-1.5 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() =>
                                setComboItems((prev) => prev.filter((_, i) => i !== idx))
                              }
                              className="col-span-1 flex justify-center text-[#994828]"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ))}
                        <button
                          type="button"
                          onClick={() =>
                            setComboItems((prev) => [
                              ...prev,
                              { name: "", weight: "250G", qty: "1" },
                            ])
                          }
                          className="inline-flex items-center gap-1 font-mono-label text-[10px] font-semibold text-[#13342F] hover:underline"
                        >
                          <Plus className="h-3 w-3" />
                          <span>ADD COMBO ITEM</span>
                        </button>
                      </div>
                    )}
                  </div>

                  <div className="rounded-lg border border-[#D8D2C5] bg-white p-6">
                    <h2 className="font-serif-display text-lg font-semibold">
                      SKU, Visibility &amp; Alerts
                    </h2>
                    <div className="mt-4 grid gap-4 sm:grid-cols-2">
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
                          LOT CODE
                        </label>
                        <input
                          type="text"
                          value={lotCode}
                          onChange={(e) => setLotCode(e.target.value)}
                          className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                        />
                      </div>
                      <div>
                        <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
                          LOW-STOCK ALERT THRESHOLD
                        </label>
                        <input
                          type="number"
                          value={lowStockThreshold}
                          onChange={(e) => setLowStockThreshold(e.target.value)}
                          className="w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs"
                        />
                      </div>
                    </div>

                    <div className="mt-5 grid gap-3 sm:grid-cols-2">
                      <label className="flex cursor-pointer items-center gap-2.5 rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3">
                        <input
                          type="radio"
                          name="visibility"
                          checked={status === "PUBLISHED"}
                          onChange={() => setStatus("PUBLISHED")}
                          className="accent-[#13342F]"
                        />
                        <span className="font-mono-label text-[11px] font-semibold">
                          PUBLISHED (LIVE)
                        </span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2.5 rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3">
                        <input
                          type="radio"
                          name="visibility"
                          checked={status === "DRAFT"}
                          onChange={() => setStatus("DRAFT")}
                          className="accent-[#13342F]"
                        />
                        <span className="font-mono-label text-[11px] font-semibold">
                          DRAFT (HIDDEN)
                        </span>
                      </label>
                    </div>
                    <label className="mt-3 flex cursor-pointer items-center gap-2.5 rounded border border-[#D8D2C5] bg-[#FAF6EE] p-3">
                      <input
                        type="checkbox"
                        checked={isSeasonal}
                        onChange={(e) => setIsSeasonal(e.target.checked)}
                        className="accent-[#13342F]"
                      />
                      <span className="font-mono-label text-[11px] font-semibold">
                        SHOW IN SEASONAL RELEASES (&ldquo;CHECK NEW BLENDS&rdquo;)
                      </span>
                    </label>
                  </div>
                </div>
              )}
            </div>

            {/* Right Live Preview Column */}
            <div className="lg:col-span-5">
              <div className="sticky top-24 rounded-lg border border-[#D8D2C5] bg-white p-6">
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
                    src={images[0] || imageUrl || ARTWORK_OPTIONS[0]}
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
                      {name || "Untitled"}
                    </h3>
                    <span className="font-mono-label text-sm font-semibold text-[#994828]">
                      {formatINR(
                        applyDiscount(
                          Number(price || 0),
                          Number(discountPercent || 0)
                        )
                      )}
                      {Number(discountPercent || 0) > 0 && (
                        <span className="ml-1.5 text-xs text-[#5C6B67] line-through">
                          {formatINR(Number(price || 0))}
                        </span>
                      )}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#4C5C58]">
                    {tastingNotes}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AdminGuard>
  );
}
