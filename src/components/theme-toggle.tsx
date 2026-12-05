"use client";

import { useEffect, useState } from "react";
import { buttonSecondaryClass } from "@/lib/styles";

export function ThemeToggle() {
  const [label, setLabel] = useState("Theme");

  useEffect(() => {
    setLabel(document.documentElement.classList.contains("dark") ? "Light mode" : "Dark mode");
  }, []);

  function toggle() {
    const nextDark = !document.documentElement.classList.contains("dark");
    document.documentElement.classList.toggle("dark", nextDark);
    localStorage.setItem("theme", nextDark ? "dark" : "light");
    setLabel(nextDark ? "Light mode" : "Dark mode");
  }

  return (
    <button type="button" className={buttonSecondaryClass} onClick={toggle} aria-pressed={label === "Light mode"}>
      {label}
    </button>
  );
}
