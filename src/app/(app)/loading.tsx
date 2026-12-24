import { SkeletonList, SkeletonRail } from "@/components/Futuristic";

export default function Loading() {
  return (
    <div className="space-y-12">
      <div className="shimmer h-[260px] w-full rounded-3xl sm:h-[300px]" />
      <SkeletonRail />
      <SkeletonList rows={7} />
      <SkeletonRail />
    </div>
  );
}
