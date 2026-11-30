/** Pure (client + server safe) cardio energy math. */

// Compendium of Physical Activities, moderate-effort defaults per type.
export const MET_VALUES: Record<string, number> = {
  walking: 3.5,
  running: 9.8,
  treadmill: 8.3,
  incline_walking: 5.3,
  cycling: 7.5,
  stationary_cycling: 6.8,
  stair_climber: 9.0,
  elliptical: 5.0,
  rowing: 7.0,
  swimming: 7.0,
  hiit: 8.0,
  custom: 5.0,
};

/** MET for a session, adjusted by speed/incline/resistance where meaningful. */
export function getMet(type: string, speedKmh?: number | null, incline?: number | null, resistance?: number | null): number {
  let met = MET_VALUES[type] ?? MET_VALUES.custom;

  if (speedKmh && speedKmh > 0) {
    if (type === 'running' || type === 'treadmill') {
      // ~1 MET per km/h at running speeds; walking speeds on a treadmill use walking METs.
      met = speedKmh < 7 ? Math.max(2.5, 0.6 * speedKmh + 0.5) : Math.min(23, speedKmh);
    } else if (type === 'walking' || type === 'incline_walking') {
      met = Math.max(2.0, Math.min(8, 0.6 * speedKmh + 0.5));
    } else if (type === 'cycling') {
      met = Math.max(4.0, Math.min(16, speedKmh * 0.35));
    }
  }

  if (incline && incline > 0 && (type === 'incline_walking' || type === 'treadmill' || type === 'walking')) {
    met += Math.min(incline, 30) * 0.4;
  }

  if (resistance && resistance > 0 && (type === 'stationary_cycling' || type === 'elliptical' || type === 'stair_climber' || type === 'rowing')) {
    met += Math.min(resistance, 30) * 0.15;
  }

  return met;
}

export function estimateCalories(
  type: string,
  durationMinutes: number,
  weightKg: number,
  speedKmh?: number | null,
  incline?: number | null,
  resistance?: number | null
): number {
  // Calories = MET x weight(kg) x time(hours)
  return Math.round(getMet(type, speedKmh, incline, resistance) * weightKg * (durationMinutes / 60));
}
