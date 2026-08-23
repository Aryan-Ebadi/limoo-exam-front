/**
 * یک بار هنگام بالا آمدن سرور Next اجرا می‌شود.
 *
 * همهٔ route handlerها با axios به بک‌اند وصل می‌شوند و هیچ‌کدام agent سفارشی
 * نداشتند. بدون keep-alive، هر درخواست یک TCP handshake تازه بین کانتینر Next
 * و بک‌اند می‌سازد؛ زیر بار چند هزار درخواست بر ثانیه پورت‌های ephemeral تمام
 * می‌شوند و خطای EADDRNOTAVAIL می‌گیریم. تنظیم agent پیش‌فرض اینجا، بدون
 * دست‌زدن به ۵۰ فایل route، همهٔ فراخوانی‌ها را پوشش می‌دهد.
 *
 * منطق Node در instrumentation.node.ts است تا bundler Edge ماژول‌های
 * node:http / node:https را نبیند.
 */
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    await import("./instrumentation.node");
  }
}
