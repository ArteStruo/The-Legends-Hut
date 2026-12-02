"use client";

import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Eye, EyeOff, Loader2, Pencil, Plus, Search, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ActionDialog, ErrorNote, PageHeader, StatusPill } from "@/components/admin/ui";
import { selectClass } from "@/components/forms/field";
import { api, ApiError } from "@/lib/client-api";
import { formatLKR } from "@/lib/format";
import { cn } from "@/lib/utils";

type Variant = { id: string; key: string; label: string; price: number };
type Item = {
  id: string;
  categoryId: string;
  name: string;
  description: string | null;
  price: number | null;
  tags: string[];
  image: string | null;
  isAvailable: boolean;
  isPopular: boolean;
  sortOrder: number;
  variants: Variant[];
};
type Category = { id: string; sectionId: string; name: string; note: string | null; isVisible: boolean; items: Item[] };
type Section = { id: string; name: string; categories: Category[] };

const KEY = ["admin-menu"];

export function MenuAdmin() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: KEY, queryFn: () => api<Section[]>("/admin/menu") });
  const [search, setSearch] = useState("");
  const [onlySoldOut, setOnlySoldOut] = useState(false);
  const [editing, setEditing] = useState<Item | "new" | null>(null);
  const [newIn, setNewIn] = useState<string | null>(null);
  const [catEdit, setCatEdit] = useState<Category | "new" | null>(null);

  const patchItem = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<Item> }) => api<Item>(`/admin/menu/items/${id}`, { method: "PATCH", body }),
    onMutate: async ({ id, body }) => {
      // Instant feedback for the sold-out and popular toggles.
      await qc.cancelQueries({ queryKey: KEY });
      const prev = qc.getQueryData<Section[]>(KEY);
      qc.setQueryData<Section[]>(KEY, (data) =>
        data?.map((s) => ({ ...s, categories: s.categories.map((c) => ({ ...c, items: c.items.map((i) => (i.id === id ? { ...i, ...body } : i)) })) })),
      );
      return { prev };
    },
    onError: (e, _v, ctx) => {
      if (ctx?.prev) qc.setQueryData(KEY, ctx.prev);
      toast.error((e as Error).message);
    },
    onSettled: () => void qc.invalidateQueries({ queryKey: KEY }),
  });

  const reorder = useMutation({
    mutationFn: (body: { categoryId: string; ids: string[] }) => api("/admin/menu/reorder", { body }),
    onSettled: () => void qc.invalidateQueries({ queryKey: KEY }),
    onError: (e) => toast.error((e as Error).message),
  });

  const patchCategory = useMutation({
    mutationFn: ({ id, body }: { id: string; body: Partial<Category> }) => api(`/admin/menu/categories/${id}`, { method: "PATCH", body }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: KEY }),
    onError: (e) => toast.error((e as Error).message),
  });

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (q.data ?? []).map((sec) => ({
      ...sec,
      categories: sec.categories
        .map((c) => ({
          ...c,
          items: c.items.filter((i) => (!s || i.name.toLowerCase().includes(s) || c.name.toLowerCase().includes(s)) && (!onlySoldOut || !i.isAvailable)),
        }))
        .filter((c) => c.items.length || (!s && !onlySoldOut)),
    }));
  }, [q.data, search, onlySoldOut]);

  const soldOut = (q.data ?? []).flatMap((s) => s.categories.flatMap((c) => c.items)).filter((i) => !i.isAvailable).length;
  const categories = (q.data ?? []).flatMap((s) => s.categories.map((c) => ({ ...c, sectionName: s.name })));

  const move = (cat: Category, index: number, dir: -1 | 1) => {
    const ids = cat.items.map((i) => i.id);
    const j = index + dir;
    if (j < 0 || j >= ids.length) return;
    [ids[index], ids[j]] = [ids[j], ids[index]];
    qc.setQueryData<Section[]>(KEY, (data) =>
      data?.map((s) => ({ ...s, categories: s.categories.map((c) => (c.id === cat.id ? { ...c, items: ids.map((id) => c.items.find((i) => i.id === id)!) } : c)) })),
    );
    reorder.mutate({ categoryId: cat.id, ids });
  };

  return (
    <div>
      <PageHeader
        title="Menu"
        description="Changes show on the website within seconds. Tap Sold out when a dish runs out; customers can't order it until you switch it back."
        actions={
          <>
            <Button variant="outline" onClick={() => setCatEdit("new")}>
              <Plus aria-hidden="true" /> New category
            </Button>
            <Button onClick={() => setEditing("new")}>
              <Plus aria-hidden="true" /> New item
            </Button>
          </>
        }
      />
      <div className="mb-6 flex flex-wrap items-center gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <label htmlFor="menu-search-admin" className="sr-only">Search the menu</label>
          <Input id="menu-search-admin" className="pl-9" placeholder="Search dishes" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <Button variant={onlySoldOut ? "default" : "outline"} aria-pressed={onlySoldOut} onClick={() => setOnlySoldOut((v) => !v)}>
          Sold out ({soldOut})
        </Button>
      </div>

      {q.isPending ? (
        <p className="text-muted-foreground">Loading the menu…</p>
      ) : q.isError ? (
        <ErrorNote error={q.error} onRetry={() => q.refetch()} />
      ) : (
        <div className="space-y-10">
          {filtered.map((sec) =>
            sec.categories.length === 0 ? null : (
              <section key={sec.id} aria-labelledby={`sec-${sec.id}`}>
                <h2 id={`sec-${sec.id}`} className="mb-3 text-3xl font-bold">{sec.name}</h2>
                <div className="space-y-5">
                  {sec.categories.map((cat) => (
                    <div key={cat.id} className={cn("rounded-lg border border-white/10 bg-card", !cat.isVisible && "opacity-70")}>
                      <div className="flex flex-wrap items-center gap-2 border-b border-white/10 px-4 py-3">
                        <h3 className="mr-auto text-xl font-bold text-gold">
                          {cat.name}
                          {!cat.isVisible && <span className="ml-2 align-middle"><StatusPill tone="grey">Hidden</StatusPill></span>}
                        </h3>
                        <Button size="sm" variant="ghost" onClick={() => patchCategory.mutate({ id: cat.id, body: { isVisible: !cat.isVisible } })}>
                          {cat.isVisible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                          {cat.isVisible ? "Hide" : "Show"}
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setCatEdit(cat)} aria-label={`Rename ${cat.name}`}>
                          <Pencil aria-hidden="true" /> Edit
                        </Button>
                        <Button size="sm" variant="outline" onClick={() => setNewIn(cat.id)}>
                          <Plus aria-hidden="true" /> Add item
                        </Button>
                      </div>
                      <ul className="divide-y divide-white/10">
                        {cat.items.map((item, idx) => (
                          <li key={item.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                            <div className="flex flex-col">
                              <button type="button" className="flex size-7 items-center justify-center rounded hover:bg-white/10 disabled:opacity-30" disabled={idx === 0 || !!search || onlySoldOut} onClick={() => move(cat, idx, -1)} aria-label={`Move ${item.name} up`}>
                                <ArrowUp className="size-3.5" aria-hidden="true" />
                              </button>
                              <button type="button" className="flex size-7 items-center justify-center rounded hover:bg-white/10 disabled:opacity-30" disabled={idx === cat.items.length - 1 || !!search || onlySoldOut} onClick={() => move(cat, idx, 1)} aria-label={`Move ${item.name} down`}>
                                <ArrowDown className="size-3.5" aria-hidden="true" />
                              </button>
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className={cn("font-semibold", !item.isAvailable && "text-muted-foreground line-through")}>{item.name}</p>
                              <p className="text-sm text-gold tabular-nums">
                                {item.variants.length
                                  ? item.variants.map((v) => `${v.label} ${formatLKR(v.price)}`).join(" · ")
                                  : item.price != null
                                    ? formatLKR(item.price)
                                    : "No price (not orderable)"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => patchItem.mutate({ id: item.id, body: { isPopular: !item.isPopular } })}
                              aria-pressed={item.isPopular}
                              aria-label={`${item.isPopular ? "Remove" : "Show"} ${item.name} ${item.isPopular ? "from" : "in"} house favourites`}
                              className={cn("flex size-10 items-center justify-center rounded-md border", item.isPopular ? "border-gold text-gold" : "border-white/10 text-muted-foreground hover:text-foreground")}
                            >
                              <Star className={cn("size-4", item.isPopular && "fill-current")} aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => patchItem.mutate({ id: item.id, body: { isAvailable: !item.isAvailable } })}
                              aria-pressed={!item.isAvailable}
                              className={cn(
                                "min-h-10 rounded-md border px-3 text-sm font-semibold transition-colors",
                                item.isAvailable ? "border-white/15 hover:border-red-400/60 hover:text-red-300" : "border-red-400/60 bg-red-400/15 text-red-300",
                              )}
                            >
                              {item.isAvailable ? "Mark sold out" : "Sold out · tap to restock"}
                            </button>
                            <Button size="sm" variant="ghost" onClick={() => setEditing(item)} aria-label={`Edit ${item.name}`}>
                              <Pencil aria-hidden="true" />
                            </Button>
                          </li>
                        ))}
                        {cat.items.length === 0 && <li className="px-4 py-4 text-sm text-muted-foreground">No items yet.</li>}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ),
          )}
        </div>
      )}

      <ItemDialog
        item={editing === "new" || newIn ? null : editing}
        open={editing !== null || newIn !== null}
        defaultCategory={newIn ?? categories[0]?.id}
        categories={categories}
        onClose={() => {
          setEditing(null);
          setNewIn(null);
        }}
      />
      <CategoryDialog category={catEdit} sections={q.data ?? []} onClose={() => setCatEdit(null)} />
    </div>
  );
}

type Draft = {
  categoryId: string;
  name: string;
  description: string;
  price: string;
  tags: string[];
  image: string;
  isAvailable: boolean;
  isPopular: boolean;
  variants: { key?: string; label: string; price: string }[];
};

function ItemDialog({
  item,
  open,
  defaultCategory,
  categories,
  onClose,
}: {
  item: Item | null;
  open: boolean;
  defaultCategory?: string;
  categories: (Category & { sectionName: string })[];
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const initial = (): Draft => ({
    categoryId: item?.categoryId ?? defaultCategory ?? "",
    name: item?.name ?? "",
    description: item?.description ?? "",
    price: item?.price != null ? String(item.price) : "",
    tags: item?.tags ?? [],
    image: item?.image ?? "",
    isAvailable: item?.isAvailable ?? true,
    isPopular: item?.isPopular ?? false,
    variants: item?.variants.map((v) => ({ key: v.key, label: v.label, price: String(v.price) })) ?? [],
  });
  const [d, setD] = useState<Draft>(initial);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lastKey, setLastKey] = useState<string | null>(null);

  // Reset the form whenever a different item (or "new") is opened.
  const key = `${open}-${item?.id ?? "new"}-${defaultCategory}`;
  if (key !== lastKey) {
    setLastKey(key);
    setD(initial());
    setErrors({});
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (d.name.trim().length < 2) errs.name = "Enter a name";
    if (!d.categoryId) errs.categoryId = "Choose a category";
    if (!d.variants.length && d.price !== "" && !/^\d+$/.test(d.price)) errs.price = "Enter the price in rupees, numbers only";
    d.variants.forEach((v, i) => {
      if (!v.label.trim()) errs[`variants.${i}.label`] = "Name the size";
      if (!/^\d+$/.test(v.price)) errs[`variants.${i}.price`] = "Enter a price";
    });
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const body = {
      categoryId: d.categoryId,
      name: d.name.trim(),
      description: d.description.trim() || null,
      price: d.variants.length || d.price === "" ? null : Number(d.price),
      tags: d.tags,
      image: d.image.trim() || null,
      isAvailable: d.isAvailable,
      isPopular: d.isPopular,
      variants: d.variants.map((v) => ({ key: v.key, label: v.label.trim(), price: Number(v.price) })),
    };
    setBusy(true);
    try {
      if (item) await api(`/admin/menu/items/${item.id}`, { method: "PATCH", body });
      else await api("/admin/menu/items", { body });
      toast.success(item ? "Item updated" : "Item added");
      void qc.invalidateQueries({ queryKey: KEY });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    if (!item) return;
    try {
      await api(`/admin/menu/items/${item.id}`, { method: "DELETE" });
      toast.success(`${item.name} deleted`);
      void qc.invalidateQueries({ queryKey: KEY });
      onClose();
    } catch (err) {
      toast.error((err as Error).message);
      throw err;
    }
  };

  const err = (k: string) => errors[k] && <p className="text-sm text-destructive">{errors[k]}</p>;
  const toggleTag = (t: string) => setD((s) => ({ ...s, tags: s.tags.includes(t) ? s.tags.filter((x) => x !== t) : [...s.tags, t] }));

  return (
    <>
      <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
        <DialogContent className="max-h-[92svh] overflow-y-auto bg-card sm:max-w-xl">
          <form onSubmit={save} noValidate className="space-y-4">
            <DialogHeader>
              <DialogTitle className="font-display text-2xl uppercase">{item ? `Edit ${item.name}` : "New menu item"}</DialogTitle>
              <DialogDescription>Prices are in rupees. Use sizes for dishes like fried rice (Regular, Large).</DialogDescription>
            </DialogHeader>
            <div className="space-y-1.5">
              <Label htmlFor="mi-name">Name</Label>
              <Input id="mi-name" value={d.name} onChange={(e) => setD({ ...d, name: e.target.value })} />
              {err("name")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mi-cat">Category</Label>
              <select id="mi-cat" className={selectClass} value={d.categoryId} onChange={(e) => setD({ ...d, categoryId: e.target.value })}>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>{c.sectionName} › {c.name}</option>
                ))}
              </select>
              {err("categoryId")}
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="mi-desc">Description (optional)</Label>
              <Textarea id="mi-desc" rows={2} value={d.description} onChange={(e) => setD({ ...d, description: e.target.value })} placeholder="e.g. Served with potato wedges and grilled vegetables" />
            </div>

            {d.variants.length === 0 ? (
              <div className="space-y-1.5">
                <Label htmlFor="mi-price">Price (Rs.)</Label>
                <Input id="mi-price" inputMode="numeric" value={d.price} onChange={(e) => setD({ ...d, price: e.target.value.replace(/[^\d]/g, "") })} placeholder="Leave empty for “Ask in store”" />
                {err("price")}
              </div>
            ) : (
              <fieldset className="space-y-2">
                <legend className="text-sm font-semibold">Sizes and prices</legend>
                {d.variants.map((v, i) => (
                  <div key={i} className="flex items-start gap-2">
                    <div className="flex-1">
                      <label className="sr-only" htmlFor={`mv-l-${i}`}>Size name</label>
                      <Input id={`mv-l-${i}`} value={v.label} placeholder="e.g. Regular" onChange={(e) => setD({ ...d, variants: d.variants.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
                      {err(`variants.${i}.label`)}
                    </div>
                    <div className="w-32">
                      <label className="sr-only" htmlFor={`mv-p-${i}`}>Price in rupees</label>
                      <Input id={`mv-p-${i}`} inputMode="numeric" value={v.price} placeholder="Rs." onChange={(e) => setD({ ...d, variants: d.variants.map((x, j) => (j === i ? { ...x, price: e.target.value.replace(/[^\d]/g, "") } : x)) })} />
                      {err(`variants.${i}.price`)}
                    </div>
                    <Button type="button" variant="ghost" size="icon" aria-label={`Remove size ${v.label || i + 1}`} onClick={() => setD({ ...d, variants: d.variants.filter((_, j) => j !== i) })}>
                      <X aria-hidden="true" />
                    </Button>
                  </div>
                ))}
              </fieldset>
            )}
            <Button type="button" variant="outline" size="sm" onClick={() => setD({ ...d, variants: [...d.variants, { label: d.variants.length ? "" : "Regular", price: d.variants.length ? "" : d.price }] })}>
              <Plus aria-hidden="true" /> {d.variants.length ? "Add another size" : "Add sizes (e.g. Regular, Large)"}
            </Button>

            <fieldset className="flex flex-wrap gap-2">
              <legend className="mb-1 w-full text-sm font-semibold">Labels</legend>
              {[
                ["veg", "Vegetarian"],
                ["spicy", "Spicy"],
              ].map(([t, label]) => (
                <button key={t} type="button" aria-pressed={d.tags.includes(t)} onClick={() => toggleTag(t)} className={cn("min-h-10 rounded-md border px-3 text-sm font-semibold", d.tags.includes(t) ? "border-gold bg-gold/15 text-gold" : "border-white/15")}>
                  {label}
                </button>
              ))}
            </fieldset>
            <div className="space-y-1.5">
              <Label htmlFor="mi-img">Photo (optional)</Label>
              <Input id="mi-img" value={d.image} onChange={(e) => setD({ ...d, image: e.target.value })} placeholder="/images/devilled-cashew.jpg" />
              <p className="text-sm text-muted-foreground">A photo already on the website (/images/…) or an https link. Photo uploads come with the image storage setup.</p>
              {err("image")}
            </div>
            <div className="flex flex-wrap gap-4">
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--gold)]" checked={d.isAvailable} onChange={(e) => setD({ ...d, isAvailable: e.target.checked })} /> Available to order</label>
              <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-[var(--gold)]" checked={d.isPopular} onChange={(e) => setD({ ...d, isPopular: e.target.checked })} /> House favourite (home page)</label>
            </div>
            <DialogFooter className="gap-2 sm:justify-between">
              {item ? (
                <Button type="button" variant="destructive" onClick={() => setConfirmDelete(true)}>
                  <Trash2 aria-hidden="true" /> Delete
                </Button>
              ) : <span />}
              <div className="flex gap-2">
                <Button type="button" variant="ghost" onClick={onClose}>Back</Button>
                <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Save</Button>
              </div>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      <ActionDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title={`Delete ${item?.name}?`}
        description="It disappears from the website and can't be undone. Past orders keep their own copy of the name and price. To hide it for a while, mark it sold out instead."
        confirmLabel="Delete item"
        destructive
        onConfirm={remove}
      />
    </>
  );
}

function CategoryDialog({ category, sections, onClose }: { category: Category | "new" | null; sections: Section[]; onClose: () => void }) {
  const qc = useQueryClient();
  const existing = category && category !== "new" ? category : null;
  const [v, setV] = useState({ sectionId: "", name: "", note: "" });
  const [lastKey, setLastKey] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const key = category === null ? "closed" : existing?.id ?? "new";
  if (key !== lastKey) {
    setLastKey(key);
    setV({ sectionId: existing?.sectionId ?? sections[0]?.id ?? "", name: existing?.name ?? "", note: existing?.note ?? "" });
    setErrors({});
  }

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    if (v.name.trim().length < 2) {
      setErrors({ name: "Enter a name" });
      return;
    }
    setBusy(true);
    try {
      if (existing) await api(`/admin/menu/categories/${existing.id}`, { method: "PATCH", body: { name: v.name, note: v.note || null } });
      else await api("/admin/menu/categories", { body: v });
      toast.success(existing ? "Category updated" : "Category added");
      void qc.invalidateQueries({ queryKey: KEY });
      onClose();
    } catch (err) {
      if (err instanceof ApiError) {
        setErrors(err.fieldErrors);
        toast.error(err.message);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={category !== null} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="bg-card sm:max-w-md">
        <form onSubmit={save} noValidate className="space-y-4">
          <DialogHeader>
            <DialogTitle className="font-display text-2xl uppercase">{existing ? "Edit category" : "New category"}</DialogTitle>
          </DialogHeader>
          {!existing && (
            <div className="space-y-1.5">
              <Label htmlFor="mc-sec">Menu section</Label>
              <select id="mc-sec" className={selectClass} value={v.sectionId} onChange={(e) => setV({ ...v, sectionId: e.target.value })}>
                {sections.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="mc-name">Name</Label>
            <Input id="mc-name" value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} />
            {errors.name && <p className="text-sm text-destructive">{errors.name}</p>}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="mc-note">Note under the heading (optional)</Label>
            <Input id="mc-note" value={v.note} onChange={(e) => setV({ ...v, note: e.target.value })} placeholder="e.g. All soups served with garlic bread" />
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>Back</Button>
            <Button type="submit" disabled={busy}>{busy && <Loader2 className="animate-spin" aria-hidden="true" />} Save</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
