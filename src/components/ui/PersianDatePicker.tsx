"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const DatePickerComponent = dynamic(
  () => import("@hassanmojab/react-modern-calendar-datepicker"),
  {
    ssr: false,
    loading: () => (
      <input
        type="text"
        placeholder="تاریخ را انتخاب کنید"
        className="w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
        readOnly
      />
    ),
  }
);

interface PersianDatePickerProps {
  value: any;
  onChange: (date: any) => void;
  inputPlaceholder?: string;
  shouldHighlightWeekends?: boolean;
  locale?: string;
  calendarClassName?: string;
  inputClassName?: string;
  disabled?: boolean;
}

export default function PersianDatePicker({
  value,
  onChange,
  inputPlaceholder = "تاریخ را انتخاب کنید",
  shouldHighlightWeekends = true,
  locale = "fa",
  calendarClassName = "custom-calendar",
  inputClassName,
  disabled = false,
}: PersianDatePickerProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    setIsMounted(true);

    import(
      "@hassanmojab/react-modern-calendar-datepicker/lib/DatePicker.css"
    ).catch(() => {});
  }, []);
  if (typeof window === "undefined" || !isMounted) {
    return (
      <input
        type="text"
        placeholder={inputPlaceholder}
        className={
          inputClassName ||
          "w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
        }
        readOnly
        disabled={disabled}
      />
    );
  }

  if (disabled) {
    return (
      <input
        type="text"
        value={
          value && typeof value === "object" && value.year
            ? `${value.year}/${String(value.month).padStart(2, "0")}/${String(value.day).padStart(2, "0")}`
            : typeof value === "string"
              ? value
              : ""
        }
        placeholder={inputPlaceholder}
        className={`${
          inputClassName ||
          "w-full px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent transition-all shadow-sm"
        } cursor-not-allowed bg-gray-50 opacity-70`}
        readOnly
        disabled
      />
    );
  }

  return (
    <DatePickerComponent
      value={value}
      onChange={onChange}
      inputPlaceholder={inputPlaceholder}
      shouldHighlightWeekends={shouldHighlightWeekends}
      locale={locale}
      calendarClassName={calendarClassName}
      inputClassName={inputClassName}
    />
  );
}
