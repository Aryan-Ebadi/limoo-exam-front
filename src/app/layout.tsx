import ReduxProviderWrapper from "@/components/ReduxProviderWrpper";
import { Toaster } from "react-hot-toast";
import "@/app/globals.css";
import { Vazirmatn } from "next/font/google";

const vazirmatn = Vazirmatn({
  subsets: ["latin", "arabic"],
  weight: ["100", "200", "300", "400", "500", "600", "700", "800", "900"],
  variable: "--font-vazirmatn",
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="fa" dir="rtl" className={vazirmatn.variable}>
      <body>
        <ReduxProviderWrapper>
          {children}
          <Toaster
            position="top-right"
            reverseOrder={false}
            gutter={8}
            containerClassName=""
            containerStyle={{}}
            toastOptions={{
              duration: 3000,
              style: {
                background: "#363636",
                color: "#fff",
                fontFamily: "var(--font-vazirmatn), Tahoma, Arial, sans-serif",
              },
              success: {
                duration: 3000,
                style: {
                  background: "#10b981",
                  color: "#fff",
                },
                iconTheme: {
                  primary: "#fff",
                  secondary: "#10b981",
                },
              },
              error: {
                duration: 3000,
                style: {
                  background: "#f87171",
                  color: "#fff",
                },
                iconTheme: {
                  primary: "#fff",
                  secondary: "#f87171",
                },
              },
            }}
          />
        </ReduxProviderWrapper>
      </body>
    </html>
  );
}
