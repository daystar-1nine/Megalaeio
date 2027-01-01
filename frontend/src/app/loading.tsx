import { LoadingState } from "@/components/ui/DataState";

export default function Loading() {
  return (
    <div className="mx-auto max-w-[1280px] px-4 py-20">
      <LoadingState label="Loading MEGALEIO 2027..." />
    </div>
  );
}
