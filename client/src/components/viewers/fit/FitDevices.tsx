"use client";

import type { FitDevice } from "@/utils/fit/types";

interface FitDevicesProps {
  devices: FitDevice[];
}

function DeviceRow({
  label,
  value,
}: {
  label: string;
  value: string | undefined;
}) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex justify-between items-center py-1.5 border-b border-outline-variant/10 last:border-0">
      <span className="text-xs text-on-surface-variant">{label}</span>
      <span className="text-xs font-medium text-on-surface text-right">
        {value}
      </span>
    </div>
  );
}

export default function FitDevices({ devices }: FitDevicesProps) {
  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold text-on-surface">
        Device Information ({devices.length})
      </h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {devices.map((device, i) => (
          <div
            key={i}
            className="bg-surface-container-lowest border border-outline-variant/20 rounded-xl p-4"
          >
            <h3 className="text-sm font-semibold text-on-surface mb-2">
              {device.productName ||
                device.product ||
                `Device ${device.deviceIndex ?? i + 1}`}
            </h3>
            <DeviceRow label="Manufacturer" value={device.manufacturer} />
            <DeviceRow label="Product" value={device.product} />
            <DeviceRow label="Product name" value={device.productName} />
            <DeviceRow
              label="Serial number"
              value={
                device.serialNumber !== undefined
                  ? String(device.serialNumber)
                  : undefined
              }
            />
            <DeviceRow
              label="Software version"
              value={
                device.softwareVersion !== undefined
                  ? String(device.softwareVersion)
                  : undefined
              }
            />
            <DeviceRow
              label="Hardware version"
              value={
                device.hardwareVersion !== undefined
                  ? String(device.hardwareVersion)
                  : undefined
              }
            />
            <DeviceRow
              label="Device index"
              value={
                device.deviceIndex !== undefined
                  ? String(device.deviceIndex)
                  : undefined
              }
            />
            <DeviceRow
              label="Device type"
              value={
                device.deviceType !== undefined
                  ? String(device.deviceType)
                  : undefined
              }
            />
            <DeviceRow label="Battery status" value={device.batteryStatus} />
            <DeviceRow
              label="Battery level"
              value={
                device.batteryLevel !== undefined
                  ? `${device.batteryLevel}%`
                  : undefined
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}
