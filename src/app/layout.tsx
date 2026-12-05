import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "MeuGestor — Gestão de Locação de Equipamentos para Festas",
  description:
    "Sistema SaaS multi-empresa para gestão de rotas de entrega, ordens de serviço, CRM e financeiro para locadoras de brinquedos, mesas e cadeiras.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body className={inter.className}>{children}</body>
    </html>
  );
}
