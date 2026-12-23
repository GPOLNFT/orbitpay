import { fetchProtocolStats } from "@/lib/stellar/contract";
import { HowItWorksClient } from "@/components/HowItWorksClient";

export const dynamic = "force-dynamic";

export default async function HowItWorksPage() {
  const stats = await fetchProtocolStats().catch(() => null);

  return <HowItWorksClient initialStats={stats} />;
}
