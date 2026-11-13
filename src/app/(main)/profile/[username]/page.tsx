import React, { Suspense } from "react";
import { Loader2 } from "lucide-react";
import ProfileContent from "./profile-content";

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex-1 min-w-0 max-w-2xl border-r border-neutral-200 dark:border-neutral-800 min-h-screen py-24 flex items-center justify-center">
          <Loader2 className="w-6 h-6 animate-spin text-amber-600" />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
