import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Potwierdzenie zapisu na listę LexArena",
  robots: { index: false, follow: false },
};

export default function UkladPotwierdzenia({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
