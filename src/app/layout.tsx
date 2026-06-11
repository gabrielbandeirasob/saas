import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Atende SaaS",
  description: "Plataforma SaaS multi-tenant de atendimento e ouvidoria"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
