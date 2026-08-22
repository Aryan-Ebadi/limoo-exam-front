import React from "react";

/** آیکن دستگیره درگ‌اند‌دراپ — فقط روی این آیکن listeners قرار گیرد */
function GripIcon({
  width,
  height,
  fill,
}: {
  width?: string | number;
  height?: string | number;
  fill?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={width || "20"}
      height={height || "20"}
      aria-hidden="true"
    >
      <circle cx="9" cy="6" r="1.5" fill={fill || "currentColor"} />
      <circle cx="15" cy="6" r="1.5" fill={fill || "currentColor"} />
      <circle cx="9" cy="12" r="1.5" fill={fill || "currentColor"} />
      <circle cx="15" cy="12" r="1.5" fill={fill || "currentColor"} />
      <circle cx="9" cy="18" r="1.5" fill={fill || "currentColor"} />
      <circle cx="15" cy="18" r="1.5" fill={fill || "currentColor"} />
    </svg>
  );
}

export default GripIcon;
