import type { Metadata } from "next";
import { Inter, Space_Grotesk, JetBrains_Mono, Noto_Sans_Devanagari, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const grotesk = Space_Grotesk({ subsets: ["latin"], variable: "--font-grotesk" });
const jbmono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbmono" });
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari", "latin"],
  weight: "400",
  variable: "--font-devanagari",
});
const serif4 = Source_Serif_4({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-serif4",
});

export const metadata: Metadata = {
  title: "SWASTH AI",
  description:
    "Speak in your own language. SWASTH AI turns a patient's words into a verified clinical history for the doctor.",
  keywords: [
    "clinical history",
    "voice AI",
    "Hindi",
    "Marwari",
    "Hinglish",
    "grounding",
    "health tech",
    "India",
  ],
  openGraph: {
    title: "SWASTH AI",
    description:
      "Speak in your own language. Your doctor gets a clear, verified record.",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${grotesk.variable} ${jbmono.variable} ${devanagari.variable} ${serif4.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans">{children}</body>
    </html>
  );
}
