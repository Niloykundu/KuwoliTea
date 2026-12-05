import { HomeClient } from "@/components/HomeClient";
import { getHeroSlides, getPublishedProducts, getSiteContent } from "@/lib/data-cache";
import { DEFAULT_SITE_CONTENT } from "@/lib/default-content";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [products, slides, content] = await Promise.all([
    getPublishedProducts(),
    getHeroSlides(),
    getSiteContent(),
  ]);

  const homeStory =
    (content.home_story as typeof DEFAULT_SITE_CONTENT.home_story | undefined) ||
    DEFAULT_SITE_CONTENT.home_story;

  return (
    <HomeClient
      initialProducts={products}
      initialSlides={slides}
      initialStory={homeStory}
    />
  );
}
