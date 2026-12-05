"use client";

import React from "react";

export interface AddressParts {
  line1: string;
  line2: string;
  landmark: string;
  city: string;
  state: string;
  pinCode: string;
}

export const EMPTY_ADDRESS: AddressParts = {
  line1: "",
  line2: "",
  landmark: "",
  city: "",
  state: "",
  pinCode: "",
};

export function formatAddress(parts: AddressParts): string {
  const lines: string[] = [];
  if (parts.line1.trim()) lines.push(parts.line1.trim());
  if (parts.line2.trim()) lines.push(parts.line2.trim());
  if (parts.landmark.trim()) lines.push(`Landmark: ${parts.landmark.trim()}`);
  const cityState = [parts.city.trim(), parts.state.trim()]
    .filter(Boolean)
    .join(", ");
  const cityStatePin = [cityState, parts.pinCode.trim() ? `- ${parts.pinCode.trim()}` : ""]
    .filter(Boolean)
    .join(" ");
  if (cityStatePin) lines.push(cityStatePin);
  return lines.join("\n");
}

export function parseAddress(raw: string): AddressParts {
  if (!raw || !raw.trim()) return { ...EMPTY_ADDRESS };
  const lines = raw
    .split("\n")
    .map((l) => l.trim())
    .filter(Boolean);

  const result: AddressParts = { ...EMPTY_ADDRESS };
  const remaining: string[] = [];

  for (const line of lines) {
    if (line.toLowerCase().startsWith("landmark:")) {
      result.landmark = line.replace(/^landmark:\s*/i, "").trim();
      continue;
    }
    const pinMatch = line.match(/^(.*?)(?:\s*-\s*|\s+)(\d{5,6})(?:,.*)?$/);
    if (pinMatch && line.includes(",")) {
      const beforePin = pinMatch[1];
      result.pinCode = pinMatch[2];
      const commaParts = beforePin.split(",").map((p) => p.trim());
      if (commaParts.length >= 2) {
        result.city = commaParts[0];
        result.state = commaParts.slice(1).join(", ");
      } else {
        result.city = beforePin;
      }
      continue;
    }
    remaining.push(line);
  }

  result.line1 = remaining[0] || "";
  result.line2 = remaining.slice(1).join(", ");
  return result;
}

export function validateAddressParts(parts: AddressParts): string | null {
  if (!parts.line1.trim()) return "Please enter Address Line 1.";
  if (!parts.line2.trim()) return "Please enter Address Line 2.";
  if (!parts.landmark.trim()) return "Please enter a Landmark.";
  if (!parts.city.trim()) return "Please enter your City.";
  if (!parts.state.trim()) return "Please enter your State.";
  if (!parts.pinCode.trim()) return "Please enter your PIN Code.";
  return null;
}

interface AddressFieldsProps {
  value: AddressParts;
  onChange: (next: AddressParts) => void;
  required?: boolean;
  requiredAll?: boolean;
  compact?: boolean;
}

export function AddressFields({
  value,
  onChange,
  required = false,
  requiredAll = false,
  compact = false,
}: AddressFieldsProps) {
  const inputCls = compact
    ? "w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-2.5 py-1.5 text-xs"
    : "w-full rounded border border-[#D8D2C5] bg-[#FAF6EE] px-3 py-2 text-xs";

  const update = (field: keyof AddressParts, val: string) => {
    onChange({ ...value, [field]: val });
  };

  return (
    <div className="space-y-2.5">
      <div>
        <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
          ADDRESS LINE 1
        </label>
        <input
          type="text"
          required={required || requiredAll}
          value={value.line1}
          onChange={(e) => update("line1", e.target.value)}
          placeholder="House / Flat No., Building, Street"
          className={inputCls}
        />
      </div>

      <div>
        <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
          ADDRESS LINE 2
        </label>
        <input
          type="text"
          required={requiredAll}
          value={value.line2}
          onChange={(e) => update("line2", e.target.value)}
          placeholder="Area, Locality, Sector"
          className={inputCls}
        />
      </div>

      <div>
        <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
          LANDMARK
        </label>
        <input
          type="text"
          required={requiredAll}
          value={value.landmark}
          onChange={(e) => update("landmark", e.target.value)}
          placeholder="Near Tea Garden Gate / School"
          className={inputCls}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <div>
          <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
            CITY
          </label>
          <input
            type="text"
            required={required || requiredAll}
            value={value.city}
            onChange={(e) => update("city", e.target.value)}
            placeholder="Dibrugarh"
            className={inputCls}
          />
        </div>
        <div>
          <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
            STATE
          </label>
          <input
            type="text"
            required={required || requiredAll}
            value={value.state}
            onChange={(e) => update("state", e.target.value)}
            placeholder="Assam"
            className={inputCls}
          />
        </div>
        <div>
          <label className="font-mono-label mb-1 block text-[10px] text-[#5C6B67]">
            PIN CODE
          </label>
          <input
            type="text"
            required={required || requiredAll}
            value={value.pinCode}
            onChange={(e) => update("pinCode", e.target.value)}
            placeholder="786001"
            className={inputCls}
          />
        </div>
      </div>
    </div>
  );
}
