"use client";

import { useState } from "react";
import Image from "next/image";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { gallery } from "@/data/gallery";
import { cn } from "@/lib/utils";

export function GalleryGrid() {
  const [index, setIndex] = useState<number | null>(null);
  const current = index === null ? null : gallery[index];
  const step = (d: number) => setIndex((i) => (i === null ? i : (i + d + gallery.length) % gallery.length));

  return (
    <>
      <ul className="columns-1 gap-4 sm:columns-2 lg:columns-3 [&>li]:mb-4">
        {gallery.map((img, i) => (
          <li key={img.src} className="break-inside-avoid">
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group relative block w-full overflow-hidden rounded-lg border border-white/10"
              aria-label={`View larger: ${img.alt}`}
            >
              <Image
                src={img.src}
                alt={img.alt}
                width={img.w}
                height={img.h}
                sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                className={cn("h-auto w-full transition-transform duration-500 group-hover:scale-105", i % 3 === 1 && "aspect-[4/5] object-cover")}
              />
            </button>
          </li>
        ))}
      </ul>

      <Dialog open={current !== null} onOpenChange={(o) => !o && setIndex(null)}>
        <DialogContent
          className="max-w-[calc(100vw-2rem)] border-white/10 bg-black p-2 sm:max-w-5xl"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") step(1);
            if (e.key === "ArrowLeft") step(-1);
          }}
        >
          {current && (
            <>
              <DialogTitle className="sr-only">Photo {index! + 1} of {gallery.length}</DialogTitle>
              <DialogDescription className="sr-only">{current.alt}</DialogDescription>
              <div className="relative aspect-[3/2] w-full">
                <Image src={current.src} alt={current.alt} fill sizes="100vw" className="object-contain" />
              </div>
              <div className="flex items-center justify-between gap-3 px-2 pb-1">
                <button type="button" onClick={() => step(-1)} className="flex size-11 items-center justify-center rounded-full hover:bg-white/10" aria-label="Previous photo">
                  <ChevronLeft className="size-5" aria-hidden="true" />
                </button>
                <p className="text-sm text-muted-foreground tabular-nums" aria-hidden="true">{index! + 1} / {gallery.length}</p>
                <button type="button" onClick={() => step(1)} className="flex size-11 items-center justify-center rounded-full hover:bg-white/10" aria-label="Next photo">
                  <ChevronRight className="size-5" aria-hidden="true" />
                </button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
