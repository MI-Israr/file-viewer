/**
 * Normalized FIT document types.
 *
 * These are the clean, UI-friendly types that the FIT worker returns to the
 * main thread. They are deliberately decoupled from the fit-file-parser
 * library's internal types so the React layer never depends on parser
 * internals.
 */

/** File-level metadata extracted from the FIT header and file_id message. */
export interface FitFileInfo {
  /** File size in bytes. */
  fileSize: number;
  /** FIT protocol version (major.minor encoded as a single byte). */
  protocolVersion?: number;
  /** FIT profile version (Garmin SDK profile version number). */
  profileVersion?: number;
  /** File type from the file_id message (e.g. "activity", "workout"). */
  fileType?: string;
  /** Manufacturer name or raw ID. */
  manufacturer?: string;
  /** Product name or raw ID. */
  product?: string;
  /** Device serial number. */
  serialNumber?: number;
  /** Time the file was created (UTC). */
  timeCreated?: string;
}

/** Normalized activity-level summary. */
export interface FitActivity {
  /** Sport (e.g. "running", "cycling"). */
  sport?: string;
  /** Sub-sport (e.g. "trail", "road"). */
  subSport?: string;
  /** Activity start time (ISO UTC). */
  startTime?: string;
  /** Activity end time (ISO UTC). */
  endTime?: string;
  /** Total timer duration in seconds. */
  totalTimerTime?: number;
  /** Total elapsed time in seconds. */
  totalElapsedTime?: number;
  /** Total distance in meters. */
  totalDistance?: number;
  /** Total calories in kcal. */
  totalCalories?: number;
  /** Total ascent in meters. */
  totalAscent?: number;
  /** Total descent in meters. */
  totalDescent?: number;
  /** Number of sessions in the file. */
  numSessions?: number;
  /** Number of laps. */
  numLaps?: number;
  /** Number of records. */
  numRecords?: number;
}

/** Normalized session summary. */
export interface FitSession {
  sport?: string;
  subSport?: string;
  sportProfileName?: string;
  startTime?: string;
  totalElapsedTime?: number;
  totalTimerTime?: number;
  totalDistance?: number;
  totalCalories?: number;
  avgSpeed?: number;
  maxSpeed?: number;
  avgHeartRate?: number;
  maxHeartRate?: number;
  avgCadence?: number;
  maxCadence?: number;
  avgPower?: number;
  maxPower?: number;
  normalizedPower?: number;
  totalAscent?: number;
  totalDescent?: number;
  avgTemperature?: number;
  maxTemperature?: number;
  minTemperature?: number;
  avgAltitude?: number;
  maxAltitude?: number;
  minAltitude?: number;
  trainingStressScore?: number;
  intensityFactor?: number;
  totalMovingTime?: number;
  numLaps?: number;
}

/** Normalized lap summary. */
export interface FitLap {
  lapNumber: number;
  startTime?: string;
  totalElapsedTime?: number;
  totalTimerTime?: number;
  totalDistance?: number;
  totalCalories?: number;
  avgSpeed?: number;
  maxSpeed?: number;
  avgHeartRate?: number;
  maxHeartRate?: number;
  avgCadence?: number;
  maxCadence?: number;
  avgPower?: number;
  maxPower?: number;
  normalizedPower?: number;
  totalAscent?: number;
  totalDescent?: number;
  avgTemperature?: number;
  maxTemperature?: number;
  avgAltitude?: number;
  maxAltitude?: number;
  minAltitude?: number;
}

/** Normalized record (track point). */
export interface FitRecord {
  timestamp?: string;
  /** Latitude in decimal degrees (WGS84). */
  latitude?: number;
  /** Longitude in decimal degrees (WGS84). */
  longitude?: number;
  /** Altitude/elevation in meters. */
  altitude?: number;
  /** Cumulative distance in meters. */
  distance?: number;
  /** Speed in m/s. */
  speed?: number;
  /** Heart rate in bpm. */
  heartRate?: number;
  /** Cadence in rpm. */
  cadence?: number;
  /** Power in watts. */
  power?: number;
  /** Temperature in degrees Celsius. */
  temperature?: number;
  /** Grade/slope in percent. */
  grade?: number;
}

/** Normalized event. */
export interface FitEvent {
  timestamp?: string;
  event?: string;
  eventType?: string;
  data?: number;
}

/** Normalized device info. */
export interface FitDevice {
  deviceIndex?: number;
  deviceType?: number;
  manufacturer?: string;
  product?: string;
  productName?: string;
  serialNumber?: number;
  softwareVersion?: number;
  hardwareVersion?: number;
  batteryStatus?: string;
  batteryLevel?: number;
}

/** Normalized developer field description. */
export interface FitDeveloperField {
  developerDataIndex?: number;
  fieldDefinitionNumber?: number;
  fieldName?: string;
  units?: string;
  fitBaseType?: string;
  scale?: number;
  offset?: number;
}

/** Normalized developer data ID. */
export interface FitDeveloperDataId {
  developerDataIndex?: number;
  manufacturerId?: string;
  applicationVersion?: number;
  developerId?: string;
  applicationId?: string;
}

/** A non-fatal warning encountered during parsing. */
export interface FitWarning {
  message: string;
  code?: string;
}

/**
 * The complete normalized FIT document returned by the worker.
 * All values are plain JSON-serializable types so they can cross the
 * worker boundary via structured clone.
 */
export interface FitDocument {
  fileInfo: FitFileInfo;
  activity: FitActivity;
  sessions: FitSession[];
  laps: FitLap[];
  records: FitRecord[];
  events: FitEvent[];
  devices: FitDevice[];
  developerFields: FitDeveloperField[];
  developerDataIds: FitDeveloperDataId[];
  warnings: FitWarning[];
  parseTimeMs: number;
}
