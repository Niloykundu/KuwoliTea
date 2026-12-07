import { ensureDb } from "./db";
import { DEFAULT_SITE_CONTENT } from "./default-content";

export interface CachedProduct {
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
  stock: number;
  low_stock_threshold: number;
  lot_code: string;
  tasting_notes: string;
  water_temp: string;
  steep_time: string;
  brew_profile: string;
  image_url: string;
  description?: string;
  images?: string[];
  quantity_options?: Array<{
    label: string;
    price: number;
    pack_count?: number;
    badge?: string;
    image_url?: string;
    images?: string[];
  }>;
  is_combo?: boolean;
  combo_items?: Array<{ name: string; weight: string; qty: number }>;
  discount_percent?: number;
  is_seasonal?: boolean;
  status: string;
  featured_order: number;
  created_at: string;
}

export interface CachedSlide {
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

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

declare global {
  var __kuwoliDataCache:
    | {
        products?: CacheEntry<CachedProduct[]>;
        slides?: CacheEntry<CachedSlide[]>;
        content?: CacheEntry<Record<string, unknown>>;
      }
    | undefined;
}

const DATA_TTL_MS = 60 * 1000;

function getCacheStore() {
  if (!globalThis.__kuwoliDataCache) {
    globalThis.__kuwoliDataCache = {};
  }
  return globalThis.__kuwoliDataCache;
}

export function invalidateDataCache(
  scope: "products" | "slides" | "content" | "all" = "all"
) {
  const store = getCacheStore();
  if (scope === "all" || scope === "products") store.products = undefined;
  if (scope === "all" || scope === "slides") store.slides = undefined;
  if (scope === "all" || scope === "content") store.content = undefined;
}

export async function getPublishedProducts(): Promise<CachedProduct[]> {
  const store = getCacheStore();
  if (store.products && store.products.expiresAt > Date.now()) {
    return store.products.data;
  }
  const pool = await ensureDb();
  const res = await pool.query(
    "SELECT * FROM products WHERE status = 'PUBLISHED' ORDER BY featured_order ASC, id ASC"
  );
  const rows = res.rows as CachedProduct[];
  store.products = { data: rows, expiresAt: Date.now() + DATA_TTL_MS };
  return rows;
}

export async function getHeroSlides(): Promise<CachedSlide[]> {
  const store = getCacheStore();
  if (store.slides && store.slides.expiresAt > Date.now()) {
    return store.slides.data;
  }
  const pool = await ensureDb();
  const res = await pool.query(
    "SELECT * FROM hero_slides ORDER BY sort_order ASC, id ASC"
  );
  const rows = res.rows as CachedSlide[];
  store.slides = { data: rows, expiresAt: Date.now() + DATA_TTL_MS };
  return rows;
}

export async function getSiteContent(): Promise<Record<string, unknown>> {
  const store = getCacheStore();
  if (store.content && store.content.expiresAt > Date.now()) {
    return store.content.data;
  }
  const pool = await ensureDb();
  const res = await pool.query("SELECT key, value FROM site_content");
  const content: Record<string, unknown> = { ...DEFAULT_SITE_CONTENT };
  for (const row of res.rows) {
    const base = content[row.key];
    if (
      base &&
      typeof base === "object" &&
      !Array.isArray(base) &&
      row.value &&
      typeof row.value === "object" &&
      !Array.isArray(row.value)
    ) {
      content[row.key] = { ...base, ...row.value };
    } else {
      content[row.key] = row.value;
    }
  }
  store.content = { data: content, expiresAt: Date.now() + DATA_TTL_MS };
  return content;
}
