import type { APIRoute } from "astro";
import { getPublishedPosts } from "../../utils/blog";

export const prerender = true;

function escapeXml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPublishedPosts();
  const siteUrl = site ?? new URL("https://kriyano.com");

  const items = posts
    .map((post) => {
      const link = new URL(`/blog/${post.id}/`, siteUrl).toString();
      return [
        "    <item>",
        `      <title>${escapeXml(post.data.title)}</title>`,
        `      <link>${link}</link>`,
        `      <guid isPermaLink="true">${link}</guid>`,
        `      <description>${escapeXml(post.data.description)}</description>`,
        `      <pubDate>${post.data.pubDate.toUTCString()}</pubDate>`,
        `      <category>${escapeXml(post.data.category)}</category>`,
        "    </item>",
      ].join("\n");
    })
    .join("\n");

  const xml = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0">',
    "  <channel>",
    "    <title>KRIYANO Blog</title>",
    `    <link>${new URL("/blog/", siteUrl).toString()}</link>`,
    "    <description>Guides and tested notes on developer tools, AI workflows and working with technical data — by AI Trend Wire.</description>",
    "    <language>en</language>",
    items,
    "  </channel>",
    "</rss>",
    "",
  ].join("\n");

  return new Response(xml, {
    headers: { "Content-Type": "application/rss+xml; charset=utf-8" },
  });
};
