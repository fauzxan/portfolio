import type { Metadata } from "next";
import { Bricolage_Grotesque, Figtree } from "next/font/google";
import "./globals.css";
import SmoothScroll from "./components/SmoothScroll";

/* Taste Skill pairing "bricolage": warm, friendly display face with a calm text face. */
const display = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  axes: ["opsz", "wdth"],
});

const text = Figtree({
  variable: "--font-text",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Fauzaan · Welcome on board",
  description: "Career, travels, reading and side projects of Mohammed Fauzaan.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${display.variable} ${text.variable}`}>
      <body>
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
