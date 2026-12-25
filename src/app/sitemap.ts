import type { MetadataRoute } from "next";

const base = "https://www.ozmopolitan.com.au";
const paths = ["", "/quote", "/book", "/faq", "/iot", "/terms", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((p) => ({
    url: `${base}${p}`,
    changeFrequency: p === "" ? "weekly" : "monthly",
    priority: p === "" ? 1 : 0.6,
  }));
}
