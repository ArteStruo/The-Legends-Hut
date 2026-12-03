import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { RoomRates } from "@/components/rooms/room-rates";
import { RoomTag } from "@/components/rooms/room-tag";
import { BookingForm } from "@/components/rooms/booking-form";
import { rooms as staticRooms, type RoomType } from "@/data/rooms";
import { getRooms, getSettings } from "@/lib/data";
import { pageMetadata } from "@/lib/seo";

export function generateStaticParams() {
  return staticRooms.map((r) => ({ type: r.type }));
}

export async function generateMetadata({ params }: PageProps<"/rooms/[type]/book">): Promise<Metadata> {
  const { type } = await params;
  const room = (await getRooms()).find((r) => r.type === (type as RoomType));
  if (!room) return { title: "Book a room" };
  return pageMetadata({
    title: `Book the ${room.name}, Maharagama`,
    description: `${room.short} Book the ${room.name} at The Legends Hut, Maharagama: ${room.capacity.replace(/^Up to /i, "").replace("-", " to ")}, ${room.pricing.includedHours} hours on a Rs ${room.pricing.minimumBill.toLocaleString("en-LK")} minimum bill. No room charge.`,
    path: `/rooms/${room.type}/book`,
    // Not bookable yet, so keep it out of search until it opens.
    noIndex: room.comingSoon,
  });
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
  const [rooms, settings] = await Promise.all([getRooms(), getSettings()]);
  const room = rooms.find((r) => r.type === (type as RoomType));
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
          {room.comingSoon ? (
            <div className="rounded-lg border border-gold/50 bg-gold/5 p-6 sm:p-8">
              <h2 className="text-3xl font-bold">Opening soon</h2>
              <p className="mt-2 text-foreground/85">
                The {room.name} isn&apos;t taking bookings yet. Follow us for the opening date, or book one of our other rooms now.
              </p>
              <Button asChild className="mt-6">
                <Link href="/rooms">See the other rooms</Link>
              </Button>
            </div>
          ) : (
            <BookingForm room={room.type} rooms={rooms} />
          )}
        </div>
      </div>
      <aside className="overflow-hidden rounded-lg border border-white/10 bg-card lg:sticky lg:top-24">
        <div className="relative aspect-[4/3]">
          <Image src={room.image} alt="" fill sizes="360px" unoptimized={room.image.endsWith(".svg")} className="object-cover" />
          {room.tag && <RoomTag className="absolute top-3 left-3">{room.tag}</RoomTag>}
        </div>
        <div className="space-y-3 p-5 text-sm">
          <p className="text-2xl font-bold font-display uppercase">{room.name}</p>
          <p className="text-muted-foreground">{room.short}</p>
          <p className="flex items-center gap-2"><Users className="size-4 text-gold" aria-hidden="true" /> {room.capacity}</p>
        </div>
        <RoomRates room={room} happyHours={settings.happyHours} className="rounded-none border-x-0 border-b-0" />
      </aside>
    </div>
  );
}
