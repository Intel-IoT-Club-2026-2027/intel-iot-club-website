import "./globals.css";
import { CrashTelemetryDrawer } from "@/src/components/CrashTelemetryDrawer";
import type { Metadata, Viewport } from "next";
import { DM_Serif_Display, DM_Sans } from "next/font/google";
import { ScrollProgressBar } from "@/src/components/ScrollProgressBar";
import { ScrollToTop } from "@/src/components/ScrollToTop";
import { StructuredData } from "@/src/components/StructuredData";
import { KeyboardShortcutsModal } from "@/src/components/KeyboardShortcutsModal";
import { SwRegister } from "@/src/components/SwRegister";
import { OfflineIndicator } from "@/src/components/OfflineIndicator";

/* --- Fonts ---------------------------------------------------------------- */
const dmSerifDisplay = DM_Serif_Display({
  weight: ["400"],
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-serif-display",
  fallback: ["Georgia", "Times New Roman", "serif"],
});

const dmSans = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-dm-sans",
  fallback: ["system-ui", "-apple-system", "sans-serif"],
  axes: ["opsz"],
});

/* --- Viewport & Theme ----------------------------------------------------- */
export const viewport: Viewport = {
  themeColor: "#0E1117",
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
      className={`${dmSerifDisplay.variable} ${dmSans.variable}`}
    >
      <head>
        <StructuredData />
      </head>
      <body>
        <ScrollProgressBar />
        {children}
        <ScrollToTop />
        <KeyboardShortcutsModal />
        <OfflineIndicator />
        <SwRegister />
        <CrashTelemetryDrawer />
      </body>
    </html>
  );
}