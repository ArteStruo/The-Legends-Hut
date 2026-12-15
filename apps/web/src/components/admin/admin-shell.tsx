"use client";

import { createContext, useContext, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  BarChart3,
  BedDouble,
  ClipboardList,
  DoorOpen,
  Inbox,
  KeyRound,
  LogOut,
  Mail,
  Menu as MenuIcon,
  ScrollText,
  Settings,
  UtensilsCrossed,
  Users,
} from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { Toaster } from "@/components/ui/sonner";
import { api, ApiError } from "@/lib/client-api";
import type { StaffUser } from "@/lib/api-types";
import { cn } from "@/lib/utils";
import { AlertWatcher, NotificationToggle, SoundToggle, forgetDevice, useInboxCounts } from "@/components/admin/alerts";

const StaffContext = createContext<StaffUser | null>(null);

export function useStaff() {
  const user = useContext(StaffContext);
  if (!user) throw new Error("useStaff must be used inside the admin shell");
  return user;
}

export const isSuper = (u: StaffUser) => u.role === "SUPER_ADMIN";

type NavItem = { href: string; label: string; icon: typeof Inbox; badge?: "orders" | "bookings" | "inbox"; superOnly?: boolean };

const NAV: { title: string; items: NavItem[] }[] = [
  {
    title: "Daily",
    items: [
      { href: "/admin", label: "Orders", icon: ClipboardList, badge: "orders" },
      { href: "/admin/bookings", label: "Room bookings", icon: BedDouble, badge: "bookings" },
      { href: "/admin/inbox", label: "Inquiries", icon: Inbox, badge: "inbox" },
    ],
  },
  {
    title: "Manage",
    items: [
      { href: "/admin/menu", label: "Menu", icon: UtensilsCrossed },
      { href: "/admin/rooms", label: "Rooms", icon: DoorOpen },
    ],
  },
  {
    title: "Owner",
    items: [
      { href: "/admin/super/sales", label: "Sales", icon: BarChart3, superOnly: true },
      { href: "/admin/super/staff", label: "Staff accounts", icon: Users, superOnly: true },
      { href: "/admin/super/settings", label: "Settings", icon: Settings, superOnly: true },
      { href: "/admin/super/emails", label: "Emails", icon: Mail, superOnly: true },
      { href: "/admin/super/audit", label: "Audit log", icon: ScrollText, superOnly: true },
    ],
  },
];

export function AdminProviders({ children }: { children: React.ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            retry: (count, e) => !(e instanceof ApiError && [401, 403, 404].includes(e.status)) && count < 2,
            refetchOnWindowFocus: true,
            staleTime: 10_000,
          },
        },
      }),
  );
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<StaffUser>("/auth/me") });

  useEffect(() => {
    if (me.error instanceof ApiError && me.error.status === 401) {
      router.replace(`/admin/login?next=${encodeURIComponent(pathname)}`);
    }
  }, [me.error, pathname, router]);

  if (me.isPending || (me.error instanceof ApiError && me.error.status === 401)) {
    return (
      <div className="flex min-h-svh items-center justify-center text-muted-foreground" aria-busy="true">
        Loading the dashboard…
      </div>
    );
  }
  if (me.isError || !me.data) {
    return (
      <div className="flex min-h-svh flex-col items-center justify-center gap-4 px-4 text-center">
        <p className="text-lg">We couldn&apos;t reach the server.</p>
        <Button onClick={() => me.refetch()}>Try again</Button>
      </div>
    );
  }

  const user = me.data;
  const superPage = pathname.startsWith("/admin/super");

  return (
    <StaffContext value={user}>
      <div className="flex min-h-svh">
        <aside className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col border-r border-white/10 bg-surface lg:flex">
          <SideNav user={user} />
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-white/10 bg-background/95 px-4 backdrop-blur lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="Open navigation">
                  <MenuIcon className="size-5" />
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-72 bg-surface p-0">
                <SheetTitle className="sr-only">Dashboard navigation</SheetTitle>
                <SideNav user={user} />
              </SheetContent>
            </Sheet>
            <span className="font-display text-lg font-bold uppercase">
              Legends <span className="text-gold">Admin</span>
            </span>
          </header>
          <main className="flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {superPage && !isSuper(user) ? (
              <div className="rounded-lg border border-white/10 bg-card p-8 text-center">
                <h1 className="text-3xl font-bold">Owner only</h1>
                <p className="mt-2 text-muted-foreground">This page is for the super admin.</p>
              </div>
            ) : (
              children
            )}
          </main>
        </div>
      </div>
      <AlertWatcher />
      <Toaster theme="dark" position="top-right" richColors />
    </StaffContext>
  );
}

function SideNav({ user }: { user: StaffUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const qc = useQueryClient();
  const counts = useInboxCounts();

  const badge = (kind?: NavItem["badge"]) => {
    if (!kind || !counts.data) return 0;
    if (kind === "orders") return counts.data.orders;
    return kind === "bookings" ? counts.data.bookings : counts.data.Inquiries + counts.data.messages;
  };

  const logout = async () => {
    await forgetDevice().catch(() => undefined);
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    qc.clear();
    router.replace("/admin/login");
  };

  const active = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-5 py-5">
        <Link href="/" className="font-display text-xl font-extrabold uppercase" target="_blank">
          The Legends <span className="text-gold">Hut</span>
        </Link>
        <p className="mt-1 text-xs tracking-widest text-muted-foreground uppercase">
          {isSuper(user) ? "Super admin" : "Admin"} dashboard
        </p>
      </div>
      <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Dashboard">
        {NAV.map((group) => {
          const items = group.items.filter((i) => !i.superOnly || isSuper(user));
          if (!items.length) return null;
          return (
            <div key={group.title} className="mb-5">
              <p className="px-3 pb-1 text-xs font-semibold tracking-widest text-muted-foreground uppercase">{group.title}</p>
              <ul>
                {items.map((item) => {
                  const n = badge(item.badge);
                  const Icon = item.icon;
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        aria-current={active(item.href) ? "page" : undefined}
                        className={cn(
                          "flex min-h-11 items-center gap-3 rounded-md px-3 text-sm font-medium transition-colors",
                          active(item.href) ? "bg-gold/15 text-gold" : "text-foreground/80 hover:bg-white/5 hover:text-foreground",
                        )}
                      >
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                        <span className="flex-1">{item.label}</span>
                        {n > 0 && (
                          <span className="rounded-full bg-gold px-2 text-xs leading-5 font-bold text-primary-foreground">
                            {n}
                            <span className="sr-only"> need attention</span>
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-3">
        <p className="truncate px-3 text-sm font-semibold">{user.name}</p>
        <p className="truncate px-3 text-xs text-muted-foreground">{user.email}</p>
        <div className="mt-2">
          <SoundToggle />
          <NotificationToggle />
        </div>
        <div className="mt-1 grid grid-cols-2 gap-2">
          <Button asChild variant="ghost" size="sm">
            <Link href="/admin/account">
              <KeyRound aria-hidden="true" /> Account
            </Link>
          </Button>
          <Button variant="ghost" size="sm" onClick={logout}>
            <LogOut aria-hidden="true" /> Sign out
          </Button>
        </div>
      </div>
    </div>
  );
}
