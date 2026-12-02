import { getCollection, type CollectionEntry } from "astro:content";

export type BlogPost = CollectionEntry<"blog">;

/** Slugify a category name for use in /blog/category/<slug>/ URLs. */
export function categorySlug(category: string): string {
  return category
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** All published (non-draft) blog posts, newest first. */
export async function getPublishedPosts(): Promise<BlogPost[]> {
  const posts = await getCollection("blog", ({ data }) => !data.draft);
  return posts.sort(
    (a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf(),
  );
}

/** Unique category names across the given posts, alphabetically sorted. */
export function getCategories(posts: BlogPost[]): string[] {
  return [...new Set(posts.map((post) => post.data.category))].sort();
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "UTC",
});

/** Format a post date as e.g. "2 December 2026" (UTC, matching frontmatter). */
export function formatPostDate(date: Date): string {
  return dateFormatter.format(date);
}
