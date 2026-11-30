"use client";

import { useEffect, useState } from "react";
import { Moon, Sun } from "lucide-react";

type Scheme = "light" | "dark";

export function ThemeToggle() {
  const [renderedScheme, setRenderedScheme] = useState<Scheme>("light");

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");

    const sync = () => {
      let stored: string | null = null;
      try {
        stored = localStorage.getItem("color-scheme");
      } catch {
        stored = null;
      }
      const meta = document.querySelector('meta[name="color-scheme"]');
      if (meta) {
        meta.setAttribute(
          "content",
          stored === "light" || stored === "dark" ? stored : "light dark"
        );
      }
      const effective: Scheme =
        stored === "light" || stored === "dark"
          ? stored
          : mq.matches
          ? "dark"
          : "light";
      setRenderedScheme(effective);
    };

    sync();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "color-scheme") sync();
    };
    mq.addEventListener("change", sync);
    window.addEventListener("storage", handleStorage);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const toggle = () => {
    const mqDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
    const systemScheme: Scheme = mqDark ? "dark" : "light";
    const target: Scheme = renderedScheme === "dark" ? "light" : "dark";

    try {
      if (target === systemScheme) {
        localStorage.removeItem("color-scheme");
      } else {
        localStorage.setItem("color-scheme", target);
      }
    } catch {
      // Ignore storage errors
    }

    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) {
      meta.setAttribute(
        "content",
        target === systemScheme ? "light dark" : target
      );
    }
    setRenderedScheme(target);
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={
        renderedScheme === "dark"
          ? "Switch to light theme"
          : "Switch to dark theme"
      }
      className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-border bg-surface text-foreground hover:bg-surface-muted transition-colors cursor-pointer"
    >
      {renderedScheme === "dark" ? (
        <Sun className="h-4 w-4 text-amber-400" />
      ) : (
        <Moon className="h-4 w-4 text-slate-600" />
      )}
    </button>
  );
}
