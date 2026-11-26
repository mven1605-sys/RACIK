import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import OnboardingContent from "./onboarding-content";

export default function OnboardingPage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center text-neutral-500"
          role="status"
          aria-label="Loading onboarding page"
        >
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" aria-hidden="true" />
        </div>
      }
    >
      <OnboardingContent />
    </Suspense>
  );
}
