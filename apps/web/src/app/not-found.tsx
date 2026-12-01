import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-5 px-4 py-32 text-center">
      <p className="font-display text-8xl font-extrabold text-gold">404</p>
      <h1 className="text-4xl font-bold">This page left the stage</h1>
      <p className="max-w-md text-muted-foreground">The page you&apos;re looking for doesn&apos;t exist or has moved.</p>
      <div className="flex gap-3">
        <Button asChild><Link href="/">Go home</Link></Button>
        <Button asChild variant="outline"><Link href="/menu">See the menu</Link></Button>
      </div>
    </main>
  );
}
