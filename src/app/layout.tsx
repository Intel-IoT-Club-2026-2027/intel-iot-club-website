import "./globals.css";
import { CrashTelemetryDrawer } from "@/src/components/CrashTelemetryDrawer";
import type { Metadata, Viewport } from "next";
import { Syne, Inter, JetBrains_Mono } from "next/font/google";
import { ScrollToTop } from "@/src/components/ScrollToTop";
import { StructuredData } from "@/src/components/StructuredData";
import { KeyboardShortcutsModal } from "@/src/components/KeyboardShortcutsModal";
import { SwRegister } from "@/src/components/SwRegister";
import { OfflineIndicator } from "@/src/components/OfflineIndicator";
import { CommandPalette } from "@/src/components/CommandPalette";
import { cn } from "@/lib/utils";

/* --- Fonts ---------------------------------------------------------------- */
const syne = Syne({
  weight: ["400", "500", "600", "700", "800"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading",
  fallback: ["system-ui", "sans-serif"],
});

const inter = Inter({
  weight: ["400", "500", "600"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body",
  fallback: ["system-ui", "-apple-system", "sans-serif"],
});

const jetbrainsMono = JetBrains_Mono({
  weight: ["400", "500"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-mono",
  fallback: ["ui-monospace", "SFMono-Regular", "monospace"],
});

/* --- Viewport & Theme ----------------------------------------------------- */
export const viewport: Viewport = {
  themeColor: "#F8FAFC",
};

/* --- Metadata ------------------------------------------------------------- */
export const metadata: Metadata = {
  title: {
    template: "%s | Intel IoT Club",
    default: "Intel IoT Club — Amrita Coimbatore",
  },
  description:
    "An engineering club at Amrita Vishwa Vidyapeetham, Coimbatore, working at the edge of AI and physical systems.",
  metadataBase: new URL("https://intel-iot-club.vercel.app"),
  openGraph: {
    siteName: "Intel IoT Club",
    locale: "en_IN",
  },
};

/* --- Root layout ---------------------------------------------------------- */
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={cn(syne.variable, inter.variable, jetbrainsMono.variable)}
    >
      <head>
        <StructuredData />
      </head>
      <body className="bg-[var(--bg-page)] text-[var(--text-primary)] font-[var(--font-body)] antialiased">
        {children}
        <ScrollToTop />
        <CommandPalette />
        <KeyboardShortcutsModal />
        <OfflineIndicator />
        <SwRegister />
        <CrashTelemetryDrawer />
      </body>
    </html>
  );
}
