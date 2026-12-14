/**
 * Display formatting helpers for the FIT viewer.
 *
 * All conversions happen here so components stay clean.
 * Raw values are in SI units (meters, m/s, seconds, Celsius, bpm, watts).
 */

/** Format seconds as a human-readable duration (h:mm:ss or m:ss). */
export function formatDuration(seconds?: number): string {
  if (seconds === undefined || seconds === null || isNaN(seconds)) return "—";
  const s = Math.round(seconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
  }
  return `${m}:${String(sec).padStart(2, "0")}`;
}

/** Format meters as kilometers with 2 decimal places. */
export function formatDistance(meters?: number): string {
  if (meters === undefined || meters === null || isNaN(meters)) return "—";
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(2)} km`;
}

/** Format m/s as km/h with 1 decimal place. */
export function formatSpeed(mps?: number): string {
  if (mps === undefined || mps === null || isNaN(mps)) return "—";
  return `${(mps * 3.6).toFixed(1)} km/h`;
}

/** Format meters as elevation (m). */
export function formatAltitude(meters?: number): string {
  if (meters === undefined || meters === null || isNaN(meters)) return "—";
  return `${Math.round(meters)} m`;
}

/** Format heart rate (bpm). */
export function formatHeartRate(bpm?: number): string {
  if (bpm === undefined || bpm === null || isNaN(bpm)) return "—";
  return `${Math.round(bpm)} bpm`;
}

/** Format cadence (rpm). */
export function formatCadence(rpm?: number): string {
  if (rpm === undefined || rpm === null || isNaN(rpm)) return "—";
  return `${Math.round(rpm)} rpm`;
}

/** Format power (watts). */
export function formatPower(watts?: number): string {
  if (watts === undefined || watts === null || isNaN(watts)) return "—";
  return `${Math.round(watts)} W`;
}

/** Format temperature (Celsius). */
export function formatTemperature(celsius?: number): string {
  if (celsius === undefined || celsius === null || isNaN(celsius)) return "—";
  return `${celsius.toFixed(1)} °C`;
}

/** Format calories (kcal). */
export function formatCalories(kcal?: number): string {
  if (kcal === undefined || kcal === null || isNaN(kcal)) return "—";
  return `${Math.round(kcal)} kcal`;
}

/** Format an ISO timestamp as a readable local date-time. */
export function formatTimestamp(iso?: string): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
}

/** Format an ISO timestamp as a time-only string. */
export function formatTime(iso?: string): string {
  if (!iso) return "—";
  try {
    const d = new Date(iso);
    if (isNaN(d.getTime())) return "—";
    return d.toLocaleTimeString(undefined, {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
}

/** Format file size in bytes as a human-readable string. */
export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

/** Format a protocol version byte as major.minor. */
export function formatProtocolVersion(v?: number): string {
  if (v === undefined || v === null) return "—";
  const major = (v >> 4) & 0x0f;
  const minor = v & 0x0f;
  return `${major}.${minor}`;
}

/** Convert a semicircle coordinate to decimal degrees (WGS84). */
export function semicirclesToDegrees(semicircles: number): number {
  return semicircles * (180 / 2147483648);
}

/**
 * Downsample an array of records for chart rendering.
 * Uses stride-based sampling to preserve the overall shape.
 * Returns indices into the original array plus the values.
 */
export function downsample<T>(arr: T[], maxPoints: number): T[] {
  if (arr.length <= maxPoints) return arr;
  const stride = Math.ceil(arr.length / maxPoints);
  const result: T[] = [];
  for (let i = 0; i < arr.length; i += stride) {
    result.push(arr[i]);
  }
  // Always include the last point
  if (result[result.length - 1] !== arr[arr.length - 1]) {
    result.push(arr[arr.length - 1]);
  }
  return result;
}
