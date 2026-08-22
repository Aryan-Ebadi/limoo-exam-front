"use client";

interface RadioProps {
  label: string;
  checked: boolean;
  onChange: () => void;
}

export default function Radio({ label, checked, onChange }: RadioProps) {
  return (
    <label className="flex gap-2 items-center cursor-pointer">
      <input type="radio" checked={checked} onChange={onChange} />
      {label}
    </label>
  );
}
