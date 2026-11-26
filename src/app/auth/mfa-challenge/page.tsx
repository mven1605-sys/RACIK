import { Suspense } from "react";
import { Loader2 } from "lucide-react";
import MfaChallengeContent from "./mfa-challenge-content";

export default function MfaChallengePage() {
  return (
    <Suspense
      fallback={
        <div
          className="min-h-screen flex items-center justify-center text-neutral-500"
          role="status"
          aria-label="Loading authentication challenge"
        >
          <Loader2 className="w-5 h-5 animate-spin text-amber-600" aria-hidden="true" />
        </div>
      }
    >
      <MfaChallengeContent />
    </Suspense>
  );
}
