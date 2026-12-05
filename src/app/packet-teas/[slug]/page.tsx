import { notFound } from "next/navigation";
import { ProductDetailClient } from "@/components/ProductDetailClient";
import { getPublishedProducts } from "@/lib/data-cache";

export const dynamic = "force-dynamic";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const products = await getPublishedProducts();
  const product = products.find(
    (p) => p.slug === slug || String(p.id) === slug
  );

  if (!product) {
    notFound();
  }

  return <ProductDetailClient product={product} />;
}
