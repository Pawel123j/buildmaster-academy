"use client";

import Link from "next/link";
import { type KeyboardEvent, useRef, useState } from "react";
import { Cpu, Github, Menu, X } from "lucide-react";

// Adresy, a nie kotwice na stronie głównej: każde narzędzie da się dzięki
// temu podlinkować wprost. Strona główna nadal pokazuje wszystkie sekcje
// po kolei i zachowuje swoje identyfikatory (#guide, #checker, ...), więc
// stare odnośniki z kotwicami nadal działają.
const navItems = [
  { href: "/guide", label: "Guide" },
  { href: "/compatibility", label: "Checker" },
  { href: "/budgets", label: "Budgets" },
  { href: "/quiz", label: "Quiz" },
  { href: "/project", label: "Project" }
];

export function AppHeader() {
  const [isOpen, setIsOpen] = useState(false);
  const menuButton = useRef<HTMLButtonElement>(null);

  // Escape zamyka menu i oddaje fokus przyciskowi, żeby użytkownik klawiatury
  // nie został w znikającej liście.
  function closeOnEscape(event: KeyboardEvent) {
    if (event.key === "Escape" && isOpen) {
      setIsOpen(false);
      menuButton.current?.focus();
    }
  }

  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-ink/82 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="BuildMaster Academy home">
          <span className="grid size-10 place-items-center rounded-lg border border-violetline/50 bg-violetline/18 shadow-glow">
            <Cpu className="size-5 text-mint" aria-hidden="true" />
          </span>
          <span className="leading-tight">
            <span className="block text-sm font-semibold uppercase tracking-[0.18em] text-plasma">BuildMaster</span>
            <span className="block text-base font-bold text-white">Academy</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Primary navigation">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 transition hover:bg-white/8 hover:text-white"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            href="/project"
            className="hidden items-center gap-2 rounded-lg border border-white/12 bg-white/6 px-3 py-2 text-sm font-semibold text-white transition hover:border-mint/45 hover:bg-mint/10 sm:flex"
          >
            <Github className="size-4" aria-hidden="true" />
            README
          </Link>
          <button
            ref={menuButton}
            className="grid size-10 place-items-center rounded-lg border border-white/12 bg-white/6 text-slate-200 md:hidden"
            type="button"
            onClick={() => setIsOpen((current) => !current)}
            onKeyDown={closeOnEscape}
            aria-expanded={isOpen}
            aria-controls="mobile-navigation"
            aria-label={isOpen ? "Close navigation menu" : "Open navigation menu"}
            title="Navigation"
          >
            {isOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>
      {isOpen ? (
        <nav
          id="mobile-navigation"
          className="border-t border-white/10 px-4 py-3 md:hidden"
          aria-label="Mobile navigation"
          onKeyDown={closeOnEscape}
        >
          <div className="mx-auto grid max-w-7xl gap-2">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                className="rounded-lg border border-white/10 bg-white/6 px-3 py-3 text-sm font-semibold text-slate-200"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
