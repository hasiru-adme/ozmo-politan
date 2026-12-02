import type { MetadataRoute } from "next";

const base = "https://www.ozmo.com.au";
const paths = ["", "/services", "/how-it-works", "/pricing", "/about", "/faq", "/contact", "/iot", "/terms", "/privacy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return paths.map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
    changeFrequency: p === "" ? "weekly" : "monthly",
    priority: p === "" ? 1 : p === "/pricing" || p === "/services" ? 0.8 : 0.6,
  }));
}
