"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldAria } from "@/components/forms/field";
import { RequestSuccess } from "@/components/forms/request-success";
import { contactSchema, type ContactValues } from "@/lib/validation";
import { sendContactMessage } from "@/lib/orders";
import { applyFieldErrors, ApiError } from "@/lib/client-api";

export function ContactForm() {
  const [reference, setReference] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });

  const onSubmit = async (values: ContactValues) => {
    try {
      const res = await sendContactMessage(values);
      setReference(res.reference);
    } catch (e) {
      if (applyFieldErrors(e, setError, ["name", "email", "phone", "message"])) return;
      toast.error(e instanceof ApiError ? e.message : "We couldn't send your message. Please try again.");
    }
  };

  if (reference) {
    return (
      <RequestSuccess title="Message sent" reference={reference}>
        <p>Thanks for getting in touch. We&apos;ve emailed you a copy, and we&apos;ll reply as soon as we can.</p>
      </RequestSuccess>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid gap-5 sm:grid-cols-2">
      <Field id="c-name" label="Name" error={errors.name?.message}>
        <Input autoComplete="name" {...fieldAria("c-name", errors.name?.message)} {...register("name")} />
      </Field>
      <Field id="c-email" label="Email" error={errors.email?.message}>
        <Input type="email" autoComplete="email" {...fieldAria("c-email", errors.email?.message)} {...register("email")} />
      </Field>
      <Field id="c-phone" label="Phone" optional className="sm:col-span-2">
        <Input type="tel" inputMode="tel" autoComplete="tel" id="c-phone" {...register("phone")} />
      </Field>
      <Field id="c-message" label="Message" error={errors.message?.message} className="sm:col-span-2">
        <Textarea rows={5} {...fieldAria("c-message", errors.message?.message)} {...register("message")} />
      </Field>
      <div className="sm:col-span-2">
        <Button type="submit" size="lg" disabled={isSubmitting} className="w-full sm:w-auto">
          {isSubmitting ? (
            <>
              <Loader2 className="animate-spin" aria-hidden="true" /> Sending...
            </>
          ) : (
            "Send message"
          )}
        </Button>
      </div>
    </form>
  );
}
