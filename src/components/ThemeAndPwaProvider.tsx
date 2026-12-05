"use client";

import React, { useEffect } from "react";
import { useVaultStore } from "@/store/useVaultStore";

export function ThemeAndPwaProvider({ children }: { children: React.ReactNode }) {
  const hydrate = useVaultStore((s) => s.hydrate);
  const theme = useVaultStore((s) => s.theme);
  const setCommandOpen = useVaultStore((s) => s.setCommandOpen);

  useEffect(() => {
    hydrate();
  }, [hydrate]);

  // Apply theme class to <html>
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");

    const applyTheme = () => {
      const isDark =
        theme === "dark" || (theme === "system" && mediaQuery.matches);
      root.classList.toggle("dark", isDark);
    };

    applyTheme();
    mediaQuery.addEventListener("change", applyTheme);
    return () => mediaQuery.removeEventListener("change", applyTheme);
  }, [theme]);

  // Register Service Worker for full offline PWA support
  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => undefined);
    }
  }, []);

  // Global Cmd/Ctrl + K keyboard shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        const open = useVaultStore.getState().commandOpen;
        setCommandOpen(!open);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [setCommandOpen]);

  return <>{children}</>;
}
