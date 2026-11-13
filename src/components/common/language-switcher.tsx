"use client";

import React from "react";
import { useTranslation, type Locale } from "@/context/language-context";
import { Globe } from "lucide-react";

export function LanguageSwitcher() {
  const { locale, setLocale } = useTranslation();

  return (
    <div className="flex items-center gap-1 text-xs font-medium text-neutral-600 dark:text-neutral-400 bg-neutral-100 dark:bg-neutral-800 rounded-full p-1 border border-neutral-200 dark:border-neutral-700">
      <Globe className="w-3.5 h-3.5 ml-1 text-neutral-500" />
      <button
        onClick={() => setLocale("en")}
        className={`px-2 py-0.5 rounded-full transition-all ${
          locale === "en"
            ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white font-semibold shadow-xs"
            : "hover:text-neutral-900 dark:hover:text-white"
        }`}
      >
        EN
      </button>
      <button
        onClick={() => setLocale("id")}
        className={`px-2 py-0.5 rounded-full transition-all ${
          locale === "id"
            ? "bg-white dark:bg-neutral-900 text-neutral-900 dark:text-white font-semibold shadow-xs"
            : "hover:text-neutral-900 dark:hover:text-white"
        }`}
      >
        ID
      </button>
    </div>
  );
}
