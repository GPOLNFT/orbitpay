import {
  fetchProtocolStats,
  fetchRecentLinks,
  fetchRecentReceipts,
} from "@/lib/stellar/contract";
import { ExploreClient } from "@/components/ExploreClient";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const [stats, links, receipts] = await Promise.all([
    fetchProtocolStats().catch(() => null),
    fetchRecentLinks(25).catch(() => []),
    fetchRecentReceipts(25).catch(() => []),
  ]);

  return (
    <ExploreClient
      initialStats={stats}
      initialLinks={links}
      initialReceipts={receipts}
    />
  );
}
