/**
 * FIT parser adapter.
 *
 * Normalizes the output of the `fit-file-parser` library into the clean
 * `FitDocument` type. This module deliberately avoids statically
 * importing `fit-file-parser` (which pulls in the ~460KB generated
 * Garmin profile) so that the heavy parser stays out of the module
 * graph until the FIT worker actually runs. The worker loads it
 * lazily via the `loadFitParser` helper below.
 *
 * Privacy: all parsing happens in-browser. No data is sent anywhere.
 */

import type {
  FitActivity,
  FitDevice,
  FitDocument,
  FitEvent,
  FitFileInfo,
  FitLap,
  FitRecord,
  FitSession,
  FitWarning,
  FitDeveloperField,
  FitDeveloperDataId,
} from "./types";
import { detectFitHeader } from "./fitHeader";

/**
 * Minimal structural type for the fit-file-parser constructor and the
 * shape of its callback data. We avoid importing the package's
 * internal types directly because the package `exports` map does not
 * expose subpath imports. This interface covers only the fields the
 * adapter touches.
 */
export interface FitParserCtor {
  new (options: { mode: string; force: boolean }): {
    parse(
      buffer: ArrayBuffer,
      callback: (error: string | undefined, data: unknown) => void,
    ): void;
  };
}

/**
 * Minimal structural type for the fit-file-parser output.
 * We avoid importing the package's internal types directly because the
 * package `exports` map does not expose subpath imports. This interface
 * covers only the fields we access in the adapter.
 */
interface FitParserResult {
  protocolVersion?: number;
  profileVersion?: number;
  file_ids?: {
    type?: string | number;
    manufacturer?: string | number;
    product?: number;
    product_name?: string;
    serial_number?: number;
    time_created?: Date;
  }[];
  activity?: {
    total_timer_time?: number;
    num_sessions?: number;
    timestamp?: Date;
  };
  sports?: {
    sport?: string | number;
    sub_sport?: string | number;
    name?: string;
  }[];
  sessions?: Record<string, unknown>[];
  laps?: Record<string, unknown>[];
  records?: Record<string, unknown>[];
  events?: Record<string, unknown>[];
  device_infos?: Record<string, unknown>[];
  developer_data_ids?: Record<string, unknown>[];
  field_descriptions?: Record<string, unknown>[];
}

/**
 * Lazily load the `fit-file-parser` default export. The parser is
 * fetched on first use and cached for subsequent calls in the same
 * worker. Keeping the import lazy prevents the ~460KB generated
 * Garmin profile data from entering the build's module graph for
 * routes that never touch a FIT file.
 */
let cachedFitParser: Promise<FitParserCtor> | null = null;
export function loadFitParser(): Promise<FitParserCtor> {
  if (cachedFitParser) return cachedFitParser;
  cachedFitParser = import(
    /* webpackChunkName: "fit-file-parser" */
    "fit-file-parser"
  ).then((mod) => {
    const candidate = (mod as { default?: FitParserCtor }).default ?? (mod as unknown as FitParserCtor);
    return candidate;
  });
  return cachedFitParser;
}

/**
 * Parse a FIT file from an ArrayBuffer and return a normalized FitDocument.
 *
 * The parser is configured with `mode: "list"` so sessions/laps/records are
 * flat arrays. Units are kept in raw SI (meters, m/s, seconds, bpm, watts,
 * Celsius) — the UI layer handles display conversions.
 */
export function parseFitBuffer(
  buffer: ArrayBuffer,
  fileSize: number,
  ParserCtor: FitParserCtor,
): FitDocument {
  const startTime = performance.now();
  const warnings: FitWarning[] = [];

  // Validate the header before invoking the parser
  const header = detectFitHeader(buffer);
  if (!header.valid) {
    throw new Error(
      "This file does not contain a valid FIT header. The FIT signature '.FIT' was not found.",
    );
  }

  // Configure the parser: keep raw SI units, list mode for flat arrays
  const parser = new ParserCtor({
    mode: "list",
    force: true, // continue parsing even with unknown messages
  });

  let parsed: FitParserResult | undefined;
  let parseError: string | undefined;

  try {
    // fit-file-parser supports both callback and async APIs.
    // The callback API is synchronous internally for ArrayBuffer input.
    parser.parse(buffer, (error, data) => {
      parseError = error;
      parsed = data as unknown as FitParserResult | undefined;
    });
  } catch (err) {
    throw new Error(
      `Failed to parse FIT file: ${err instanceof Error ? err.message : "unknown error"}`,
    );
  }

  if (parseError && !parsed) {
    throw new Error(`FIT parsing failed: ${parseError}`);
  }

  if (parseError) {
    warnings.push({
      message: parseError,
      code: "parser_warning",
    });
  }

  if (!parsed) {
    throw new Error("The FIT parser returned no data.");
  }

  const fileInfo = extractFileInfo(parsed, fileSize, header);
  const activity = extractActivity(parsed);
  const sessions = extractSessions(parsed);
  const laps = extractLaps(parsed);
  const records = extractRecords(parsed);
  const events = extractEvents(parsed);
  const devices = extractDevices(parsed);
  const developerFields = extractDeveloperFields(parsed);
  const developerDataIds = extractDeveloperDataIds(parsed);

  // Update activity counts from normalized arrays
  activity.numLaps = laps.length;
  activity.numRecords = records.length;

  const parseTimeMs = Math.round(performance.now() - startTime);

  return {
    fileInfo,
    activity,
    sessions,
    laps,
    records,
    events,
    devices,
    developerFields,
    developerDataIds,
    warnings,
    parseTimeMs,
  };
}

