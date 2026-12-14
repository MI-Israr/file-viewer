/**
 * FIT binary header detection and validation.
 *
 * FIT file structure (per the Garmin FIT SDK specification):
 *   ┌───────────────────────────┐
 *   │ File Header (12 or 14 B)  │
 *   ├───────────────────────────┤
 *   │ Definition Messages       │
 *   ├───────────────────────────┤
 *   │ Data Messages             │
 *   ├───────────────────────────┤
 *   │ CRC (2 B, if header ≥ 14) │
 *   └───────────────────────────┘
 *
 * Header layout:
 *   Byte 0:    header size (always 12 or 14)
 *   Byte 1:    protocol version (major << 4 | minor)
 *   Bytes 2-3: profile version (little-endian uint16)
 *   Bytes 4-7: data size (little-endian uint32)
 *   Byte 8-11: ".FIT" signature (0x2E 0x46 0x49 0x54)
 *   Bytes 12-13: CRC (only when header size === 14)
 */

export interface FitHeaderInfo {
  valid: boolean;
  headerSize: number;
  protocolVersion: number;
  profileVersion: number;
  dataSize: number;
  hasSignature: boolean;
  hasCrc: boolean;
  /** Protocol version major nibble. */
  protocolMajor: number;
  /** Protocol version minor nibble. */
  protocolMinor: number;
}

/**
 * Inspects the first bytes of a file to determine whether it is a valid FIT
 * file. Only reads a bounded header chunk — never the whole file.
 *
 * @param buffer At least 14 bytes from the start of the file.
 * @returns Structured header info, or `valid: false` if not a FIT file.
 */
export function detectFitHeader(
  buffer: ArrayBuffer | Uint8Array,
): FitHeaderInfo {
  const bytes = buffer instanceof ArrayBuffer ? new Uint8Array(buffer) : buffer;

  // Minimum FIT header is 12 bytes
  if (bytes.length < 12) {
    return {
      valid: false,
      headerSize: 0,
      protocolVersion: 0,
      profileVersion: 0,
      dataSize: 0,
      hasSignature: false,
      hasCrc: false,
      protocolMajor: 0,
      protocolMinor: 0,
    };
  }

  const headerSize = bytes[0];

  // Header size must be 12 or 14 per the FIT specification
  if (headerSize !== 12 && headerSize !== 14) {
    return {
      valid: false,
      headerSize,
      protocolVersion: 0,
      profileVersion: 0,
      dataSize: 0,
      hasSignature: false,
      hasCrc: false,
      protocolMajor: 0,
      protocolMinor: 0,
    };
  }

  // Check the ".FIT" signature at bytes 8-11
  const sig =
    bytes[8] === 0x2e &&
    bytes[9] === 0x46 &&
    bytes[10] === 0x49 &&
    bytes[11] === 0x54;

  if (!sig) {
    return {
      valid: false,
      headerSize,
      protocolVersion: 0,
      profileVersion: 0,
      dataSize: 0,
      hasSignature: false,
      hasCrc: headerSize === 14,
      protocolMajor: 0,
      protocolMinor: 0,
    };
  }

  const protocolVersion = bytes[1];
  const profileVersion = bytes[2] | (bytes[3] << 8);
  const dataSize =
    bytes[4] | (bytes[5] << 8) | (bytes[6] << 16) | (bytes[7] << 24);

  return {
    valid: true,
    headerSize,
    protocolVersion,
    profileVersion,
    dataSize: dataSize >>> 0, // ensure unsigned
    hasSignature: true,
    hasCrc: headerSize === 14,
    protocolMajor: (protocolVersion >> 4) & 0x0f,
    protocolMinor: protocolVersion & 0x0f,
  };
}

/**
 * Quick boolean check: does this buffer start with a valid FIT header?
 */
export function isFitFile(buffer: ArrayBuffer | Uint8Array): boolean {
  return detectFitHeader(buffer).valid;
}
