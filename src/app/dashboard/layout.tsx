"use client";

import {
  Activity,
  ChevronDown,
  CreditCard,
  Grid3X3,
  LayoutDashboard,
  LogOut,
  Settings,
  Shield,
  User,
  Users,
  Wifi,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { type ReactNode } from "react";

const navItems = [
  { label: "Overview", href: "/dashboard", icon: LayoutDashboard },
  { label: "Virtual Key Vault", href: "/dashboard/keys", icon: Shield },
  { label: "Client Bill-Back", href: "/dashboard/billing", icon: CreditCard },
  { label: "Watchdog Alerts", href: "/dashboard/alerts", icon: Activity },
  { label: "Developer Budgets", href: "/dashboard/budgets", icon: Users },
  { label: "Settings", href: "/dashboard/settings", icon: Settings },
];

function NavLink({
  href,
  icon: Icon,
  label,
  isActive,
}: {
  href: string;
  icon: typeof LayoutDashboard;
  label: string;
  isActive: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
        isActive
          ? "bg-[#F5F2EB] text-[#1C1615]"
          : "text-[#8A7E73] hover:bg-[#F5F2EB] hover:text-[#1C1615]"
      }`}
    >
      <Icon className="h-4 w-4 flex-shrink-0" />
      {label}
    </Link>
  );
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();

  return (
    <div className="flex h-screen bg-[#FDFBF7]">
      {/* ─── Sidebar ─── */}
      <aside className="flex w-60 flex-col border-r border-[#E5E0D8] bg-white">
        {/* Workspace Selector */}
        <div className="flex items-center gap-2 border-b border-[#E5E0D8] px-4 py-3.5">
          <Grid3X3 className="h-4 w-4 text-[#C36B4F]" />
          <span className="text-sm font-semibold text-[#1C1615]">Sienna</span>
          <div className="ml-auto flex items-center gap-1 rounded-md border border-[#E5E0D8] px-2.5 py-1 text-xs font-medium text-[#1C1615]">
            Acme Agency
            <ChevronDown className="h-3 w-3 text-[#8A7E73]" />
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 space-y-1 px-3 py-4">
          {navItems.map((item) => (
            <NavLink
              key={item.href}
              href={item.href}
              icon={item.icon}
              label={item.label}
              isActive={
                item.href === "/dashboard"
                  ? pathname === "/dashboard"
                  : pathname.startsWith(item.href)
              }
            />
          ))}
        </nav>

        {/* User Profile & Logout */}
        <div className="border-t border-[#E5E0D8] px-3 py-3">
          <div className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#1C1615]">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#F5F2EB] text-xs font-medium text-[#7A8B7B]">
              AJ
            </div>
            <div className="flex-1 truncate">
              <p className="text-sm font-medium leading-tight">Aysha J.</p>
              <p className="text-xs text-[#8A7E73]">Admin</p>
            </div>
            <button
              type="button"
              onClick={() => router.push("/")}
              className="rounded p-1 text-[#8A7E73] transition-colors hover:bg-[#F5F2EB] hover:text-[#C34F4F]"
              title="Log out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* ─── Right Area ─── */}
      <div className="flex flex-1 flex-col">
        {/* ─── Top Bar ─── */}
        <header className="flex items-center justify-between border-b border-[#E5E0D8] bg-white px-6 py-3">
          <div className="flex items-center gap-2 text-sm text-[#8A7E73]">
            <span className="font-medium text-[#1C1615]">Acme Agency</span>
            <span className="text-[#E5E0D8]">/</span>
            <span>Overview</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#7A8B7B] opacity-40" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#7A8B7B]" />
            </span>
            <span className="text-xs font-medium text-[#7A8B7B]">
              Gateway: Online
            </span>
          </div>
        </header>

        {/* ─── Page Content ─── */}
        <main className="flex-1 overflow-y-auto px-6 py-6">{children}</main>
      </div>
    </div>
  );
}
