/**
 * Generates a minimal valid FIT activity file for the sample.
 *
 * Uses the FitEncoder from fit-file-parser to ensure correct binary format.
 *
 * Run: node scratch/generate-fit-sample.mjs
 */

import { writeFileSync, mkdirSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));

const { FitEncoder, FitBaseType } = await import("fit-file-parser");

const encoder = new FitEncoder({
  protocolVersion: 0x10,
  profileVersion: 2140,
});

const FIT_EPOCH = 631065600000;
const startDate = new Date("2026-09-01T10:00:00Z");
const fitTimestamp = Math.floor((startDate.getTime() - FIT_EPOCH) / 1000);

const baseLat = 47.6062;
const baseLon = -122.3321;
const degToSemi = (deg) => Math.round(deg * (2147483648 / 180));

// ─── File ID (mesg_num=0) ───
encoder.writeMessage(
  0,
  [
    { number: 0, baseType: FitBaseType.Enum, size: 1, value: 4 }, // type = activity
    { number: 1, baseType: FitBaseType.Uint16, size: 2, value: 1 }, // manufacturer = garmin
    { number: 2, baseType: FitBaseType.Uint16, size: 2, value: 100 }, // product
    { number: 3, baseType: FitBaseType.Uint32z, size: 4, value: 1234567890 }, // serial_number
    { number: 4, baseType: FitBaseType.Uint32, size: 4, value: fitTimestamp }, // time_created
    { number: 5, baseType: FitBaseType.Uint16, size: 2, value: 0 }, // number
  ],
  0,
);

// ─── Record (mesg_num=20, local=3) ───
// Write 20 records with GPS, HR, cadence, distance, speed, altitude
for (let i = 0; i < 20; i++) {
  encoder.writeMessage(
    20,
    [
      {
        number: 253,
        baseType: FitBaseType.Uint32,
        size: 4,
        value: fitTimestamp + i,
      },
      {
        number: 0,
        baseType: FitBaseType.Sint32,
        size: 4,
        value: degToSemi(baseLat + 0.001 * Math.sin(i * 0.3)),
      },
      {
        number: 1,
        baseType: FitBaseType.Sint32,
        size: 4,
        value: degToSemi(baseLon + 0.001 * Math.cos(i * 0.3)),
      },
      {
        number: 3,
        baseType: FitBaseType.Uint8,
        size: 1,
        value: 120 + Math.round(10 * Math.sin(i * 0.5)),
      },
      {
        number: 4,
        baseType: FitBaseType.Uint8,
        size: 1,
        value: 70 + Math.round(5 * Math.sin(i * 0.4)),
      },
      {
        number: 5,
        baseType: FitBaseType.Uint32,
        size: 4,
        value: Math.round(i * 50 * 100),
      }, // distance (m * 100)
      {
        number: 6,
        baseType: FitBaseType.Uint16,
        size: 2,
        value: Math.round(3.0 * 1000),
      }, // speed (m/s * 1000)
      {
        number: 2,
        baseType: FitBaseType.Uint16,
        size: 2,
        value: Math.round((50 + 5 * Math.sin(i * 0.2) + 500) * 5),
      }, // altitude
    ],
    3,
  );
}

// ─── Session (mesg_num=18, local=2) ───
encoder.writeMessage(
  18,
  [
    { number: 253, baseType: FitBaseType.Uint32, size: 4, value: fitTimestamp },
    { number: 5, baseType: FitBaseType.Enum, size: 1, value: 1 }, // sport = running
    { number: 6, baseType: FitBaseType.Enum, size: 1, value: 0 }, // sub_sport = generic
    { number: 7, baseType: FitBaseType.Uint16, size: 2, value: 20 * 1000 }, // total_elapsed_time
    { number: 9, baseType: FitBaseType.Uint32, size: 4, value: 1000 * 100 }, // total_distance
    { number: 14, baseType: FitBaseType.Uint8, size: 1, value: 125 }, // avg_heart_rate
  ],
  2,
);

// ─── Lap (mesg_num=19, local=1) ───
encoder.writeMessage(
  19,
  [
    { number: 253, baseType: FitBaseType.Uint32, size: 4, value: fitTimestamp },
    { number: 7, baseType: FitBaseType.Uint16, size: 2, value: 20 * 1000 }, // total_elapsed_time
    { number: 9, baseType: FitBaseType.Uint32, size: 4, value: 1000 * 100 }, // total_distance
    { number: 14, baseType: FitBaseType.Uint8, size: 1, value: 125 }, // avg_heart_rate
    { number: 8, baseType: FitBaseType.Uint16, size: 2, value: 3000 }, // avg_speed (3.0 m/s * 1000)
  ],
  1,
);

// ─── Activity (mesg_num=34, local=4) ───
encoder.writeMessage(
  34,
  [
    {
      number: 253,
      baseType: FitBaseType.Uint32,
      size: 4,
      value: fitTimestamp + 20,
    },
    { number: 1, baseType: FitBaseType.Uint32, size: 4, value: 20 * 1000 }, // total_timer_time
    { number: 2, baseType: FitBaseType.Uint8, size: 1, value: 1 }, // num_sessions
  ],
  4,
);

const fitFile = encoder.close();

const outPath = join(
  __dirname,
  "..",
  "public",
  "samples",
  "fit",
  "sample-activity.fit",
);
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, fitFile);
console.log(`FIT sample written to ${outPath} (${fitFile.length} bytes)`);
