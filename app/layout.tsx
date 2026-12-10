import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Self-hosted Geist fonts: avoids fetching from Google Fonts at build time,
// so the app builds and renders correctly offline / behind a proxy.
const geistSans = localFont({
  src: [
    { path: "./fonts/Geist-latin.woff2" },
    { path: "./fonts/Geist-latin-ext.woff2" },
  ],
  variable: "--font-geist-sans",
  weight: "100 900",
  display: "swap",
});

const geistMono = localFont({
  src: [
    { path: "./fonts/GeistMono-latin.woff2" },
    { path: "./fonts/GeistMono-latin-ext.woff2" },
  ],
  variable: "--font-geist-mono",
  weight: "100 900",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Calculadora de gradiente geométrico",
  description:
    "Calculadora de series geométricas del Grupo 5 de Sistemas Económicos.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <script
          dangerouslySetInnerHTML={{
            __html:
              "try{var t=localStorage.getItem('calc-theme');if(t==='sand'||t==='warm'){document.documentElement.setAttribute('data-theme',t);}}catch(e){}",
          }}
        />
        {children}
      </body>
    </html>
  );
}