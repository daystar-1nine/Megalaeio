import type { Metadata } from "next";
import { fetchGallery } from "@/lib/server-api";
import { GalleryGrid } from "@/components/gallery/GalleryGrid";
import { HeroFallbackArt } from "@/components/home/HeroFallbackArt";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";
import { EVENT_INFO } from "@/lib/config";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Gallery",
  description: `Approved photographs and visual media for ${EVENT_INFO.name}.`,
};

export default async function GalleryPage() {
  const items = await fetchGallery();

  return (
    <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="max-w-3xl mb-6">
        <p className="font-mono text-xs uppercase tracking-widest text-electric-blue mb-1.5">
          Approved Media
        </p>
        <h1 className="font-display text-4xl sm:text-5xl font-bold text-charcoal tracking-tight">
          Gallery
        </h1>
        <p className="mt-3 text-base text-ink-muted leading-relaxed">
          Only institution-approved photographs and event artwork are published here.
        </p>
      </div>
      <BlueprintReveal className="mb-10" />

      {items.length === 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-2 border-charcoal bg-surface p-8 sm:p-10 rounded-[4px]">
          <div className="lg:col-span-7">
            <h2 className="font-display text-2xl font-bold text-charcoal">
              Official photographs will be added once approved
            </h2>
            <p className="mt-3 text-sm sm:text-base text-ink-muted leading-relaxed">
              No synthetic or fabricated past-edition photos are displayed. The modular isometric
              diagram alongside represents the original design concept created for {EVENT_INFO.name}.
            </p>
          </div>
          <div className="lg:col-span-5 aspect-[5/4]">
            <HeroFallbackArt />
          </div>
        </div>
      ) : (
        <GalleryGrid items={items} />
      )}
    </div>
  );
}
