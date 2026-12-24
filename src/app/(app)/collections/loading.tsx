import { SkeletonCard } from "@/components/Futuristic";

export default function Loading() {
  return (
    <div className="space-y-10">
      <div className="shimmer h-32 w-full rounded-3xl" />
      {[0, 1].map((section) => (
        <div key={section} className="space-y-5">
          <div className="shimmer h-5 w-48 rounded-lg" />
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {Array.from({ length: 8 }).map((_, index) => (
              <div key={index} className="shimmer h-32 rounded-2xl" />
            ))}
          </div>
        </div>
      ))}
      <div className="flex gap-5 overflow-hidden">
        {Array.from({ length: 5 }).map((_, index) => (
          <SkeletonCard key={index} />
        ))}
      </div>
    </div>
  );
}
