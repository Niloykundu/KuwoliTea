import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { getPublishedProducts, getSiteContent } from "@/lib/data-cache";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [products, content] = await Promise.all([
    getPublishedProducts(),
    getSiteContent(),
  ]);
  const product = products.find(
    (p) => p.slug === slug || String(p.id) === slug
  );

  if (!product) {
    notFound();
  }

  const shippingCfg = content.shipping_settings as
    | { free_delivery_threshold?: number }
    | undefined;
  const freeDeliveryThreshold = Math.max(
    0,
    Number(shippingCfg?.free_delivery_threshold ?? 999)
  );

  return (
    <ProductDetailClient
      product={product}
      freeDeliveryThreshold={freeDeliveryThreshold}
    />
  );
}
