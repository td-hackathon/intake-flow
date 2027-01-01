import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "IntakeFlow — Open Agentic Web Healthcare Federation",
  description:
    "Browser-native multi-site healthcare intake federation implementing agent-manifest.json, data-only network graphs, BYOK LLM routing, and explicit cross-site user consent.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        suppressHydrationWarning
        className="bg-slate-950 text-slate-100 antialiased selection:bg-teal-500/30"
      >
        {children}
      </body>
    </html>
  );
}
