import type { Metadata } from "next";
import "./globals.css";
import { QueryProvider } from "@/providers/query-provider";
import { LanguageProvider } from "@/context/language-context";
import { AuthProvider } from "@/context/auth-context";

export const metadata: Metadata = {
  title: "Racik: Komunitas & Presisi Resep Minuman",
  description:
    "Temukan, catat, dan bagikan resep minuman bersama komunitas peracik kopi, teh, dan mixologi.",
  icons: {
    icon: "/favicon.ico",
  },
  other: {
    "site-kind": "software",
    "page-type": "software",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="h-full antialiased" data-type="software">
      <body className="min-h-full flex flex-col bg-white dark:bg-neutral-900 text-neutral-900 dark:text-neutral-100 font-sans">
        <QueryProvider>
          <LanguageProvider>
            <AuthProvider>{children}</AuthProvider>
          </LanguageProvider>
        </QueryProvider>
      </body>
    </html>
  );
}
