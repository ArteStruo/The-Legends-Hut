import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

export function Logo({ className, size = 44 }: { className?: string; size?: number }) {
  return (
    <Link
      href="/"
      className={cn("flex items-center gap-3 rounded-full", className)}
      aria-label="The Legends Hut, home"
    >
      <Image
        src="/images/logo.jpg"
        alt=""
        width={size}
        height={size}
        className="rounded-full ring-1 ring-white/20"
        priority
      />
      <span className="hidden font-display text-xl leading-none font-bold tracking-wide uppercase sm:block">
        The Legends <span className="text-gold">Hut</span>
      </span>
    </Link>
  );
}
