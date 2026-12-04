function pad(value: number) {
  return String(value).padStart(2, "0");
}

export function toIso(date: Date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseIso(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) {
    return null;
  }
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

const DAY_MS = 86_400_000;

export function daysBetween(from: string, to: string): number | null {
  const start = parseIso(from);
  const end = parseIso(to);
  return start && end ? Math.round((end.getTime() - start.getTime()) / DAY_MS) : null;
}

export function todayDate() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function todayIso() {
  return toIso(new Date());
}

export function previousMonth(date: Date) {
  return new Date(date.getFullYear(), date.getMonth() - 1, 1);
}

export function monthBounds(date: Date) {
  return {
    dateFrom: toIso(new Date(date.getFullYear(), date.getMonth(), 1)),
    dateTo: toIso(new Date(date.getFullYear(), date.getMonth() + 1, 0)),
  };
}

export const MONTH_KEY_PATTERN = /^2\d{3}-(0[1-9]|1[0-2])$/;

export function monthKeyOfIso(isoDate: string) {
  return isoDate.slice(0, 7);
}

export function currentMonthKey(today: Date) {
  return monthKeyOfIso(toIso(today));
}

export function yearOf(key: string) {
  return Number(key.slice(0, 4));
}

export function monthDate(key: string) {
  return new Date(yearOf(key), Number(key.slice(5, 7)) - 1, 1);
}

export function shiftMonth(key: string, delta: number) {
  const date = monthDate(key);
  return monthKeyOfIso(toIso(new Date(date.getFullYear(), date.getMonth() + delta, 1)));
}

export function latestEndedMonth(today: Date) {
  return monthKeyOfIso(toIso(previousMonth(today)));
}

export function monthWeeks(month: string, weekStartsOn: 0 | 1) {
  const first = monthDate(month);
  const lead = (first.getDay() - weekStartsOn + 7) % 7;
  const days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
  const weeks = Math.ceil((lead + days) / 7);

  return Array.from({ length: weeks }, (_week, week) =>
    Array.from({ length: 7 }, (_day, day) =>
      toIso(new Date(first.getFullYear(), first.getMonth(), 1 - lead + week * 7 + day)),
    ),
  );
}
