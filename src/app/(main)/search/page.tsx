import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import SearchContent from "./search-content";

export default function SearchPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center text-neutral-500"
          role="status"
          aria-label="Loading search"
        >
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" aria-hidden="true" />
        </div>
      }
    >
      <SearchContent />
    </Suspense>
  );
}