// ─── Helpers ──────────────────────────────────────────────────────────

function safeDate(d: unknown): string | undefined {
  if (!d || !(d instanceof Date) || isNaN(d.getTime())) return undefined;
  return d.toISOString();
}

function safeString(v: unknown): string | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v === "string") return v;
  return String(v);
}

function safeNumber(v: unknown): number | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v === "number" && !isNaN(v) && isFinite(v)) return v;
  return undefined;
}

function extractFileInfo(
  parsed: FitParserResult,
  fileSize: number,
  header: { protocolVersion: number; profileVersion: number },
): FitFileInfo {
  const fileId = parsed.file_ids?.[0];
  return {
    fileSize,
    protocolVersion: header.protocolVersion,
    profileVersion: header.profileVersion,
    fileType: safeString(parsed.file_ids?.[0]?.type),
    manufacturer: safeString(fileId?.manufacturer),
    product: safeString(fileId?.product) ?? safeString(fileId?.product_name),
    serialNumber: safeNumber(fileId?.serial_number),
    timeCreated: safeDate(fileId?.time_created),
  };
}

function extractActivity(parsed: FitParserResult): FitActivity {
  const act = parsed.activity;
  const session = parsed.sessions?.[0];
  const sport = parsed.sports?.[0];

  const startTime =
    safeDate(session?.start_time) ??
    safeDate(parsed.records?.[0]?.timestamp) ??
    safeDate(act?.timestamp);

  const endTime =
    safeDate(parsed.records?.[parsed.records.length - 1]?.timestamp) ??
    safeDate(act?.timestamp);

  return {
    sport: safeString(sport?.sport) ?? safeString(session?.sport),
    subSport: safeString(sport?.sub_sport) ?? safeString(session?.sub_sport),
    startTime,
    endTime,
    totalTimerTime: safeNumber(act?.total_timer_time),
    totalElapsedTime: safeNumber(session?.total_elapsed_time),
    totalDistance: safeNumber(session?.total_distance),
    totalCalories: safeNumber(session?.total_calories),
    totalAscent: safeNumber(session?.total_ascent),
    totalDescent: safeNumber(session?.total_descent),
    numSessions: safeNumber(act?.num_sessions) ?? parsed.sessions?.length,
  };
}

function extractSessions(parsed: FitParserResult): FitSession[] {
  if (!parsed.sessions || parsed.sessions.length === 0) return [];
  return parsed.sessions.map((s) => ({
    sport: safeString(s.sport),
    subSport: safeString(s.sub_sport),
    sportProfileName: safeString(s.sport_profile_name),
    startTime: safeDate(s.start_time),
    totalElapsedTime: safeNumber(s.total_elapsed_time),
    totalTimerTime: safeNumber(s.total_timer_time),
    totalDistance: safeNumber(s.total_distance),
    totalCalories: safeNumber(s.total_calories),
    avgSpeed: safeNumber(s.avg_speed),
    maxSpeed: safeNumber(s.max_speed),
    avgHeartRate: safeNumber(s.avg_heart_rate),
    maxHeartRate: safeNumber(s.max_heart_rate),
    avgCadence: safeNumber(s.avg_cadence),
    maxCadence: safeNumber(s.max_cadence),
    avgPower: safeNumber(s.avg_power),
    maxPower: safeNumber(s.max_power),
    normalizedPower: safeNumber(s.normalized_power),
    totalAscent: safeNumber(s.total_ascent),
    totalDescent: safeNumber(s.total_descent),
    avgTemperature: safeNumber(s.avg_temperature),
    maxTemperature: safeNumber(s.max_temperature),
    minTemperature: safeNumber(s.min_temperature),
    avgAltitude: safeNumber(s.avg_altitude),
    maxAltitude: safeNumber(s.max_altitude),
    minAltitude: safeNumber(s.min_altitude),
    trainingStressScore: safeNumber(s.training_stress_score),
    intensityFactor: safeNumber(s.intensity_factor),
    totalMovingTime: safeNumber(s.total_moving_time),
    numLaps: safeNumber(s.num_laps),
  }));
}

