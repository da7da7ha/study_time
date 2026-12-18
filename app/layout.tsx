import type { Metadata, Viewport } from "next";
import { Inter, Lora } from "next/font/google";
import { MusicPanel } from "@/components/music/MusicPanel";
import { defaultLocale, messages } from "@/lib/i18n/messages";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const lora = Lora({ variable: "--font-lora", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  title: "study_time",
  description: messages[defaultLocale].meta.description,
};

export const viewport: Viewport = {
  themeColor: "#f1ede3",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang={defaultLocale} className={`${inter.variable} ${lora.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col">
        {children}
        <MusicPanel />
      </body>
    </html>
  );
}
