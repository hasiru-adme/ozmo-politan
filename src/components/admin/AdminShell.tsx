"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  LifeBuoy,
  Mail,
  ScrollText,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import NotificationBell from "@/components/NotificationBell";

type NavItem = { href: string; label: string; icon: typeof Users; badgeKey?: "tickets" | "contacts" };

const NAV: NavItem[] = [
  { href: "/admin", label: "Overview", icon: LayoutDashboard },
  { href: "/admin/clients", label: "Clients", icon: Users },
  { href: "/admin/projects", label: "Projects", icon: FolderKanban },
  { href: "/admin/tickets", label: "Tickets", icon: LifeBuoy, badgeKey: "tickets" },
  { href: "/admin/contacts", label: "Contacts", icon: Mail, badgeKey: "contacts" },
  { href: "/admin/bookings", label: "Bookings", icon: Mail },
  { href: "/admin/managers", label: "Client managers", icon: Users },
  { href: "/admin/audit-log", label: "Audit log", icon: ScrollText },
];

export default function AdminShell({
  user,
  badges,
  children,
}: {
  user: { name: string | null; email: string };
  badges: { tickets: number; contacts: number };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const isActive = (href: string) =>
    href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(href + "/");

  const initial = (user.name || user.email).charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-bg text-ink lg:flex">
      {/* mobile backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-30 bg-charcoal/50 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 flex-col bg-charcoal text-white transition-transform duration-200 lg:sticky lg:top-0 lg:h-screen lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-14 items-center justify-between px-5">
          <Link href="/admin" className="flex items-center gap-2" onClick={() => setOpen(false)}>
            <span className="h-2.5 w-2.5 rounded-full bg-accent" />
            <span className="text-base font-semibold tracking-tight">Ozmopolitan</span>
            <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-white/70">
              Admin
            </span>
          </Link>
          <button
            className="rounded-lg p-1.5 text-white/70 hover:bg-white/10 lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close menu"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Admin navigation">
          {NAV.map(({ href, label, icon: Icon, badgeKey }) => {
            const active = isActive(href);
            const count = badgeKey ? badges[badgeKey] : 0;
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setOpen(false)}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                  active ? "bg-white/10 font-medium text-white" : "text-white/70 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon size={17} className={active ? "text-accent" : ""} />
                <span className="flex-1">{label}</span>
                {count > 0 && (
                  <span className="min-w-5 rounded-full bg-accent px-1.5 text-center text-[11px] font-semibold leading-5 text-ink">
                    {count > 99 ? "99+" : count}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="flex items-center gap-3 rounded-lg px-2 py-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-accent text-sm font-semibold text-ink">
              {initial}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{user.name || user.email}</p>
              {user.name && <p className="truncate text-xs text-white/50">{user.email}</p>}
            </div>
          </div>
          <form action="/api/auth/logout" method="POST">
            <button className="mt-1 flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-white/70 transition hover:bg-white/5 hover:text-white">
              <LogOut size={17} />
              Log out
            </button>
          </form>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-line bg-bg/85 px-4 backdrop-blur lg:justify-end lg:px-8">
          <button
            className="rounded-lg p-2 text-ink hover:bg-soft lg:hidden"
            onClick={() => setOpen(true)}
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
          <NotificationBell />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
