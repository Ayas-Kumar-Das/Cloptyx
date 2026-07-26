import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "@fontsource-variable/manrope";
import { ScrollActivityController } from "@/components/ui/ScrollActivityController";
import { Providers } from "./providers";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cloptyx",
  description:
    "Security posture, Intune configuration, reporting, and Microsoft 365 automation dashboard.",
  icons: {
    icon: [{ url: "/cloptyx-icon.png", type: "image/png", sizes: "512x512" }],
    shortcut: "/cloptyx-icon.png",
    apple: [{ url: "/cloptyx-icon.png", type: "image/png", sizes: "512x512" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){try{var t=localStorage.getItem('cloptyx-theme-preference-v2');var d=t==='dark'||(t!=='light'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light'}catch(e){}})()` }} />
      </head>
      <body className={`${GeistSans.className} app-scrollbar`}>
        <Providers><ScrollActivityController />{children}</Providers>
      </body>
    </html>
  );
}
