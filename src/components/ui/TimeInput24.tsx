"use client";

import { useEffect, useState } from "react";

interface TimeInput24Props {
  value: string;
  onChange: (time: string) => void;
  name?: string;
  className?: string;
  hasError?: boolean;
  disabled?: boolean;
}

const HOURS = Array.from({ length: 24 }, (_, i) =>
  String(i).padStart(2, "0"),
);
const MINUTES = Array.from({ length: 60 }, (_, i) =>
  String(i).padStart(2, "0"),
);

function parseValue(value: string): { hour: string; minute: string } {
  const [h = "", m = ""] = (value || "").split(":");
  const hour = HOURS.includes(h) ? h : "";
  const minute = MINUTES.includes(m) ? m : "";
  return { hour, minute };
}

export default function TimeInput24({
  value,
  onChange,
  name,
  className = "",
  hasError,
  disabled = false,
}: TimeInput24Props) {
  const [{ hour, minute }, setParts] = useState(() => parseValue(value));

  useEffect(() => {
    setParts(parseValue(value));
  }, [value]);

  const emit = (nextHour: string, nextMinute: string) => {
    setParts({ hour: nextHour, minute: nextMinute });
    if (nextHour && nextMinute) {
      onChange(`${nextHour}:${nextMinute}`);
    } else {
      onChange("");
    }
  };

  return (
    <div
      dir="ltr"
      style={{ direction: "ltr" }}
      className={`flex w-full flex-row items-center overflow-hidden rounded-xl border bg-white shadow-sm transition-all focus-within:ring-2 ${
        hasError
          ? "border-red-300 focus-within:ring-red-400"
          : "border-gray-200 hover:border-gray-300 focus-within:ring-primary/40 focus-within:border-primary/50"
      } ${disabled ? "pointer-events-none bg-gray-50 opacity-70" : ""} ${className}`}
    >
      <input
        type="hidden"
        name={name}
        value={hour && minute ? `${hour}:${minute}` : ""}
      />
      {/* ساعت سمت چپ */}
      <select
        aria-label="ساعت"
        value={hour}
        disabled={disabled}
        onChange={(e) => emit(e.target.value, minute || "00")}
        className="time-select-24 flex-1 cursor-pointer border-0 bg-transparent px-3 py-2.5 text-center text-sm font-medium text-gray-800 outline-none focus:ring-0 disabled:cursor-not-allowed"
      >
        <option value="" disabled>
          --
        </option>
        {HOURS.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span className="shrink-0 text-base font-bold text-gray-400" aria-hidden>
        :
      </span>
      {/* دقیقه سمت راست */}
      <select
        aria-label="دقیقه"
        value={minute}
        disabled={disabled}
        onChange={(e) => emit(hour || "00", e.target.value)}
        className="time-select-24 flex-1 cursor-pointer border-0 bg-transparent px-3 py-2.5 text-center text-sm font-medium text-gray-800 outline-none focus:ring-0 disabled:cursor-not-allowed"
      >
        <option value="" disabled>
          --
        </option>
        {MINUTES.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
    </div>
  );
}
