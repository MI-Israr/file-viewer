"use client";

import type { FitsDocument, FitsHdu } from "@/utils/fits/types";

interface FitsOverviewPanelProps {
  document: FitsDocument;
  selectedHdu: FitsHdu | undefined;
  hduTypeLabel: (hdu: FitsHdu) => string;
  hduDimensions: (hdu: FitsHdu) => string;
}

export default function FitsOverviewPanel({
  document,
  selectedHdu,
  hduTypeLabel,
  hduDimensions,
}: FitsOverviewPanelProps) {
  const { fileInfo, overview, hdus } = document;

  const fields: { label: string; value: string }[] = [];

  fields.push({ label: "HDU Count", value: String(fileInfo.hduCount) });
  fields.push({
    label: "Valid FITS",
    value: fileInfo.isValid ? "Yes" : "No",
  });

  if (overview.object) fields.push({ label: "Object", value: overview.object });
  if (overview.telescope)
    fields.push({ label: "Telescope", value: overview.telescope });
  if (overview.instrument)
    fields.push({ label: "Instrument", value: overview.instrument });
  if (overview.observer)
    fields.push({ label: "Observer", value: overview.observer });
  if (overview.dateObs)
    fields.push({ label: "Date Observed", value: overview.dateObs });
  if (overview.exposureTime !== undefined)
    fields.push({
      label: "Exposure Time",
      value: `${overview.exposureTime} s`,
    });
  if (overview.filter) fields.push({ label: "Filter", value: overview.filter });
  if (overview.bunit) fields.push({ label: "BUNIT", value: overview.bunit });
  if (overview.origin) fields.push({ label: "Origin", value: overview.origin });

  if (fileInfo.checksum)
    fields.push({ label: "CHECKSUM", value: fileInfo.checksum });
  if (fileInfo.datasum)
    fields.push({ label: "DATASUM", value: fileInfo.datasum });

  // Selected HDU info
  if (selectedHdu) {
    fields.push({
      label: "Selected HDU",
      value: `${selectedHdu.index} (${hduTypeLabel(selectedHdu)})`,
    });
    if (selectedHdu.extName)
      fields.push({ label: "EXTNAME", value: selectedHdu.extName });
    fields.push({
      label: "Dimensions",
      value: hduDimensions(selectedHdu),
    });
    if (selectedHdu.imageMetadata) {
      fields.push({
        label: "BITPIX",
        value: String(selectedHdu.imageMetadata.bitpix),
      });
      fields.push({
        label: "NAXIS",
        value: String(selectedHdu.imageMetadata.naxis),
      });
      if (selectedHdu.imageMetadata.bscale !== 1)
        fields.push({
          label: "BSCALE",
          value: String(selectedHdu.imageMetadata.bscale),
        });
      if (selectedHdu.imageMetadata.bzero !== 0)
        fields.push({
          label: "BZERO",
          value: String(selectedHdu.imageMetadata.bzero),
        });
    }
    if (selectedHdu.tableMetadata) {
      fields.push({
        label: "Columns",
        value: String(selectedHdu.tableMetadata.columns.length),
      });
      fields.push({
        label: "Rows",
        value: selectedHdu.tableMetadata.rowCount.toLocaleString(),
      });
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-outline-variant bg-surface p-4">
        <h3 className="mb-3 text-sm font-semibold">File Overview</h3>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {fields.map((field, i) => (
            <div
              key={i}
              className="flex items-center justify-between rounded-md border border-outline-variant/50 px-3 py-2"
            >
              <span className="text-xs text-on-surface-variant">
                {field.label}
              </span>
              <span className="ml-2 truncate font-mono text-xs font-medium">
                {field.value}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* HDU summary list */}
      <div className="rounded-lg border border-outline-variant bg-surface p-4">
        <h3 className="mb-3 text-sm font-semibold">HDU Summary</h3>
        <div className="space-y-1">
          {hdus.map((hdu) => (
            <div
              key={hdu.index}
              className="flex items-center gap-3 rounded-md px-2 py-1.5 text-xs hover:bg-surface-variant/5"
            >
              <span className="w-16 font-mono font-semibold">
                HDU {hdu.index}
              </span>
              <span className="w-20 rounded bg-surface-variant/20 px-1.5 py-0.5 text-center font-medium">
                {hduTypeLabel(hdu)}
              </span>
              {hdu.extName && (
                <span className="flex-1 truncate font-medium">
                  {hdu.extName}
                </span>
              )}
              <span className="ml-auto font-mono text-on-surface-variant">
                {hduDimensions(hdu)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
