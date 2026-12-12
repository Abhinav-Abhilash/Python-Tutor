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
  title: "PyForge Studio — Local-First Python Learning Studio",
  description:
    "Synchronized video curriculum, live Pyodide Python IDE, timestamp checkpoints, and step-by-step memory visualizer.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full h-full flex flex-col bg-[#050505] text-[#ededed] font-sans selection:bg-[#FF1E56]/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
