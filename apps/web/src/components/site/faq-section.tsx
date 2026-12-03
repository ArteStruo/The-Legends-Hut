import { ChevronDown } from "lucide-react";
import { JsonLd } from "@/components/site/json-ld";
import { SectionHeading } from "@/components/site/page-hero";
import { faqJsonLd, type Faq } from "@/lib/seo";
import { cn } from "@/lib/utils";

/**
 * Visible questions and answers, plus matching FAQPage structured data.
 * The answers are plain sentences that make sense on their own, so Google's
 * AI Overviews and assistants can quote them directly.
 */
export function FaqSection({
  id = "faq",
  title = "Good to know",
  intro,
  faqs,
  className,
}: {
  id?: string;
  title?: string;
  intro?: string;
  faqs: Faq[];
  className?: string;
}) {
  return (
    <section aria-labelledby={`${id}-h`} className={cn("mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 sm:py-24", className)}>
      <JsonLd data={faqJsonLd(faqs)} />
      <div id={`${id}-h`}>
        <SectionHeading title={title} intro={intro} />
      </div>
      <div className="mt-10 divide-y divide-white/10 rounded-lg border border-white/10 bg-card">
        {faqs.map((f) => (
          <details key={f.q} className="group px-5 sm:px-6">
            <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-lg font-semibold marker:content-none hover:text-gold [&::-webkit-details-marker]:hidden">
              <h3>{f.q}</h3>
              <ChevronDown className="size-5 shrink-0 text-gold transition-transform group-open:rotate-180" aria-hidden="true" />
            </summary>
            <p className="pb-5 text-foreground/80">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
