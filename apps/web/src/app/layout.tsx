import type { Metadata } from "next";
import {
  Instrument_Serif,
  JetBrains_Mono,
  Plus_Jakarta_Sans,
} from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";
import { Navbar } from "@/components/Navbar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400"],
  style: ["normal", "italic"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "OrbitPay — One Link. Zero Memos. Instant Splits.",
  description:
    "Send one Stellar payment link per invoice — no memo required — and automatically split every incoming payment across your team in seconds.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${instrumentSerif.variable} ${jetbrains.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#0B0F19]">
        <WalletProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-stone-200/80 bg-white mt-24">
            <div className="max-w-6xl mx-auto px-5 sm:px-8 py-10 flex flex-col sm:flex-row items-center justify-between gap-5 text-xs text-stone-500">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-bold text-sm tracking-tight text-stone-900">
                  OrbitPay
                </span>
                <span className="text-stone-300">|</span>
                <span>Memo-less payment links & instant splits on Stellar</span>
              </div>
              <div className="flex items-center gap-6 font-medium">
                <a
                  href="/how-it-works"
                  className="hover:text-stone-950 transition-colors"
                >
                  Methodology
                </a>
                <a
                  href="/inspector"
                  className="hover:text-stone-950 transition-colors"
                >
                  Address Inspector
                </a>
                <a
                  href="https://stellar.expert/explorer/testnet/contract/CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT"
                  target="_blank"
                  rel="noreferrer"
                  className="hover:text-stone-950 transition-colors"
                >
                  Stellar Expert ↗
                </a>
              </div>
            </div>
          </footer>
        </WalletProvider>
      </body>
    </html>
  );
}
