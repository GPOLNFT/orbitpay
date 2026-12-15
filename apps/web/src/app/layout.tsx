import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";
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
    <html lang="en" className={`${inter.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F5F7FA] text-[#0F172A]">
        <WalletProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200 bg-white mt-24">
            <div className="max-w-6xl mx-auto px-6 sm:px-8 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 text-sm text-slate-600">
              <div className="flex items-center gap-3">
                <span className="inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                <span className="font-bold text-base tracking-tight text-slate-950">
                  OrbitPay
                </span>
                <span className="text-slate-300">|</span>
                <span>Memo-less payment links & instant splits on Stellar</span>
              </div>
              <div className="flex flex-wrap items-center gap-6 font-medium text-slate-700">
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
                  href="https://stellar.expert/explorer/testnet/contract/CD5MQNCPI65XUX6IYV6ZABMWMDMIO6XPRZRWPFIJA7WRUHRRAAMHVCDT"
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
      </body>
    </html>
  );
}
