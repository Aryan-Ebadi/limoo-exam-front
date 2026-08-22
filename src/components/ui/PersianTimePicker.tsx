"use client";

import { useState, useEffect } from "react";

interface PersianTimePickerProps {
  value: string;
  onChange: (time: string) => void;
  className?: string;
}

export default function PersianTimePicker({
  value,
  onChange,
  className,
}: PersianTimePickerProps) {
  const [hour, setHour] = useState("00");
  const [minute, setMinute] = useState("00");

  useEffect(() => {
    if (value) {
      const [h, m] = value.split(":");
      setHour(h || "00");
      setMinute(m || "00");
    }
  }, [value]);

  const handleHourChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newHour = e.target.value;
    setHour(newHour);
    onChange(`${newHour}:${minute}`);
  };

  const handleMinuteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const newMinute = e.target.value;
    setMinute(newMinute);
    onChange(`${hour}:${newMinute}`);
  };

  const hours = Array.from({ length: 24 }, (_, i) =>
    i.toString().padStart(2, "0")
  );
  const minutes = Array.from({ length: 60 }, (_, i) =>
    i.toString().padStart(2, "0")
  );

  return (
    <div className={`flex flex-col gap-2 ${className || ""}`}>
      <div className="flex items-center gap-2">
        <label className="text-sm text-gray-600 whitespace-nowrap">دقیقه:</label>
        <select
          value={minute}
          onChange={handleMinuteChange}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm text-center cursor-pointer"
        >
          {minutes.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <span className="text-gray-600 font-bold">:</span>
        <label className="text-sm text-gray-600 whitespace-nowrap">ساعت:</label>
        <select
          value={hour}
          onChange={handleHourChange}
          className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm text-center cursor-pointer"
        >
          {hours.map((h) => (
            <option key={h} value={h}>
              {h}
            </option>
          ))}
        </select>
      </div>
      <div className="text-xs text-gray-500 text-center">
        زمان انتخاب شده: {hour}:{minute}
      </div>
    </div>
  );
}
