import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sienna — The Transparent AI Gateway",
  description:
    "Sienna is the transparent AI gateway and local VS Code cache that cuts your agency's OpenAI bill in half without exposing your source code. Flat rate. Zero overages.",
  openGraph: {
    title: "Sienna — The Transparent AI Gateway",
    description:
      "Stop bleeding capital on AI token waste. Sienna cuts your agency's OpenAI bill in half.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
