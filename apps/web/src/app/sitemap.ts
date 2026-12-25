import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = "https://orbitpay-stellar.vercel.app";
  return [
    { url: base, changeFrequency: "daily", priority: 1 },
    { url: `${base}/create`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/explore`, changeFrequency: "hourly", priority: 0.9 },
    { url: `${base}/how-it-works`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/inspector`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/pay/100001`, changeFrequency: "daily", priority: 0.8 },
  ];
}
