import { site } from "@/lib/site";

export function PolicyPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="mx-auto w-full max-w-3xl px-4 py-14 sm:px-6 sm:py-20">
      <h1 className="text-5xl font-bold sm:text-6xl">{title}</h1>
      <p className="mt-3 rounded-md border border-gold/40 bg-gold/5 px-4 py-3 text-sm text-foreground/85">
        Draft for review. This text is a starting point and must be checked by the owner before launch.
      </p>
      <div className="mt-8 space-y-5 text-foreground/85 [&_h2]:mt-10 [&_h2]:text-3xl [&_h2]:font-bold [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
        {children}
        <h2>Contact</h2>
        <p>
          Questions? Email <a className="text-gold hover:underline" href={`mailto:${site.email}`}>{site.email}</a> or call{" "}
          <a className="text-gold hover:underline" href={`tel:${site.phone.tel}`}>{site.phone.display}</a>.
        </p>
      </div>
    </article>
  );
}
