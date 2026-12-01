"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Flame, Leaf, Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { AddToBasket, ItemPrice } from "@/components/menu/add-to-basket";
import { TagBadges } from "@/components/menu/tag-badges";
import type { MenuSection, MenuTag } from "@/data/menu";
import { cn } from "@/lib/utils";

export function MenuBrowser({ sections }: { sections: MenuSection[] }) {
  const [query, setQuery] = useState("");
  const [tags, setTags] = useState<MenuTag[]>([]);
  const q = useDeferredValue(query.trim().toLowerCase());

  const filtered = useMemo(() => {
    return sections
      .map((s) => ({
        ...s,
        categories: s.categories
          .map((c) => ({
            ...c,
            items: c.items.filter(
              (i) =>
                (!q ||
                  i.name.toLowerCase().includes(q) ||
                  c.name.toLowerCase().includes(q) ||
                  i.description?.toLowerCase().includes(q)) &&
                tags.every((t) => i.tags?.includes(t)),
            ),
          }))
          .filter((c) => c.items.length > 0),
      }))
      .filter((s) => s.categories.length > 0);
  }, [sections, q, tags]);

  const resultCount = filtered.reduce(
    (n, s) => n + s.categories.reduce((m, c) => m + c.items.length, 0),
    0,
  );

  // Highlight the section chip for the part of the menu on screen.
  const [active, setActive] = useState<string>();
  const chipsRef = useRef<HTMLUListElement>(null);
  const sectionKey = filtered.map((s) => s.id).join(",");

  useEffect(() => {
    const ids = sectionKey ? sectionKey.split(",") : [];
    const els = ids.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    if (els.length === 0) return;
    const visible = new Map<string, number>();
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => visible.set(e.target.id, e.isIntersecting ? e.boundingClientRect.top : Infinity));
        const current = ids.find((id) => (visible.get(id) ?? Infinity) !== Infinity);
        if (current) setActive(current);
      },
      { rootMargin: "-180px 0px -55% 0px" },
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [sectionKey]);

  useEffect(() => {
    const list = chipsRef.current;
    const chip = list?.querySelector<HTMLElement>(`[data-chip="${active}"]`);
    const scroller = list?.parentElement;
    if (!chip || !scroller) return;
    const left = chip.offsetLeft - scroller.clientWidth / 2 + chip.clientWidth / 2;
    scroller.scrollTo({ left, behavior: "smooth" });
  }, [active]);

  const toggleTag = (t: MenuTag) =>
    setTags((cur) => (cur.includes(t) ? cur.filter((x) => x !== t) : [...cur, t]));

  return (
    <div>
      {/* Sticky toolbar */}
      <div className="sticky top-16 z-30 border-b border-white/10 bg-background/95 backdrop-blur sm:top-18">
        <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
          <div className="flex items-center gap-2 md:gap-3">
            <div className="relative min-w-0 flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <label htmlFor="menu-search" className="sr-only">Search the menu</label>
              <Input
                id="menu-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search dishes, e.g. biriyani, mojito"
                className="pl-9"
                autoComplete="off"
              />
            </div>
            <div className="flex gap-2" role="group" aria-label="Filter by dietary tag">
              <FilterChip active={tags.includes("veg")} onClick={() => toggleTag("veg")}>
                <Leaf className="size-4" aria-hidden="true" /> Vegetarian<span className="hidden md:inline"></span>
              </FilterChip>
              <FilterChip active={tags.includes("spicy")} onClick={() => toggleTag("spicy")}>
                <Flame className="size-4" aria-hidden="true" /> <span className="hidden sm:inline">Spicy</span>
                <span className="sr-only sm:hidden">Spicy</span>
              </FilterChip>
            </div>
          </div>
          <nav aria-label="Menu sections" className="-mx-4 mt-3 overflow-x-auto px-4 [scrollbar-width:none] sm:-mx-6 sm:px-6">
            <ul ref={chipsRef} className="flex gap-2 whitespace-nowrap">
              {filtered.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    data-chip={s.id}
                    aria-current={active === s.id ? "true" : undefined}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full border px-4 font-display text-sm font-semibold tracking-wider uppercase transition-colors hover:border-gold hover:text-gold",
                      active === s.id ? "border-gold bg-gold text-primary-foreground hover:text-primary-foreground" : "border-white/15",
                    )}
                  >
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {resultCount} {resultCount === 1 ? "dish" : "dishes"} shown
      </p>

      <div className="mx-auto max-w-6xl px-4 pb-32 sm:px-6">
        {filtered.length === 0 && (
          <div className="flex flex-col items-center gap-4 py-24 text-center">
            <p className="text-lg">No dishes match your search.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setTags([]);
              }}
              className="inline-flex min-h-11 items-center gap-2 font-semibold text-gold hover:text-gold-soft"
            >
              <X className="size-4" aria-hidden="true" /> Clear search and filters
            </button>
          </div>
        )}

        {filtered.map((section) => (
          <section key={section.id} id={section.id} aria-labelledby={`${section.id}-h`} className="scroll-mt-44 pt-14">
            <h2 id={`${section.id}-h`} className="text-4xl font-bold sm:text-5xl">
              {section.name}
            </h2>
            <div className="mt-6 grid gap-x-12 gap-y-10 lg:grid-cols-2">
              {section.categories.map((cat) => (
                <div key={cat.id} className={cn(section.categories.length === 1 && "lg:col-span-2")}>
                  <div className="border-b border-gold/40 pb-2">
                    <h3 className="text-2xl font-bold text-gold">{cat.name}</h3>
                    {cat.note && <p className="text-sm text-muted-foreground">{cat.note}</p>}
                  </div>
                  <ul className="divide-y divide-white/10">
                    {cat.items.map((item) => (
                      <li key={item.id} className="flex items-start gap-3 py-4 sm:gap-4">
                        {item.image && (
                          <div className="relative size-16 shrink-0 overflow-hidden rounded-md border border-white/10 sm:size-20">
                            <Image src={item.image} alt={item.name} fill sizes="80px" className="object-cover" />
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold leading-snug">
                            {item.name} <TagBadges tags={item.tags} />
                          </p>
                          {item.description && (
                            <p className="mt-0.5 text-muted-foreground">{item.description}</p>
                          )}
                          <ItemPrice item={item} />
                          {item.variants && <AddToBasket item={item} className="mt-2 justify-between" />}
                        </div>
                        {!item.variants && <AddToBasket item={item} className="shrink-0" />}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        ))}

        <p className="pt-14 text-center text-sm text-muted-foreground">All prices in LKR.</p>
      </div>
    </div>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={cn(
        "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md border px-3 text-sm font-semibold transition-colors sm:px-4",
        active ? "border-white bg-white text-background" : "border-white/15 hover:border-white/40",
      )}
    >
      {children}
    </button>
  );
}
