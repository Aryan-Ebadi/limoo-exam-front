import type { ReactNode } from "react";

export default function MainContainer({ children }: { children: ReactNode }) {
  return <main className="flex-1 p-4">{children}</main>;
}
