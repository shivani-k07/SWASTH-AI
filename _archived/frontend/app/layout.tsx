import "./globals.css";

export const metadata = {
  title: "SwasthAI — Doctor Dashboard",
  description: "Voice-first multi-agent health triage for rural India",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
