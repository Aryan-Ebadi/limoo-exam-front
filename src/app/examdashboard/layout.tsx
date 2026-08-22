"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export default function ExamDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [isBaseInfoOpen, setIsBaseInfoOpen] = useState(
    pathname.startsWith("/examdashboard/chapter") ||
      pathname.startsWith("/examdashboard/topic"),
  );

  const menuItems = [
    { href: "/examdashboard", label: "داشبورد", icon: "📊" },
    { href: "/examdashboard/exams", label: "آزمون‌ها", icon: "📝" },
    {
      href: "/examdashboard/strategic-plan",
      label: "برنامه راهبردی",
      icon: "📋",
    },
  ];

  const baseInfoItems = [
    { href: "/examdashboard/chapter", label: "فصل‌ها", icon: "📖" },
    { href: "/examdashboard/topic", label: "مبحث / گفتار", icon: "💬" },
  ];

  const isBaseInfoActive = baseInfoItems.some((item) => pathname === item.href);

  return (
    <div className="min-h-screen flex bg-gray-50">
      <aside
        className={`${
          isSidebarOpen ? "w-64" : "w-20"
        } bg-white border-l border-gray-200 transition-all duration-300 flex flex-col shadow-lg`}
      >
        <div className="p-4 border-b border-gray-200 flex items-center justify-center">
          <div className="flex flex-col items-center gap-2">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-purple-600 rounded-xl flex items-center justify-center text-white text-xl font-bold">
              M
            </div>
            {isSidebarOpen && (
              <p className="text-xs text-gray-600 text-center">
                پنل آزمون کاربری لیمو
              </p>
            )}
          </div>
        </div>

        <nav className="flex-1 p-4">
          <ul className="space-y-2">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={`flex items-center gap-3 px-4 py-3 rounded-xl transition-colors ${
                      isActive
                        ? "bg-blue-50 text-blue-700 font-semibold"
                        : "text-gray-700 hover:bg-gray-50"
                    }`}
                  >
                    <span className="text-xl">{item.icon}</span>
                    {isSidebarOpen && <span>{item.label}</span>}
                  </Link>
                </li>
              );
            })}

            <li>
              <button
                type="button"
                onClick={() => setIsBaseInfoOpen((prev) => !prev)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-colors cursor-pointer ${
                  isBaseInfoActive
                    ? "bg-blue-50 text-blue-700 font-semibold"
                    : "text-gray-700 hover:bg-gray-50"
                }`}
              >
                <span className="text-xl">📚</span>
                {isSidebarOpen && (
                  <>
                    <span className="flex-1 text-right">اطلاعات پایه</span>
                    <span className="text-sm">{isBaseInfoOpen ? "▾" : "▸"}</span>
                  </>
                )}
              </button>

              {isSidebarOpen && isBaseInfoOpen && (
                <ul className="mt-1 mr-4 space-y-1">
                  {baseInfoItems.map((item) => {
                    const isActive = pathname === item.href;
                    return (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          className={`flex items-center gap-3 px-4 py-2 rounded-xl transition-colors text-sm ${
                            isActive
                              ? "bg-blue-50 text-blue-700 font-semibold"
                              : "text-gray-600 hover:bg-gray-50"
                          }`}
                        >
                          <span>{item.icon}</span>
                          <span>{item.label}</span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          </ul>
        </nav>

        <div className="p-4 border-t border-gray-200">
          <button
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            className="w-full px-4 py-2 text-gray-600 hover:bg-gray-50 rounded-xl transition-colors cursor-pointer"
          >
            {isSidebarOpen ? "→" : "←"}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-auto">
        <div className="p-6">{children}</div>
      </main>
    </div>
  );
}
