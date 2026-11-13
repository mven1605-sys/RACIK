import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import ExploreContent from "./explore-content";

export default function ExplorePage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center text-neutral-500"
          role="status"
          aria-label="Loading explore"
        >
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" aria-hidden="true" />
        </div>
      }
    >
      <ExploreContent />
    </Suspense>
  );
}
