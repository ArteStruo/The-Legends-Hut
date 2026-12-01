"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldAria, selectClass } from "@/components/forms/field";
import { RequestSuccess } from "@/components/forms/request-success";
import { bookingDurations, rooms, type RoomType } from "@/data/rooms";
import { bookingSchema, type BookingValues } from "@/lib/validation";
import { submitRequest } from "@/lib/orders";
import { formatTime } from "@/lib/format";
import { site } from "@/lib/site";
import { colomboToday, useIsClient } from "@/lib/use-client";

// Start times from 10 AM to midnight. TODO: confirm room slot rules (plan open item 1).
const START_TIMES = Array.from({ length: 15 }, (_, i) => `${String(10 + i).padStart(2, "0")}:00`).map((t) =>
  t === "24:00" ? "00:00" : t,
);

export function BookingForm({ room }: { room: RoomType }) {
  const isClient = useIsClient();
  const minDate = isClient ? colomboToday() : undefined;
  const [done, setDone] = useState<{ reference: string; values: BookingValues } | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { room, duration: "2", time: "19:00", guests: 6 },
  });

  const onSubmit = async (values: BookingValues) => {
    try {
      // TODO(api): POST /bookings, which checks availability and holds the slot as PENDING.
      const { reference } = await submitRequest("booking", values);
      setDone({ reference, values });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      toast.error("We couldn't send your request. Please try again or call us.");
    }
  };

  if (done) {
    const r = rooms.find((x) => x.type === done.values.room);
    const date = new Date(`${done.values.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    return (
      <RequestSuccess title="Request received" reference={done.reference}>
        <p>
          Thanks, {done.values.name.split(" ")[0]}. You&apos;ve asked for the <strong>{r?.name}</strong> on{" "}
          <strong>{date}</strong> at <strong>{formatTime(done.values.time)}</strong> for {done.values.duration} hours.
        </p>
        <p>
          <strong>This is not confirmed yet.</strong> Our team will check availability and email you at{" "}
          {done.values.email} to confirm. If you need an answer quickly, call {site.phone.display}.
        </p>
      </RequestSuccess>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-8">
      <div className="flex gap-3 rounded-lg border border-white/15 bg-card p-4 text-sm">
        <Info className="mt-0.5 size-5 shrink-0 text-gold" aria-hidden="true" />
        <p>
          This is a <strong>booking request</strong>. Your room is confirmed only when we email you. No payment is needed now.
        </p>
      </div>

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-2xl font-bold uppercase">When</legend>
        <Field id="room" label="Room" error={errors.room?.message} className="sm:col-span-2">
          <select className={selectClass} {...fieldAria("room", errors.room?.message)} {...register("room")}>
            {rooms.map((r) => (
              <option key={r.type} value={r.type}>{r.name} ({r.capacity.toLowerCase()})</option>
            ))}
          </select>
        </Field>
        <Field id="date" label="Date" error={errors.date?.message}>
          <Input type="date" min={minDate} {...fieldAria("date", errors.date?.message)} {...register("date")} />
        </Field>
        <Field id="time" label="Start time" error={errors.time?.message}>
          <select className={selectClass} {...fieldAria("time", errors.time?.message)} {...register("time")}>
            {START_TIMES.map((t) => (
              <option key={t} value={t}>{formatTime(t)}</option>
            ))}
          </select>
        </Field>
        <Field id="duration" label="Duration" error={errors.duration?.message}>
          <select className={selectClass} {...fieldAria("duration", errors.duration?.message)} {...register("duration")}>
            {bookingDurations.map((d) => (
              <option key={d} value={d}>{d} {d === 1 ? "hour" : "hours"}</option>
            ))}
          </select>
        </Field>
        <Field id="guests" label="Number of guests" error={errors.guests?.message}>
          <Input type="number" inputMode="numeric" min={1} max={50} {...fieldAria("guests", errors.guests?.message)} {...register("guests")} />
        </Field>
      </fieldset>

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-2xl font-bold uppercase">Your details</legend>
        <Field id="name" label="Full name" error={errors.name?.message} className="sm:col-span-2">
          <Input autoComplete="name" {...fieldAria("name", errors.name?.message)} {...register("name")} />
        </Field>
        <Field id="phone" label="Mobile number" error={errors.phone?.message}>
          <Input type="tel" inputMode="tel" autoComplete="tel" {...fieldAria("phone", errors.phone?.message)} {...register("phone")} />
        </Field>
        <Field id="email" label="Email" error={errors.email?.message} hint="We'll send the confirmation here.">
          <Input type="email" autoComplete="email" {...fieldAria("email", errors.email?.message, "x")} {...register("email")} />
        </Field>
        <Field id="notes" label="Anything we should know?" optional error={errors.notes?.message} className="sm:col-span-2">
          <Textarea rows={3} placeholder="Occasion, food pre-orders, decorations..." {...fieldAria("notes", errors.notes?.message)} {...register("notes")} />
        </Field>
      </fieldset>

      <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={isSubmitting}>
        {isSubmitting ? (
          <>
            <Loader2 className="animate-spin" aria-hidden="true" /> Sending request...
          </>
        ) : (
          "Send booking request"
        )}
      </Button>
    </form>
  );
}
