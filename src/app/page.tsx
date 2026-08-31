import { redirect } from "next/navigation";
import { APP_HOME } from "@/lib/routes";

/**
 * ریشهٔ اپ به داشبورد پنل آزمون هدایت می‌شود.
 * شرکت در آزمون واقعی فقط از مسیر /exam/[examUUID] در دسترس است.
 */
export default function HomePage() {
  redirect(APP_HOME);
}
