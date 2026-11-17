import React, { Suspense } from "react";
import MainLayoutContent from "./main-layout-content";

export default function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Suspense fallback={children}>
      <MainLayoutContent>{children}</MainLayoutContent>
    </Suspense>
  );
}
