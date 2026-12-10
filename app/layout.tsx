import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "M-Pesa Sandbox Checkout | Olívio Rui",
  description:
    "Simulador de pagamentos M-Pesa para Moçambique, desenvolvido com Next.js e @oliviorui/mpesa-node-sdk. Sem dinheiro real.",
  applicationName: "M-Pesa Sandbox Checkout",
  keywords: [
    "M-Pesa",
    "Moçambique",
    "Sandbox",
    "Checkout",
    "Payment Simulator",
    "Node.js SDK",
  ],
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="pt-MZ"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
