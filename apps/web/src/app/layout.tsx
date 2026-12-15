import type { Metadata } from "next";
import { JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";
import { WalletProvider } from "@/components/WalletProvider";
import { Navbar } from "@/components/Navbar";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-jakarta",
  weight: ["400", "500", "600", "700", "800"],
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "OrbitPay — Get Paid Without Memos. Split Revenue Automatically.",
  description:
    "Send one Stellar payment link per invoice — no memo required — and automatically split every payment across your team, partners, or tax vault the instant it arrives.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0B1220]">
        <WalletProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <footer className="border-t border-slate-200/80 bg-white mt-20">
            <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
                <span className="font-semibold text-slate-800">OrbitPay</span>
                <span>·</span>
                <span>Memo-less payment links & automatic splits on Stellar</span>
              </div>
              <div className="flex items-center gap-5">
                <a
                  href="/how-it-works"
                  className="hover:text-indigo-600 transition-colors"
                >
                  Methodology & Architecture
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
                  Verify on Stellar ↗
                </a>
              </div>
            </div>
          </footer>
        </WalletProvider>
      </body>
    </html>
  );
}
