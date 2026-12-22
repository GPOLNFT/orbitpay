import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";
import { ThemeProvider } from "@/components/ThemeProvider";
import { Navbar } from "@/components/Navbar";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://orbitpay-stellar.vercel.app"),
  title: "OrbitPay | One Link, Zero Memos, Instant Splits",
  description:
    "Send one Stellar payment link for any invoice with zero memos required, and split every incoming payment across your team automatically.",
  icons: {
    icon: "/icon.svg",
  },
  openGraph: {
    title: "OrbitPay | One Link, Zero Memos, Instant Splits",
    description:
      "Send one Stellar payment link for any invoice with zero memos required, and split every incoming payment across your team automatically.",
    url: "https://orbitpay-stellar.vercel.app",
    siteName: "OrbitPay",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "OrbitPay | One Link, Zero Memos, Instant Splits",
    description:
      "Send one Stellar payment link for any invoice with zero memos required, and split every incoming payment across your team automatically.",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("orbitpay_theme_v1");if(t==="dark"){document.documentElement.classList.add("dark");}}catch(e){}})();`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrains.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-screen flex flex-col bg-[#F1EFE9] text-[#0F172A] transition-colors">
        <ThemeProvider>
          <WalletProvider>
            <Navbar />
            <main className="flex-1">{children}</main>
            <footer className="border-t border-stone-300/70 bg-[#FAF9F5] mt-24 transition-colors">
            <div className="max-w-6xl mx-auto px-6 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-5 text-sm text-slate-700">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="font-bold text-base tracking-tight text-slate-950">
                  OrbitPay
                </span>
                <span className="text-slate-600">
                  Payment links and automatic splits on Stellar
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-6 font-semibold text-slate-700">
                <a
                  href="/how-it-works"
                  className="hover:text-indigo-600 transition-colors"
                >
                  Methodology
                </a>
                <a
                  href="/inspector"
                  className="hover:text-indigo-600 transition-colors"
                >
                  Address Inspector
                </a>
                <a
                  href="https://github.com/GPOLNFT/orbitpay"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-indigo-600 transition-colors"
                >
                  GitHub ↗
                </a>
                <a
                  href="https://youtu.be/kG8_vfY36r0"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-indigo-600 transition-colors"
                >
                  Demo Video ↗
                </a>
                <a
                  href="https://x.com/gvnplt/status/2134413694964486518"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-indigo-600 transition-colors"
                >
                  X Post ↗
                </a>
                <a
                  href="https://stellar.expert/explorer/testnet/contract/CC6QNCFMTSBRP7MANJ6YBEHHHWWYKBMBCI5BYRPDC27E3NAF2LOAK5PN"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-indigo-600 transition-colors"
                >
                  Stellar Expert ↗
                </a>
              </div>
            </div>
          </footer>
        </WalletProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
