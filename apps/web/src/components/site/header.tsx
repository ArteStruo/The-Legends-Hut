"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, ShoppingBag } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Logo } from "@/components/site/logo";
import { navLinks, site } from "@/lib/site";
import { basketTotals, useBasket } from "@/store/basket";
import { cn } from "@/lib/utils";

export function Header() {
  const pathname = usePathname();
  const lines = useBasket((s) => s.lines);
  const setOpen = useBasket((s) => s.setOpen);
  const { count } = basketTotals(lines);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/75">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4 sm:h-18 sm:px-6">
        <Sheet>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="-ml-2 lg:hidden" aria-label="Open menu">
              <Menu className="size-6" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[85vw] max-w-xs bg-background">
            <SheetHeader>
              <SheetTitle className="font-display text-2xl uppercase">
                The Legends <span className="text-gold">Hut</span>
              </SheetTitle>
              <SheetDescription>{site.tagline}</SheetDescription>
            </SheetHeader>
            <nav className="flex flex-col px-4" aria-label="Mobile">
              {[{ href: "/", label: "Home" }, ...navLinks].map((l) => (
                <SheetClose asChild key={l.href}>
                  <Link
                    href={l.href}
                    aria-current={pathname === l.href ? "page" : undefined}
                    className={cn(
                      "flex min-h-12 items-center border-b border-white/10 font-display text-xl font-semibold tracking-wide uppercase transition-colors hover:text-gold",
                      (l.href === "/" ? pathname === "/" : isActive(l.href)) && "text-gold",
                    )}
                  >
                    {l.label}
                  </Link>
                </SheetClose>
              ))}
            </nav>
            <div className="mt-auto flex flex-col gap-3 p-4">
              <SheetClose asChild>
                <Button asChild size="lg">
                  <Link href="/menu">Order online</Link>
                </Button>
              </SheetClose>
              <SheetClose asChild>
                <Button asChild size="lg" variant="outline">
                  <Link href="/rooms">Reserve a room</Link>
                </Button>
              </SheetClose>
              <a
                href={`tel:${site.phone.tel}`}
                className="flex min-h-11 items-center justify-center gap-2 text-sm text-muted-foreground hover:text-foreground"
              >
                <Phone className="size-4" aria-hidden="true" /> {site.phone.display}
              </a>
            </div>
          </SheetContent>
        </Sheet>

        <Logo />

        <nav className="ml-6 hidden items-center gap-1 lg:flex" aria-label="Main">
          {navLinks.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={isActive(l.href) ? "page" : undefined}
              className={cn(
                "relative inline-flex min-h-11 items-center px-3 font-display text-[1.05rem] font-semibold tracking-wider uppercase text-foreground/80 transition-colors hover:text-foreground",
                "after:absolute after:inset-x-3 after:bottom-1.5 after:h-0.5 after:origin-left after:scale-x-0 after:bg-gold after:transition-transform after:duration-200",
                isActive(l.href) && "text-foreground after:scale-x-100",
              )}
            >
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-2">
          <Button asChild variant="outline" className="hidden md:inline-flex">
            <Link href="/rooms">Reserve</Link>
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="relative"
            onClick={() => setOpen(true)}
            aria-label={`Open basket, ${count} ${count === 1 ? "item" : "items"}`}
          >
            <ShoppingBag className="size-6" />
            {count > 0 && (
              <span className="absolute top-1 right-0.5 flex min-w-5 items-center justify-center rounded-full bg-gold px-1 text-xs leading-5 font-bold text-primary-foreground">
                {count}
              </span>
            )}
          </Button>
          <Button asChild className="hidden sm:inline-flex">
            <Link href="/menu">Order now</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
