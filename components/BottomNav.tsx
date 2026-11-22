"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect, useRef } from "react";

const HIDDEN_ROUTES = [
  "/chaat",
  "/scanner",
  "/login",
  "/pricing",
  "/privacy",
  "/terms",
  "/refund",
];

export default function BottomNav() {
  const pathname = usePathname();
  const [isVisible, setIsVisible] = useState(true);
  const lastScrollY = useRef(0);

  // 🔄 අලුත් පිටුවකට මාරු වෙද්දී Bar එක ආපහු පෙන්වීම
  useEffect(() => {
    setIsVisible(true);
    lastScrollY.current = 0;
  }, [pathname]);

  // 📜 Scroll කරන දිශාව අනුව Bar එක Hide / Show කිරීම
  useEffect(() => {
    if (HIDDEN_ROUTES.includes(pathname)) return;

    const handleScroll = () => {
      const currentScrollY = window.scrollY;

      if (currentScrollY <= 20) {
        // පිටුවේ උඩම ඉන්නවා නම් නිතරම පෙන්වන්න
        setIsVisible(true);
      } else if (currentScrollY > lastScrollY.current + 8) {
        // පහළට Scroll කරද්දී Smooth විදියට Hide කරන්න
        setIsVisible(false);
      } else if (currentScrollY < lastScrollY.current - 5) {
        // පොඩ්ඩක් හරි උඩට Scroll කරද්දී ආපහු පෙන්වන්න
        setIsVisible(true);
      }

      lastScrollY.current = currentScrollY;
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [pathname]);

  if (HIDDEN_ROUTES.includes(pathname)) {
    return null;
  }

  const navItems = [
    { name: "Home", href: "/", icon: "🏠" },
    { name: "Theory", href: "/formulas", icon: "📖" },
    { name: "Auto Graph", href: "/grader", icon: "📊" },
    { name: "Account", href: "/login", icon: "👤" },
  ];

  return (
    <div
      className={`fixed bottom-4 left-0 right-0 z-50 flex justify-center px-4 pointer-events-none transition-all duration-300 ease-in-out ${
        isVisible ? "translate-y-0 opacity-100" : "translate-y-24 opacity-0"
      }`}
    >
      <nav
        className={`w-full max-w-sm sm:max-w-md bg-slate-900/90 dark:bg-slate-950/90 backdrop-blur-xl border border-slate-800/80 rounded-full shadow-[0_10px_30px_rgba(0,0,0,0.35)] py-2 px-5 flex justify-around items-center transition-all ${
          isVisible ? "pointer-events-auto" : "pointer-events-none"
        }`}
      >
        {navItems.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));

          return (
            <Link
              key={item.name}
              href={item.href}
              className={`flex flex-col items-center gap-0.5 transition-all ${
                isActive
                  ? "text-blue-400 font-bold scale-105"
                  : "text-slate-400 hover:text-slate-200 opacity-70 hover:opacity-100"
              }`}
            >
              <div
                className={`p-1.5 rounded-2xl transition-all ${
                  isActive
                    ? "bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-md shadow-blue-500/30"
                    : "hover:bg-slate-800/50"
                }`}
              >
                <span className="text-base block">{item.icon}</span>
              </div>
              <span className="text-[10px] font-bold">{item.name}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}