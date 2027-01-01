import { Cpu, Layers } from "lucide-react";
import { EVENT_INFO } from "@/lib/config";
import { BlueprintReveal } from "@/components/motion/BlueprintReveal";

export function MegahackBand() {
  return (
    <section
      aria-labelledby="megahack-heading"
      className="bg-charcoal text-off-white blueprint-grid-dark border-b-2 border-charcoal"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7">
            <p className="font-mono text-xs uppercase tracking-widest text-sunny-yellow mb-2">
              Associated Poster Title
            </p>
            <h2
              id="megahack-heading"
              className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white"
            >
              {EVENT_INFO.associatedEvent}
            </h2>
            <div className="max-w-xs mt-3 mb-4">
              <BlueprintReveal colorClass="bg-sunny-yellow" />
            </div>
            <p className="text-sm sm:text-base text-off-white/80 leading-relaxed max-w-2xl">
              Featured alongside MEGALEIO 2027 across two confirmed tracks listed on the
              event poster. Duration, problem statements, team-size rules, and submission
              guidelines remain to be announced by the organizers.
            </p>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-4">
            <div className="border-2 border-electric-blue bg-charcoal-soft p-5 rounded-[4px]">
              <Layers className="h-6 w-6 text-sunny-yellow mb-3" aria-hidden="true" />
              <h3 className="font-display text-xl font-bold text-white">Software</h3>
              <p className="text-xs text-off-white/70 mt-1">Track details to be announced</p>
            </div>
            <div className="border-2 border-brick-red bg-charcoal-soft p-5 rounded-[4px]">
              <Cpu className="h-6 w-6 text-sunny-yellow mb-3" aria-hidden="true" />
              <h3 className="font-display text-xl font-bold text-white">Hardware</h3>
              <p className="text-xs text-off-white/70 mt-1">Track details to be announced</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
