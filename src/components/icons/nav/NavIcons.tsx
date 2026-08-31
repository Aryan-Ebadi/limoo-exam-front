import React from "react";

type IconProps = {
  width?: string | number;
  height?: string | number;
  className?: string;
};

function baseProps({ width, height, className }: IconProps) {
  return {
    xmlns: "http://www.w3.org/2000/svg",
    viewBox: "0 0 24 24",
    width: width || 20,
    height: height || 20,
    fill: "none",
    className,
    "aria-hidden": true as const,
  };
}

const stroke = {
  stroke: "currentColor",
  strokeWidth: 1.75,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

export function DashboardIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3" y="3" width="7.5" height="7.5" rx="1.5" {...stroke} />
      <rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" {...stroke} />
      <rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" {...stroke} />
      <rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" {...stroke} />
    </svg>
  );
}

export function ExamsIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path
        d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"
        {...stroke}
      />
      <rect x="9" y="3" width="6" height="4" rx="1" {...stroke} />
      <path d="M9 12h6M9 16h4" {...stroke} />
    </svg>
  );
}

export function StrategicPlanIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path
        d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
        {...stroke}
      />
      <path
        d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
        {...stroke}
      />
      <path d="M8 7h8M8 11h6" {...stroke} />
    </svg>
  );
}

export function BaseInfoIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M12 2L3 7l9 5 9-5-9-5z" {...stroke} />
      <path d="M3 12l9 5 9-5" {...stroke} />
      <path d="M3 17l9 5 9-5" {...stroke} />
    </svg>
  );
}

export function AcademicYearIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <rect x="3" y="5" width="18" height="16" rx="2" {...stroke} />
      <path d="M3 10h18M8 3v4M16 3v4" {...stroke} />
      <path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01" {...stroke} />
    </svg>
  );
}

export function ChapterIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path
        d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"
        {...stroke}
      />
      <path
        d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"
        {...stroke}
      />
      <path d="M8 7h8M8 11h8M8 15h5" {...stroke} />
    </svg>
  );
}

export function TopicIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path
        d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"
        {...stroke}
      />
      <path d="M8 9h8M8 13h5" {...stroke} />
    </svg>
  );
}

export function ChevronDownIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M6 9l6 6 6-6" {...stroke} />
    </svg>
  );
}

export function SidebarCollapseIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M15 18l-6-6 6-6" {...stroke} />
      <path d="M9 4v16" {...stroke} />
    </svg>
  );
}

export function SidebarExpandIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M9 18l6-6-6-6" {...stroke} />
      <path d="M15 4v16" {...stroke} />
    </svg>
  );
}

export function MenuIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" {...stroke} />
    </svg>
  );
}

export function CloseMenuIcon(props: IconProps) {
  return (
    <svg {...baseProps(props)}>
      <path d="M6 6l12 12M18 6L6 18" {...stroke} />
    </svg>
  );
}
