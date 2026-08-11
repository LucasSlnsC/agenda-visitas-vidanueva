import { addDays, addMinutes, format, getDay, startOfWeek } from "date-fns";
import { es } from "date-fns/locale";
import { fromZonedTime, toZonedTime } from "date-fns-tz";
import type { AvailabilityRule, Blackout, Booking, Property } from "@/lib/types";

export const CHILE_TIME_ZONE = "America/Santiago";
const PUBLIC_BOOKING_LAST_START_MINUTES = 20 * 60;
const PUBLIC_SLOT_STEP_MINUTES = 30;

export function chileDateTimeToUtc(date: string, time: string): Date {
  return fromZonedTime(`${date}T${time}:00`, CHILE_TIME_ZONE);
}

export function formatChileDateTime(value: string | Date): string {
  const result = format(toZonedTime(new Date(value), CHILE_TIME_ZONE), "EEEE d 'de' MMMM, HH:mm", { locale: es });
  return result.charAt(0).toUpperCase() + result.slice(1);
}

export function addCalendarDays(date: string, amount: number): string {
  const value = new Date(`${date}T12:00:00Z`);
  value.setUTCDate(value.getUTCDate() + amount);
  return value.toISOString().slice(0, 10);
}

export function chileDayRange(date: string): { start: Date; end: Date } {
  return {
    start: chileDateTimeToUtc(date, "00:00"),
    end: chileDateTimeToUtc(addCalendarDays(date, 1), "00:00"),
  };
}

export function chileWeekRange(value: Date = new Date()): { start: Date; end: Date } {
  const local = toZonedTime(value, CHILE_TIME_ZONE);
  const weekStart = startOfWeek(local, { weekStartsOn: 1 });
  const weekEnd = addDays(weekStart, 7);
  return {
    start: fromZonedTime(format(weekStart, "yyyy-MM-dd") + "T00:00:00", CHILE_TIME_ZONE),
    end: fromZonedTime(format(weekEnd, "yyyy-MM-dd") + "T00:00:00", CHILE_TIME_ZONE),
  };
}

export function formatChileLongDate(value: string | Date): string {
  const result = format(toZonedTime(new Date(value), CHILE_TIME_ZONE), "EEEE d 'de' MMMM", { locale: es });
  return result.charAt(0).toUpperCase() + result.slice(1);
}

export function formatChileDateInput(value: string | Date): string {
  return format(toZonedTime(new Date(value), CHILE_TIME_ZONE), "yyyy-MM-dd");
}

export function formatChileCalendarDateTime(value: string | Date): string {
  return format(toZonedTime(new Date(value), CHILE_TIME_ZONE), "yyyy-MM-dd'T'HH:mm:ss");
}

export function formatChileDate(value: string | Date): string {
  return format(toZonedTime(new Date(value), CHILE_TIME_ZONE), "dd-MM-yyyy", { locale: es });
}

export function formatChileTime(value: string | Date): string {
  return format(toZonedTime(new Date(value), CHILE_TIME_ZONE), "HH:mm", { locale: es });
}

export function chileToday(): string {
  return format(toZonedTime(new Date(), CHILE_TIME_ZONE), "yyyy-MM-dd");
}

export function chileDayOfWeek(date: string): number {
  const localNoon = chileDateTimeToUtc(date, "12:00");
  return getDay(toZonedTime(localNoon, CHILE_TIME_ZONE));
}

export function isChileSunday(date: string): boolean {
  return chileDayOfWeek(date) === 0;
}

function timeToMinutes(value: string): number {
  const [hours, minutes] = value.slice(0, 5).split(":").map(Number);
  return hours * 60 + minutes;
}

function minutesToTime(value: number): string {
  return `${String(Math.floor(value / 60)).padStart(2, "0")}:${String(value % 60).padStart(2, "0")}`;
}

export function intervalsOverlap(aStart: Date, aEnd: Date, bStart: Date, bEnd: Date): boolean {
  return aStart < bEnd && bStart < aEnd;
}

export interface AvailableSlot {
  time: string;
  startsAt: string;
  endsAt: string;
}

export function generateAvailableSlots(input: {
  date: string;
  property: Pick<Property, "visit_duration_minutes" | "buffer_minutes">;
  rules: AvailabilityRule[];
  bookings: Pick<Booking, "starts_at" | "occupied_until" | "status">[];
  blackouts: Blackout[];
  now?: Date;
}): AvailableSlot[] {
  const { date, property, rules, bookings, blackouts } = input;
  const now = input.now ?? new Date();
  const dayOfWeek = chileDayOfWeek(date);
  if (dayOfWeek === 0) return [];
  const occupiedMinutes = property.visit_duration_minutes + property.buffer_minutes;
  const relevantRules = rules.filter((rule) => rule.active && rule.day_of_week === dayOfWeek);
  const slots = new Map<string, AvailableSlot>();

  for (const rule of relevantRules) {
    const rangeStart = timeToMinutes(rule.start_time);
    const rangeEnd = timeToMinutes(rule.end_time);
    const latestStart = Math.min(rangeEnd - occupiedMinutes, PUBLIC_BOOKING_LAST_START_MINUTES);
    for (let cursor = rangeStart; cursor <= latestStart; cursor += PUBLIC_SLOT_STEP_MINUTES) {
      const time = minutesToTime(cursor);
      const startsAt = chileDateTimeToUtc(date, time);
      const endsAt = addMinutes(startsAt, property.visit_duration_minutes);
      const occupiedUntil = addMinutes(startsAt, occupiedMinutes);
      if (startsAt <= now) continue;

      const hasBooking = bookings.some((booking) =>
        booking.status !== "cancelled" &&
        intervalsOverlap(startsAt, occupiedUntil, new Date(booking.starts_at), new Date(booking.occupied_until)),
      );
      const hasBlackout = blackouts.some((blackout) =>
        intervalsOverlap(startsAt, occupiedUntil, new Date(blackout.starts_at), new Date(blackout.ends_at)),
      );

      if (!hasBooking && !hasBlackout) {
        slots.set(time, { time, startsAt: startsAt.toISOString(), endsAt: endsAt.toISOString() });
      }
    }
  }

  return [...slots.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}
