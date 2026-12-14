import { SEOHead } from "@/components/services/SEOHead";
import { getServiceContent } from "@/data/serviceContent";
import { serviceHighlights } from "@/data/serviceWork";
import { ScrollHero, WorkArch } from "./WorkScenes";
import { LiveSites } from "./LiveSites";
import { CapabilityStack, ClosingZoom, EcosystemRows, FormulaCollide, ProcessRail, StatsBurst } from "./StoryScenes";

interface Props {
  slug: string;
  seo: { title: string; description: string; path: string };
  /** Heading over the work spiral: plain part + italic chrome part. */
  workTitle: [string, string];
}

/**
 * One scroll-driven template for all six service pages, so every page moves
 * the same way. The client work comes first, straight after the hero.
 *
 *   hero (headline scatters, work flies out)
 *   → the work: six highlights fanned in an arch
 *   → capabilities stacking like a deck → process rail → numbers
 *   → "how it connects" collision → the other services → closing zoom
 */
export function ServiceScrollPage({ slug, seo, workTitle }: Props) {
  const content = getServiceContent(slug);
  const work = serviceHighlights[slug] ?? [];
  return (
    <>
      <SEOHead title={seo.title} description={seo.description} path={seo.path} />
      <ScrollHero content={content} work={work} />
      <WorkArch work={work} title={workTitle} ratio={slug === "meta-ads" ? 1.25 : 1.5} />
      {slug === "website-design-development" && <LiveSites />}
      <CapabilityStack content={content} />
      <ProcessRail content={content} />
      <StatsBurst content={content} />
      <FormulaCollide content={content} />
      <EcosystemRows currentSlug={slug} />
      <ClosingZoom content={content} />
    </>
  );
}
