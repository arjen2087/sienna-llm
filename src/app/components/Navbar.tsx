"use client";

import { useState } from "react";
import { Menu, X, ArrowUpRight } from "lucide-react";
import Link from "next/link";

const navLinks = [
  { label: "Architecture", href: "#architecture" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
];

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-50 border-b border-[#E5E0D8] bg-[#FDFBF7]/80 backdrop-blur-md">
      <div className="section-padding mx-auto flex h-16 max-w-7xl items-center justify-between">
        {/* Logo */}
        <a href="/" className="font-serif text-xl font-bold tracking-tight text-text-heading">
          Sienna
        </a>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-8 md:flex">
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="text-sm font-medium text-text-muted transition-colors hover:text-terracotta"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Desktop Actions */}
        <div className="hidden items-center gap-3 md:flex">
          <Link
            href="/login"
            className="text-sm font-medium text-text-muted transition-colors hover:text-text-heading"
          >
            Login
          </Link>
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-sm bg-terracotta px-4 py-2 text-sm font-medium text-text-inverse transition-all hover:bg-terracotta-dark"
          >
            Deploy Extension
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {/* Mobile toggle */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="flex items-center justify-center md:hidden"
          aria-label="Toggle navigation"
        >
          {mobileOpen ? (
            <X className="h-5 w-5 text-text-heading" />
          ) : (
            <Menu className="h-5 w-5 text-text-heading" />
          )}
        </button>
      </div>

      {/* Mobile Nav */}
      {mobileOpen && (
        <div className="border-t border-border bg-bg px-4 pb-6 pt-4 md:hidden">
          <nav className="flex flex-col gap-4">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="text-sm font-medium text-text-muted transition-colors hover:text-terracotta"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-text-muted transition-colors hover:text-text-heading"
            >
              Login
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center justify-center gap-1.5 rounded-sm bg-terracotta px-4 py-2.5 text-sm font-medium text-text-inverse transition-all hover:bg-terracotta-dark"
            >
              Deploy Extension
              <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
