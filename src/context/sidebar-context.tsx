"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

interface SidebarContextType {
  isExpanded: boolean;
  isMobileDrawerOpen: boolean;
  toggleExpanded: () => void;
  setExpanded: (expanded: boolean) => void;
  openMobileDrawer: () => void;
  closeMobileDrawer: () => void;
  toggleMobileDrawer: () => void;
}

const SidebarContext = createContext<SidebarContextType | undefined>(undefined);

const STORAGE_KEY = "racik_sidebar_expanded";

export function SidebarProvider({ children }: { children: React.ReactNode }) {
  // Start with false (collapsed) for SSR and initial render to prevent hydration mismatch
  const [isExpanded, setIsExpanded] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);

  // Restore saved preference safely after hydration
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(STORAGE_KEY);
        if (saved !== null) {
          setIsExpanded(saved === "true");
        }
      } catch {
        // LocalStorage unavailable
      }
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  // Save preference on change
  const setExpanded = useCallback((expanded: boolean) => {
    setIsExpanded(expanded);
    try {
      localStorage.setItem(STORAGE_KEY, String(expanded));
    } catch {
      // LocalStorage write failed
    }
  }, []);

  const toggleExpanded = useCallback(() => {
    setIsExpanded((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // LocalStorage write failed
      }
      return next;
    });
  }, []);

  const openMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen(true);
  }, []);

  const closeMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen(false);
  }, []);

  const toggleMobileDrawer = useCallback(() => {
    setIsMobileDrawerOpen((prev) => !prev);
  }, []);

  // Handle Escape key to collapse sidebar or close mobile drawer
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (isMobileDrawerOpen) {
          setIsMobileDrawerOpen(false);
        } else if (isExpanded) {
          setExpanded(false);
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded, isMobileDrawerOpen, setExpanded]);

  // Lock body scroll and prevent background interaction when mobile drawer or expanded overlay is open on small viewports
  useEffect(() => {
    if (isMobileDrawerOpen) {
      const originalStyle = window.getComputedStyle(document.body).overflow;
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = originalStyle;
      };
    }
  }, [isMobileDrawerOpen]);

  return (
    <SidebarContext.Provider
      value={{
        isExpanded,
        isMobileDrawerOpen,
        toggleExpanded,
        setExpanded,
        openMobileDrawer,
        closeMobileDrawer,
        toggleMobileDrawer,
      }}
    >
      {children}
    </SidebarContext.Provider>
  );
}

export function useSidebar() {
  const context = useContext(SidebarContext);
  if (!context) {
    throw new Error("useSidebar must be used within a SidebarProvider");
  }
  return context;
}
