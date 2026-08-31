"use client";

import { useEffect, useState, type ComponentType } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { panelRoutes } from "@/lib/routes";
import {
  AcademicYearIcon,
  BaseInfoIcon,
  ChapterIcon,
  ChevronDownIcon,
  CloseMenuIcon,
  DashboardIcon,
  ExamsIcon,
  MenuIcon,
  SidebarCollapseIcon,
  SidebarExpandIcon,
  StrategicPlanIcon,
  TopicIcon,
} from "@/components/icons/nav/NavIcons";

type NavIcon = ComponentType<{
  width?: string | number;
  height?: string | number;
  className?: string;
}>;

type MenuItem = {
  href: string;
  label: string;
  Icon: NavIcon;
  exact: boolean;
};

type BaseInfoItem = {
  href: string;
  label: string;
  Icon: NavIcon;
};

function BrandMark({ size = "md" }: { size?: "sm" | "md" }) {
  const box = size === "sm" ? "h-10 w-10" : "h-12 w-12";
  const img = size === "sm" ? 36 : 42;

  return (
    <div className="relative shrink-0">
      <div
        className="pointer-events-none absolute -inset-1 rounded-[1.15rem] bg-primary/25 blur-md opacity-70"
        aria-hidden
      />
      <div
        className={[
          "relative rounded-2xl p-[2px]",
          "bg-gradient-to-br from-white via-emerald-50 to-slate-200",
          "shadow-[0_10px_22px_-8px_rgba(15,23,42,0.35),0_4px_10px_-4px_rgba(0,196,87,0.35),inset_0_1px_0_rgba(255,255,255,0.95)]",
        ].join(" ")}
      >
        <div
          className={[
            "flex items-center justify-center overflow-hidden rounded-[0.9rem]",
            "bg-gradient-to-b from-white to-slate-50",
            "ring-1 ring-slate-900/5",
            "shadow-[inset_0_1px_0_rgba(255,255,255,1),inset_0_-1px_0_rgba(15,23,42,0.04)]",
            box,
          ].join(" ")}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-limoo.png"
            alt="آکادمی لیمو"
            width={img}
            height={img}
            className="object-contain"
            style={{ width: img, height: img, objectFit: "contain" }}
            draggable={false}
          />
        </div>
      </div>
    </div>
  );
}