function extractLaps(parsed: FitParserResult): FitLap[] {
  if (!parsed.laps || parsed.laps.length === 0) return [];
  return parsed.laps.map((lap, i) => ({
    lapNumber: i + 1,
    startTime: safeDate(lap.start_time),
    totalElapsedTime: safeNumber(lap.total_elapsed_time),
    totalTimerTime: safeNumber(lap.total_timer_time),
    totalDistance: safeNumber(lap.total_distance),
    totalCalories: safeNumber(lap.total_calories),
    avgSpeed: safeNumber(lap.avg_speed),
    maxSpeed: safeNumber(lap.max_speed),
    avgHeartRate: safeNumber(lap.avg_heart_rate),
    maxHeartRate: safeNumber(lap.max_heart_rate),
    avgCadence: safeNumber(lap.avg_cadence),
    maxCadence: safeNumber(lap.max_cadence),
    avgPower: safeNumber(lap.avg_power),
    maxPower: safeNumber(lap.max_power),
    normalizedPower: safeNumber(lap.normalized_power),
    totalAscent: safeNumber(lap.total_ascent),
    totalDescent: safeNumber(lap.total_descent),
    avgTemperature: safeNumber(lap.avg_temperature),
    maxTemperature: safeNumber(lap.max_temperature),
    avgAltitude: safeNumber(lap.avg_altitude),
    maxAltitude: safeNumber(lap.max_altitude),
    minAltitude: safeNumber(lap.min_altitude),
  }));
}

function extractRecords(parsed: FitParserResult): FitRecord[] {
  if (!parsed.records || parsed.records.length === 0) return [];
  return parsed.records.map((r) => ({
    timestamp: safeDate(r.timestamp),
    latitude: safeNumber(r.position_lat),
    longitude: safeNumber(r.position_long),
    altitude: safeNumber(r.altitude ?? r.enhanced_altitude),
    distance: safeNumber(r.distance),
    speed: safeNumber(r.speed ?? r.enhanced_speed),
    heartRate: safeNumber(r.heart_rate),
    cadence: safeNumber(r.cadence),
    power: safeNumber(r.power),
    temperature: safeNumber(r.temperature),
    grade: safeNumber(r.grade),
  }));
}

function extractEvents(parsed: FitParserResult): FitEvent[] {
  if (!parsed.events || parsed.events.length === 0) return [];
  return parsed.events.map((e) => ({
    timestamp: safeDate(e.timestamp),
    event: safeString(e.event),
    eventType: safeString(e.event_type),
    data: safeNumber(e.data),
  }));
}

function extractDevices(parsed: FitParserResult): FitDevice[] {
  if (!parsed.device_infos || parsed.device_infos.length === 0) return [];
  return parsed.device_infos.map((d) => ({
    deviceIndex: safeNumber(d.device_index),
    deviceType: safeNumber(d.device_type),
    manufacturer: safeString(d.manufacturer),
    product: safeString(d.product),
    productName: safeString(d.product_name),
    serialNumber: safeNumber(d.serial_number),
    softwareVersion: safeNumber(d.software_version),
    hardwareVersion: safeNumber(d.hardware_version),
    batteryStatus: safeString(d.battery_status),
    batteryLevel: safeNumber(d.battery_level),
  }));
}

function extractDeveloperFields(parsed: FitParserResult): FitDeveloperField[] {
  if (!parsed.field_descriptions || parsed.field_descriptions.length === 0)
    return [];
  return parsed.field_descriptions.map((f) => ({
    developerDataIndex: safeNumber(f.developer_data_index),
    fieldDefinitionNumber: safeNumber(f.field_definition_number),
    fieldName: safeString(f.field_name),
    units: safeString(f.units),
    fitBaseType: safeString(f.fit_base_type_id),
    scale: safeNumber(f.scale),
    offset: safeNumber(f.offset),
  }));
}

function extractDeveloperDataIds(
  parsed: FitParserResult,
): FitDeveloperDataId[] {
  if (!parsed.developer_data_ids || parsed.developer_data_ids.length === 0)
    return [];
  return parsed.developer_data_ids.map((d) => ({
    developerDataIndex: safeNumber(d.developer_data_index),
    manufacturerId: safeString(d.manufacturer_id),
    applicationVersion: safeNumber(d.application_version),
    developerId: Array.isArray(d.developer_id)
      ? d.developer_id.filter((v) => v !== null).join(",")
      : undefined,
    applicationId: Array.isArray(d.application_id)
      ? d.application_id.filter((v) => v !== null).join(",")
      : undefined,
  }));
}
