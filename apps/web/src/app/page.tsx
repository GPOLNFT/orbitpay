import { fetchProtocolStats, fetchRecentLinks } from "@/lib/stellar/contract";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [stats, links] = await Promise.all([
    fetchProtocolStats().catch(() => null),
    fetchRecentLinks(6).catch(() => []),
  ]);

  return <HomeClient initialStats={stats} initialLinks={links} />;
}