export default function ExamDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  /** دسکتاپ: جمع/باز بودن سایدبار */
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(true);
  /** موبایل: باز بودن منوی کشویی */
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [isBaseInfoOpen, setIsBaseInfoOpen] = useState(
    pathname.startsWith(panelRoutes.chapter) ||
      pathname.startsWith(panelRoutes.topic) ||
      pathname.startsWith(panelRoutes.academicYears),
  );

  const menuItems: MenuItem[] = [
    { href: panelRoutes.root, label: "داشبورد", Icon: DashboardIcon, exact: true },
    { href: panelRoutes.exams, label: "آزمون‌ها", Icon: ExamsIcon, exact: false },
    {
      href: panelRoutes.strategicPlan,
      label: "برنامه راهبردی",
      Icon: StrategicPlanIcon,
      exact: false,
    },
  ];

  const baseInfoItems: BaseInfoItem[] = [
    {
      href: panelRoutes.academicYears,
      label: "سال‌های تحصیلی",
      Icon: AcademicYearIcon,
    },
    { href: panelRoutes.chapter, label: "فصل‌ها", Icon: ChapterIcon },
    { href: panelRoutes.topic, label: "مبحث / گفتار", Icon: TopicIcon },
  ];

  const isBaseInfoActive = baseInfoItems.some(
    (item) => pathname === item.href || pathname.startsWith(`${item.href}/`),
  );

  const isMenuActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  // قفل اسکرول بدنه وقتی منوی موبایل باز است
  useEffect(() => {
    if (!isMobileNavOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobileNavOpen]);

  const renderNav = (options?: { forceLabels?: boolean; showCollapse?: boolean }) => {
    const labels = options?.forceLabels || isSidebarExpanded;
    const showCollapse = options?.showCollapse ?? false;

    const itemClass = (active: boolean) =>
      [
        "group relative flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all duration-200",
        active
          ? "bg-primary/10 text-primary font-semibold shadow-sm shadow-primary/5"
          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900",
        !labels ? "justify-center px-2" : "",
      ].join(" ");

    return (
      <>
        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {labels && (
            <p className="mb-2 px-2 text-[10px] font-bold tracking-wide text-slate-400">
              منوی اصلی
            </p>
          )}
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = isMenuActive(item.href, item.exact);
              const Icon = item.Icon;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    title={!labels ? item.label : undefined}
                    onClick={() => setIsMobileNavOpen(false)}
                    className={itemClass(isActive)}
                  >
                    {isActive && (
                      <span className="absolute inset-y-2 right-0 w-1 rounded-l-full bg-primary" />
                    )}
                    <span
                      className={[
                        "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                        isActive
                          ? "bg-primary text-white shadow-sm shadow-primary/30"
                          : "bg-slate-100 text-slate-500 group-hover:bg-slate-200/80 group-hover:text-slate-700",
                      ].join(" ")}
                    >
                      <Icon width={18} height={18} />
                    </span>
                    {labels && <span className="truncate">{item.label}</span>}
                  </Link>
                </li>
              );
            })}

            <li className="pt-2">
              {labels && (
                <p className="mb-2 px-2 text-[10px] font-bold tracking-wide text-slate-400">
                  محتوا و پایه
                </p>
              )}
              <button
                type="button"
                onClick={() => {
                  if (!labels) {
                    setIsSidebarExpanded(true);
                    setIsBaseInfoOpen(true);
                    return;
                  }
                  setIsBaseInfoOpen((prev) => !prev);
                }}
                title={!labels ? "اطلاعات پایه" : undefined}
                className={[itemClass(isBaseInfoActive), "w-full cursor-pointer"].join(" ")}
              >
                {isBaseInfoActive && (
                  <span className="absolute inset-y-2 right-0 w-1 rounded-l-full bg-primary" />
                )}
                <span
                  className={[
                    "flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors",
                    isBaseInfoActive
                      ? "bg-primary text-white shadow-sm shadow-primary/30"
                      : "bg-slate-100 text-slate-500 group-hover:bg-slate-200/80 group-hover:text-slate-700",
                  ].join(" ")}
                >
                  <BaseInfoIcon width={18} height={18} />
                </span>
                {labels && (
                  <>
                    <span className="flex-1 truncate text-right">اطلاعات پایه</span>
                    <ChevronDownIcon
                      width={16}
                      height={16}
                      className={[
                        "shrink-0 text-slate-400 transition-transform duration-200",
                        isBaseInfoOpen ? "rotate-180" : "",
                      ].join(" ")}
                    />
                  </>
                )}
              </button>

              {labels && isBaseInfoOpen && (
                <ul className="relative mt-1 mr-4 space-y-0.5 border-r border-slate-100 pr-2">
                  {baseInfoItems.map((item) => {
                    const isActive =
                      pathname === item.href || pathname.startsWith(`${item.href}/`);
                    const Icon = item.Icon;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setIsMobileNavOpen(false)}
                          className={[
                            "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] transition-colors",
                            isActive
                              ? "bg-primary/10 text-primary font-semibold"
                              : "text-slate-500 hover:bg-slate-50 hover:text-slate-800",
                          ].join(" ")}
                        >
                          <Icon width={16} height={16} className="shrink-0 opacity-80" />
                          <span className="truncate">{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          </ul>
        </nav>

        {showCollapse && (
          <div className="border-t border-slate-100 p-3">
            <button
              type="button"
              onClick={() => setIsSidebarExpanded((prev) => !prev)}
              className={[
                "flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-500",
                "transition-colors hover:bg-slate-50 hover:text-slate-800",
                !isSidebarExpanded ? "justify-center px-2" : "",
              ].join(" ")}
              aria-label={isSidebarExpanded ? "بستن سایدبار" : "باز کردن سایدبار"}
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600">
                {isSidebarExpanded ? (
                  <SidebarCollapseIcon width={16} height={16} />
                ) : (
                  <SidebarExpandIcon width={16} height={16} />
                )}
              </span>
              {isSidebarExpanded && <span>جمع کردن منو</span>}
            </button>
          </div>
        )}
      </>
    );
  };

  const brandBlock = (expanded: boolean) => (
    <div
      className={[
        "relative overflow-hidden border-b border-slate-100",
        expanded ? "px-4 py-5" : "px-2 py-4",
      ].join(" ")}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-90"
        style={{
          background:
            "radial-gradient(120% 80% at 100% 0%, rgba(0,196,87,0.12), transparent 55%), radial-gradient(80% 60% at 0% 100%, rgba(96,165,250,0.08), transparent 50%)",
        }}
      />
      <div
        className={[
          "relative flex items-center",
          expanded ? "gap-3" : "justify-center",
        ].join(" ")}
      >
        <BrandMark size={expanded ? "md" : "sm"} />
        {expanded && (
          <div className="min-w-0">
            <p className="text-[13px] font-extrabold leading-snug tracking-tight text-slate-900">
              پنل آزمون آکادمی لیمو
            </p>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400">
              مدیریت آزمون و برنامه راهبردی
            </p>
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      {/* Top bar — موبایل / تبلت */}
      <header className="sticky top-0 z-40 flex items-center justify-between gap-3 border-b border-slate-200/80 bg-white/95 px-3 py-2.5 backdrop-blur-md lg:hidden">
        <div className="flex min-w-0 items-center gap-2.5">
          <BrandMark size="sm" />
          <div className="min-w-0">
            <p className="truncate text-sm font-extrabold text-slate-900">
              پنل آزمون آکادمی لیمو
            </p>
            <p className="truncate text-[11px] text-slate-400">منوی مدیریت</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setIsMobileNavOpen(true)}
          className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-700 transition-colors hover:bg-slate-200"
          aria-label="باز کردن منو"
        >
          <MenuIcon width={20} height={20} />
        </button>
      </header>

      {/* Backdrop موبایل */}
      <div
        className={[
          "fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-[2px] transition-opacity duration-300 lg:hidden",
          isMobileNavOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0",
        ].join(" ")}
        onClick={() => setIsMobileNavOpen(false)}
        aria-hidden={!isMobileNavOpen}
      />

      {/* Drawer موبایل */}
      <aside
        className={[
          "fixed inset-y-0 right-0 z-50 flex w-[min(18.5rem,88vw)] flex-col bg-white shadow-2xl transition-transform duration-300 ease-out lg:hidden",
          isMobileNavOpen ? "translate-x-0" : "translate-x-full",
        ].join(" ")}
        aria-hidden={!isMobileNavOpen}
      >
        <div className="relative overflow-hidden border-b border-slate-100 px-4 py-4">
          <div
            className="pointer-events-none absolute inset-0 opacity-90"
            style={{
              background:
                "radial-gradient(120% 80% at 100% 0%, rgba(0,196,87,0.12), transparent 55%), radial-gradient(80% 60% at 0% 100%, rgba(96,165,250,0.08), transparent 50%)",
            }}
          />
          <div className="relative flex items-start gap-3">
            <BrandMark size="md" />
            <div className="min-w-0 flex-1 pt-0.5">
              <p className="text-[13px] font-extrabold leading-snug tracking-tight text-slate-900">
                پنل آزمون آکادمی لیمو
              </p>
              <p className="mt-0.5 text-[11px] font-medium text-slate-400">
                مدیریت آزمون و برنامه راهبردی
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsMobileNavOpen(false)}
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200"
              aria-label="بستن منو"
            >
              <CloseMenuIcon width={18} height={18} />
            </button>
          </div>
        </div>
        {renderNav({ forceLabels: true })}
      </aside>

      {/* سایدبار دسکتاپ */}
      <aside
        className={[
          "sticky top-0 hidden h-screen shrink-0 flex-col border-l border-slate-200/80 bg-white/95 backdrop-blur-md transition-all duration-300 lg:flex",
          "shadow-[0_0_40px_-20px_rgba(15,23,42,0.18)]",
          isSidebarExpanded ? "w-[17.5rem]" : "w-[4.75rem]",
        ].join(" ")}
      >
        {brandBlock(isSidebarExpanded)}
        {renderNav({ showCollapse: true })}
      </aside>

      <main className="min-w-0 flex-1 overflow-auto">
        <div className="p-4 sm:p-5 lg:p-6">{children}</div>
      </main>
    </div>
  );
}
