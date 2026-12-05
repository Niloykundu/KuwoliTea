import { PacketTeasClient } from "@/components/PacketTeasClient";
import { getPublishedProducts } from "@/lib/data-cache";

export const dynamic = "force-dynamic";

export default async function PacketTeasPage() {
  const products = await getPublishedProducts();
  return <PacketTeasClient initialProducts={products} />;
}
