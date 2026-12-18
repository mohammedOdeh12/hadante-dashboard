"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

export function LanguageTransition({ children }: { children: ReactNode }) {
  const [toggle, setToggle] = useState<0 | 1 | 2>(0);
  const isFirstRender = useRef(true);

  useEffect(() => {
    const html = document.documentElement;

    const observer = new MutationObserver(() => {
      if (isFirstRender.current) {
        isFirstRender.current = false;
        return;
      }
      setToggle((prev) => (prev === 1 ? 2 : 1));
    });

    observer.observe(html, {
      attributes: true,
      attributeFilter: ["dir", "lang"],
    });

    isFirstRender.current = false;
    return () => observer.disconnect();
  }, []);

  const fadeClass =
    toggle === 1 ? "animate-lang-a" : toggle === 2 ? "animate-lang-b" : "";
  const sweepClass =
    toggle === 1 ? "animate-sweep-a" : toggle === 2 ? "animate-sweep-b" : "opacity-0";

  return (
    <>
      {/* شريط انسيابي رفيع أعلى الشاشة ينطلق باتجاه اللغة المختارة */}
      <div
        aria-hidden="true"
        className={`pointer-events-none fixed inset-x-0 top-0 z-100 h-0.75 bg-primary ltr:origin-left rtl:origin-right ${sweepClass}`}
      />
      <div className={fadeClass}>{children}</div>
    </>
  );
}