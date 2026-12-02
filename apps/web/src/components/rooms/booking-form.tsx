"use client";

import { useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Info, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Field, fieldAria, selectClass } from "@/components/forms/field";
import { RequestSuccess } from "@/components/forms/request-success";
import { bookingDurations, extraHoursCharge, type Room, type RoomType } from "@/data/rooms";
import { bookingSchema, type BookingValues } from "@/lib/validation";
import { requestBooking, roomAvailability, type Availability } from "@/lib/orders";
import { applyFieldErrors, ApiError } from "@/lib/client-api";
import { useSettings } from "@/components/site/settings-provider";
import type { DayHours } from "@/lib/api-types";
import { formatLKR, formatTime } from "@/lib/format";
import { hoursForDate } from "@/lib/hours";
import { site } from "@/lib/site";
import { colomboToday, useIsClient } from "@/lib/use-client";

const toHHMM = (mins: number) => `${String(Math.floor(mins / 60) % 24).padStart(2, "0")}:${String(mins % 60).padStart(2, "0")}`;

/** Hourly start times from opening until an hour before closing on that date. */
function startTimes(hours: DayHours[], date?: string) {
  const { open, close } = date ? hoursForDate(hours, date) : { open: 10 * 60, close: 24 * 60 };
  const times: { value: string; minutes: number }[] = [];
  for (let m = open; m <= close - 60; m += 60) times.push({ value: toHHMM(m), minutes: m });
  return times;
}

/** Minutes after the date's midnight; times before opening belong to the night after. */
function startMinutes(hours: DayHours[], date: string, time: string) {
  const [h, m] = time.split(":").map(Number);
  const mins = h * 60 + m;
  return mins < hoursForDate(hours, date).open ? mins + 24 * 60 : mins;
}

export function BookingForm({ room, rooms }: { room: RoomType; rooms: Room[] }) {
  const { hours: openingHours } = useSettings();
  const bookableRooms = rooms.filter((r) => !r.comingSoon);
  const roomsByType = new Map(rooms.map((r) => [r.type, r]));
  const isClient = useIsClient();
  const minDate = isClient ? colomboToday() : undefined;
  const [done, setDone] = useState<{ reference: string; values: BookingValues } | null>(null);

  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<BookingValues>({
    resolver: zodResolver(bookingSchema),
    defaultValues: { room, duration: String(roomsByType.get(room)!.pricing.includedHours), time: "19:00", guests: 6 },
  });

  const [roomValue, dateValue, durationValue] = useWatch({ control, name: ["room", "date", "duration"] });
  const selected = roomsByType.get(roomValue) ?? roomsByType.get(room)!;
  const durations = bookingDurations(selected);
  const times = startTimes(openingHours, dateValue || undefined);
  const hours = Number(durationValue) || 0;
  const { extra, charge } = extraHoursCharge(selected, hours);

  // Times already requested or blocked for this room and date.
  const [availability, setAvailability] = useState<Availability | null>(null);
  useEffect(() => {
    if (!dateValue || !roomValue) return;
    const controller = new AbortController();
    roomAvailability(roomValue, dateValue, controller.signal)
      .then(setAvailability)
      .catch(() => setAvailability(null));
    return () => controller.abort();
  }, [roomValue, dateValue]);
  const isTaken = (minutes: number) =>
    !!availability?.busy.some((b) => minutes < b.to && minutes + Math.max(1, hours) * 60 > b.from);

  const onSubmit = async (values: BookingValues) => {
    const { close } = hoursForDate(openingHours, values.date);
    if (startMinutes(openingHours, values.date, values.time) + Number(values.duration) * 60 > close) {
      setError("duration", {
        message: `We close at ${formatTime(toHHMM(close))} that night. Choose an earlier start or fewer hours.`,
      });
      return;
    }
    try {
      const { reference } = await requestBooking({ ...values, duration: Number(values.duration), guests: Number(values.guests) });
      setDone({ reference, values });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) {
      if (applyFieldErrors(e, setError, ["room", "date", "time", "duration", "guests", "name", "phone", "email", "notes"])) return;
      toast.error(e instanceof ApiError ? e.message : "We couldn't send your request. Please try again or call us.", { duration: 8000 });
    }
  };

  if (done) {
    const r = roomsByType.get(done.values.room);
    const date = new Date(`${done.values.date}T00:00:00`).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" });
    return (
      <RequestSuccess title="Request received" reference={done.reference}>
        <p>
          Thanks, {done.values.name.split(" ")[0]}. You&apos;ve asked for the <strong>{r?.name}</strong> on{" "}
          <strong>{date}</strong> at <strong>{formatTime(done.values.time)}</strong> for {done.values.duration} hours.
        </p>
        <p>
          Using the room needs a minimum bill of <strong>{r && formatLKR(r.pricing.minimumBill)}</strong> on food and drinks
          {r && Number(done.values.duration) > r.pricing.includedHours
            ? `, plus ${formatLKR(extraHoursCharge(r, Number(done.values.duration)).charge)} for the extra hours`
            : ""}
          .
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
          This is a <strong>booking request</strong>. Your room is confirmed only when we email you. No payment is needed now, and
          there&apos;s no room charge: what you eat and drink counts towards the room&apos;s minimum bill.
        </p>
      </div>

      <fieldset className="grid gap-5 sm:grid-cols-2">
        <legend className="mb-4 font-display text-2xl font-bold uppercase">When</legend>
        <Field id="room" label="Room" error={errors.room?.message} className="sm:col-span-2">
          <select className={selectClass} {...fieldAria("room", errors.room?.message)} {...register("room")}>
            {bookableRooms.map((r) => (
              <option key={r.type} value={r.type}>
                {r.name} ({formatLKR(r.pricing.minimumBill)} minimum bill)
              </option>
            ))}
          </select>
        </Field>
        <Field id="date" label="Date" error={errors.date?.message}>
          <Input type="date" min={minDate} {...fieldAria("date", errors.date?.message)} {...register("date")} />
        </Field>
        <Field id="time" label="Start time" error={errors.time?.message}>
          <select className={selectClass} {...fieldAria("time", errors.time?.message)} {...register("time")}>
            {times.map((t) => {
              const taken = isTaken(t.minutes);
              return (
                <option key={t.value} value={t.value} disabled={taken}>
                  {formatTime(t.value)}
                  {taken ? " (taken)" : ""}
                </option>
              );
            })}
          </select>
        </Field>
        <Field
          id="duration"
          label="Duration"
          error={errors.duration?.message}
          hint={
            extra > 0
              ? `${selected.pricing.includedHours} hours included. ${extra} extra ${extra === 1 ? "hour" : "hours"}: ${formatLKR(charge)}.`
              : `Up to ${selected.pricing.includedHours} hours included in the minimum bill.`
          }
        >
          <select className={selectClass} {...fieldAria("duration", errors.duration?.message, "x")} {...register("duration")}>
            {durations.map((d) => (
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
