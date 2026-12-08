"use client";

import { useEffect } from "react";

export function TextReveals() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;

    const observer = new IntersectionObserver((entries) => {
      for (const { isIntersecting, target } of entries) {
        if (target.getAttribute("data-text-reveal") === "replay") {
          target.toggleAttribute("data-text-outside", !isIntersecting);
          continue;
        }
        if (!isIntersecting) continue;
        target.setAttribute("data-text-seen", "");
        observer.unobserve(target);
      }
    }, { rootMargin: "0px 0px -3% 0px" });

    document.querySelectorAll("[data-text-reveal]").forEach((element) => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  return null;
}
