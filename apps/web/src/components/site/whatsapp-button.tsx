"use client";

import { usePathname } from "next/navigation";
import { WhatsAppIcon } from "@/components/site/brand-icons";
import { whatsappUrl } from "@/lib/site";
import { cn } from "@/lib/utils";

const ROOM_NAMES: Record<string, string> = { karaoke: "Karaoke Hut", movie: "Movie Hut", vip: "VIP Room" };

/** A ready-made first message that matches the page the visitor is on. */
function messageFor(pathname: string) {
  const room = pathname.match(/^\/rooms\/(karaoke|movie|vip)/)?.[1];
  if (room) return `Hi! I'd like to ask about booking the ${ROOM_NAMES[room]}.`;
  if (pathname.startsWith("/rooms")) return "Hi! I'd like to ask about your private rooms.";
  if (pathname.startsWith("/menu") || pathname.startsWith("/checkout")) return "Hi! I have a question about the menu.";
  if (pathname.startsWith("/order/")) return "Hi! I have a question about my order.";
  if (pathname.startsWith("/parties")) return "Hi! I'd like to plan a party at The Legends Hut.";
  return "Hi! I have a question for The Legends Hut.";
}

/**
 * Floating WhatsApp button on every page. Opens a chat with the restaurant's
 * number (WhatsApp app on phones, WhatsApp Web on computers) with a message
 * already typed for the page the visitor is on.
 */
export function WhatsAppButton() {
  const pathname = usePathname();
  const onFormPage = pathname.startsWith("/checkout");

  return (
    <a
      href={whatsappUrl(messageFor(pathname))}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className={cn(
        "group fixed right-4 z-30 flex size-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-black/50 transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0 sm:right-6",
        // Sit above the phone action bar; lower on desktop and on checkout (no bar there).
        onFormPage ? "bottom-4 sm:bottom-6" : "bottom-24 md:bottom-6",
      )}
    >
      <WhatsAppIcon className="size-7" />
      <span className="pointer-events-none absolute right-full mr-3 hidden rounded-md bg-card px-3 py-1.5 text-sm font-semibold whitespace-nowrap text-foreground opacity-0 shadow-lg transition-opacity group-hover:opacity-100 md:block">
        Chat on WhatsApp
      </span>
    </a>
  );
}
