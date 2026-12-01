import Link from "next/link";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";

export function RequestSuccess({
  title,
  reference,
  children,
}: {
  title: string;
  reference: string;
  children: React.ReactNode;
}) {
  return (
    <div role="status" className="rounded-lg border border-gold/50 bg-gold/5 p-6 sm:p-8">
      <CircleCheck className="size-10 text-gold" aria-hidden="true" />
      <h2 className="mt-4 text-4xl font-bold">{title}</h2>
      <p className="mt-1 text-sm text-muted-foreground">Reference {reference}</p>
      <div className="mt-4 space-y-3 text-foreground/85">{children}</div>
      <Button asChild variant="outline" className="mt-6">
        <Link href="/">Back to home</Link>
      </Button>
    </div>
  );
}
