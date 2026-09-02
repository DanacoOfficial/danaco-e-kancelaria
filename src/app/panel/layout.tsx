import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Twoje konto",
  description: "Panel użytkownika e-kancelaria.app — historia spraw, program lojalnościowy, ustawienia.",
  robots: { index: false, follow: false },
};

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
