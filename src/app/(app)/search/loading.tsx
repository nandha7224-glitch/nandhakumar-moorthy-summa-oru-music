import { SkeletonList } from "@/components/Futuristic";

export default function Loading() {
  return (
    <div className="space-y-8">
      <div className="shimmer h-32 w-full rounded-3xl" />
      <SkeletonList rows={10} />
    </div>
  );
}
