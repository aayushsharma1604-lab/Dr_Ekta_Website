import type { ClinicTimings } from "@/lib/api/types";

const WEEK = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;

const SHORT_DAY: Record<string, string> = {
  monday: "Mon",
  tuesday: "Tue",
  wednesday: "Wed",
  thursday: "Thu",
  friday: "Fri",
  saturday: "Sat",
  sunday: "Sun",
};

export const DEFAULT_CLINIC_TIMINGS: ClinicTimings[] = [
  { day: "monday", open: "10:30", close: "20:00", isClosed: false },
  { day: "tuesday", open: "14:00", close: "20:00", isClosed: false },
  { day: "wednesday", open: "14:00", close: "20:00", isClosed: false },
  { day: "thursday", open: "14:00", close: "20:00", isClosed: false },
  { day: "friday", open: "14:00", close: "20:00", isClosed: false },
  { day: "saturday", open: "14:00", close: "20:00", isClosed: false },
  { day: "sunday", open: "10:00", close: "14:00", isClosed: true },
];

function parseClock(value: string) {
  const [hours, minutes] = value.split(":").map(Number);
  return {
    hour: hours % 12 || 12,
    minute: minutes || 0,
    period: hours >= 12 ? "PM" : "AM",
  };
}

function clockLabel(clock: ReturnType<typeof parseClock>, omitPeriod = false) {
  const time = clock.minute ? `${clock.hour}:${String(clock.minute).padStart(2, "0")}` : `${clock.hour}`;
  return omitPeriod ? time : `${time} ${clock.period}`;
}

function timingText(timing: ClinicTimings): string {
  if (timing.isClosed) return "Closed";
  const open = parseClock(timing.open);
  const close = parseClock(timing.close);
  if (open.period === close.period) {
    return `${clockLabel(open, true)}–${clockLabel(close)}`;
  }
  return `${clockLabel(open)}–${clockLabel(close)}`;
}

export interface ClinicTimingLine {
  days: string;
  time: string;
}

export function formatClinicTimings(timings: ClinicTimings[] = DEFAULT_CLINIC_TIMINGS): ClinicTimingLine[] {
  const byDay = new Map(timings.map((timing) => [timing.day.toLowerCase(), timing]));
  const groups: { start: string; end: string; key: string; sample: ClinicTimings; lastIndex: number }[] = [];

  WEEK.forEach((day, index) => {
    const timing = byDay.get(day);
    if (!timing) return;
    const key = timing.isClosed ? "closed" : `${timing.open}-${timing.close}`;
    const previous = groups[groups.length - 1];
    if (previous && previous.key === key && previous.lastIndex === index - 1) {
      previous.end = day;
      previous.lastIndex = index;
    } else {
      groups.push({ start: day, end: day, key, sample: timing, lastIndex: index });
    }
  });

  return groups.map((group) => ({
    days: group.start === group.end ? SHORT_DAY[group.start] : `${SHORT_DAY[group.start]}–${SHORT_DAY[group.end]}`,
    time: timingText(group.sample),
  }));
}

export function formatClinicTimingsText(timings: ClinicTimings[] = DEFAULT_CLINIC_TIMINGS): string {
  return formatClinicTimings(timings)
    .map((line) => `${line.days}: ${line.time}`)
    .join(" · ");
}
