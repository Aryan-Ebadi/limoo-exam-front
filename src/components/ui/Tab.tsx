"use client";

interface TabProps {
  active: boolean;
  label: string;
  onClick: () => void;
}

export default function Tab({ active, label, onClick }: TabProps) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-2 border-b-2 cursor-pointer  ${
        active
          ? "border-primary font-bold text-black"
          : "border-transparent text-gray-300"
      }`}
    >
      {label}
    </button>
  );
}
