import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Tag, Users } from "lucide-react";
import { BookingForm } from "@/components/rooms/booking-form";
import { rooms, roomsByType, type RoomType } from "@/data/rooms";

export function generateStaticParams() {
  return rooms.map((r) => ({ type: r.type }));
}

export async function generateMetadata({ params }: PageProps<"/rooms/[type]/book">): Promise<Metadata> {
  const { type } = await params;
  const room = roomsByType.get(type as RoomType);
  return { title: room ? `Book the ${room.name}` : "Book a room" };
}

export default function BookRoomPage({ params }: PageProps<"/rooms/[type]/book">) {
  return (
    <Suspense fallback={<div className="mx-auto h-[60vh] w-full max-w-6xl" />}>
      <BookRoom params={params} />
    </Suspense>
  );
}

async function BookRoom({ params }: { params: PageProps<"/rooms/[type]/book">["params"] }) {
  const { type } = await params;
  const room = roomsByType.get(type as RoomType);
  if (!room) notFound();

  return (
    <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1fr_360px] lg:items-start">
      <div>
        <Link href="/rooms" className="inline-flex min-h-11 items-center gap-2 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden="true" /> All rooms
        </Link>
        <h1 className="mt-2 text-5xl font-bold sm:text-6xl">
          Book the <span className="text-gold">{room.name}</span>
        </h1>
        <div className="mt-8">
          <BookingForm room={room.type} />
        </div>
      </div>
      <aside className="overflow-hidden rounded-lg border border-white/10 bg-card lg:sticky lg:top-24">
        <div className="relative aspect-[4/3]">
          <Image src={room.image} alt="" fill sizes="360px" className="object-cover" />
        </div>
        <div className="space-y-3 p-5 text-sm">
          <p className="text-2xl font-bold font-display uppercase">{room.name}</p>
          <p className="text-muted-foreground">{room.short}</p>
          <p className="flex items-center gap-2"><Users className="size-4 text-gold" aria-hidden="true" /> {room.capacity}</p>
          <p className="flex items-center gap-2"><Tag className="size-4 text-gold" aria-hidden="true" /> {room.rate}</p>
        </div>
      </aside>
    </div>
  );
}
