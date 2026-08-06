import type { Coordinates, OpeningHours } from '@five-star-city/shared';

export const DAY_NAMES = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

export interface FormattedDay {
  day: number;
  name: string;
  range: string;
  isToday: boolean;
}

/** Formats weekly hours for display and flags today's row. */
export function formatWeeklyHours(hours: OpeningHours[]): FormattedDay[] {
  const today = new Date().getDay();
  return hours
    .slice()
    .sort((a, b) => a.day - b.day)
    .map((entry) => ({
      day: entry.day,
      name: DAY_NAMES[entry.day] ?? `Day ${entry.day}`,
      range: `${entry.opens} – ${entry.closes}`,
      isToday: entry.day === today,
    }));
}

/** Google Maps directions link to the given coordinates (opens in a new tab). */
export function directionsUrl(coords: Coordinates, label?: string): string {
  const destination = `${coords.latitude},${coords.longitude}`;
  const query = label ? `&destination_place_id=${encodeURIComponent(label)}` : '';
  return `https://www.google.com/maps/dir/?api=1&destination=${destination}${query}`;
}
