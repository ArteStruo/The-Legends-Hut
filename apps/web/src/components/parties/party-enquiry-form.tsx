"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldAria, selectClass } from "@/components/forms/field";
import { RequestSuccess } from "@/components/forms/request-success";
import { partyEnquirySchema, type PartyEnquiryValues } from "@/lib/validation";
import { submitRequest } from "@/lib/orders";
import { site } from "@/lib/site";
import { colomboToday, useIsClient } from "@/lib/use-client";

const OCCASIONS = ["Kids' birthday", "Birthday (adults)", "Anniversary", "Office or team party", "Family get-together", "Other"];

export function PartyEnquiryForm() {
  const isClient = useIsClient();
  const minDate = isClient ? colomboToday() : undefined;
  const [done, setDone] = useState<{ reference: string; name: string } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<PartyEnquiryValues>({
    resolver: zodResolver(partyEnquirySchema),
    defaultValues: { occasion: OCCASIONS[0] },
  });

  const onSubmit = async (values: PartyEnquiryValues) => {
    try {
      // TODO(api): POST /parties/enquiries, which emails staff and lists it in the admin inbox.
      const { reference } = await submitRequest("enquiry", values);
      setDone({ reference, name: values.name });
    } catch {
      toast.error("We couldn't send your enquiry. Please try again or call us.");
    }
  };

  if (done) {
    return (
      <RequestSuccess title="Enquiry sent" reference={done.reference}>
        <p>Thanks, {done.name.split(" ")[0]}. Our party team will call or email you to plan the details.</p>
        <p>Can&apos;t wait? Call us on {site.phone.display}.</p>
      </RequestSuccess>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field id="occasion" label="Occasion" error={errors.occasion?.message} className="sm:col-span-2">
        <select className={selectClass} {...fieldAria("occasion", errors.occasion?.message)} {...register("occasion")}>
          {OCCASIONS.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
      </Field>
      <Field id="date" label="Preferred date" error={errors.date?.message}>
        <Input type="date" min={minDate} {...fieldAria("date", errors.date?.message)} {...register("date")} />
      </Field>
      <Field id="guests" label="Estimated guests" error={errors.guests?.message}>
        <Input type="number" inputMode="numeric" min={1} {...fieldAria("guests", errors.guests?.message)} {...register("guests")} />
      </Field>
      <Field id="name" label="Full name" error={errors.name?.message} className="sm:col-span-2">
        <Input autoComplete="name" {...fieldAria("name", errors.name?.message)} {...register("name")} />
      </Field>
      <Field id="phone" label="Mobile number" error={errors.phone?.message}>
        <Input type="tel" inputMode="tel" autoComplete="tel" {...fieldAria("phone", errors.phone?.message)} {...register("phone")} />
      </Field>
      <Field id="email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...fieldAria("email", errors.email?.message)} {...register("email")} />
      </Field>
      <Field id="message" label="Tell us about your party" optional error={errors.message?.message} className="sm:col-span-2">
        <Textarea rows={4} placeholder="Theme, cake, decorations, food preferences, budget..." {...fieldAria("message", errors.message?.message)} {...register("message")} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isSubmitting}>
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" /> Sending...
            </>
          ) : (
            "Send enquiry"
          )}
        </Button>
      </div>
    </form>
  );
}
