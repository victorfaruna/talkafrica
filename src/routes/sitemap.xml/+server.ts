import { db } from "$lib/server/db";
import { postTable, postCategoriesTable } from "$lib/server/schema";
import { eq, and, desc } from "drizzle-orm";
import type { RequestHandler } from "./$types";
import { postPath } from "$lib/post-url";
import { cachedPublicData } from "$lib/server/public-data-cache";

const siteUrl = "https://talkafricang.com";

const staticPages = [
    { url: "/", changefreq: "daily", priority: "1.0" },
    { url: "/about", changefreq: "monthly", priority: "0.8" },
    { url: "/movies", changefreq: "weekly", priority: "0.8" },
    { url: "/videos", changefreq: "weekly", priority: "0.7" },
    { url: "/donate", changefreq: "monthly", priority: "0.5" },
    { url: "/equip-the-story-tellers", changefreq: "weekly", priority: "0.8" },
    { url: "/privacy", changefreq: "monthly", priority: "0.3" },
    { url: "/terms", changefreq: "monthly", priority: "0.3" },
    { url: "/contact", changefreq: "monthly", priority: "0.4" },
];

const categories = [
    "politics", "economy", "health", "technology",
    "culture", "sports", "entertainment", "african-giant",
    "africans-on-the-table"
];

export const GET: RequestHandler = async ({ request }) => {
    let posts: { post_id: string; title: string; updated_at: Date | null; created_at: Date | null }[] = [];

    try {
        posts = await cachedPublicData('sitemap-posts', () => db
            .select({
                post_id: postTable.post_id,
                title: postTable.title,
                updated_at: postTable.updated_at,
                created_at: postTable.created_at,
            })
            .from(postTable)
            .where(and(eq(postTable.status, "published"), eq(postTable.deleted, false)))
            .orderBy(desc(postTable.created_at))
            .limit(1000), request);
    } catch (e) {
        console.error("Sitemap: failed to fetch posts", e);
    }

    const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${staticPages
    .map(
        (p) => `  <url>
    <loc>${siteUrl}${p.url}</loc>
    <changefreq>${p.changefreq}</changefreq>
    <priority>${p.priority}</priority>
  </url>`
    )
    .join("\n")}
${categories
    .map(
        (cat) => `  <url>
    <loc>${siteUrl}/${cat}</loc>
    <changefreq>daily</changefreq>
    <priority>0.7</priority>
  </url>`
    )
    .join("\n")}
${posts
    .map((post) => {
        const lastmod = (post.updated_at || post.created_at)
            ? new Date(post.updated_at ?? post.created_at!).toISOString().split("T")[0]
            : new Date().toISOString().split("T")[0];
        return `  <url>
    <loc>${siteUrl}${postPath(post)}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.6</priority>
  </url>`;
    })
    .join("\n")}
</urlset>`;

    return new Response(sitemap, {
        headers: {
            "Content-Type": "application/xml",
            "Cache-Control": "max-age=3600, s-maxage=3600",
        },
    });
};
