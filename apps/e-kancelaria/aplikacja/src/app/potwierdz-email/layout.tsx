import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Potwierdzenie emaila",
  description: "Potwierdzenie linku z wiadomości email.",
  robots: { index: false, follow: false },
};

export default function PotwierdzEmailLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
