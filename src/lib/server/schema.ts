import { sql } from "drizzle-orm";
import {
    boolean,
    integer,
    pgTable,
    serial,
    text,
    timestamp,
    uuid,
    varchar,
    date,
    real,
    uniqueIndex,
    bigint,
} from "drizzle-orm/pg-core";

// Monetary values are integer kobo. Constraints/RLS/public projections live in
// supabase/migrations/20261204_crowdfunding.sql (apply with db:campaigns).
export const campaignsTable = pgTable('campaigns', {
    id: uuid('id').primaryKey().defaultRandom(),
    slug: text('slug').notNull().unique(), title: text('title').notNull(),
    description: text('description').notNull(),
    goal_amount: bigint('goal_amount', { mode: 'number' }),
    status: text('status').notNull().default('paused'), cover_image: text('cover_image'),
    supporter_threshold: bigint('supporter_threshold', { mode: 'number' }).notNull().default(0),
    champion_threshold: bigint('champion_threshold', { mode: 'number' }).notNull().default(1000000),
    patron_threshold: bigint('patron_threshold', { mode: 'number' }).notNull().default(5000000),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
export const donationsTable = pgTable('donations', {
    id: uuid('id').primaryKey().defaultRandom(),
    campaign_id: uuid('campaign_id').notNull().references(() => campaignsTable.id),
    reference: text('reference').notNull().unique(),
    amount: bigint('amount', { mode: 'number' }).notNull(), currency: text('currency').notNull().default('NGN'),
    donor_name: text('donor_name'), donor_email: text('donor_email'),
    is_anonymous: boolean('is_anonymous').notNull().default(false),
    hide_amount: boolean('hide_amount').notNull().default(false),
    is_hidden: boolean('is_hidden').notNull().default(false),
    status: text('status').notNull().default('pending'), channel: text('channel'),
    source: text('source').notNull().default('paystack'),
    paid_at: timestamp('paid_at', { withTimezone: true }), note: text('note'), recorded_by: uuid('recorded_by'),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});
export const donationSettingsTable = pgTable('donation_settings', {
    id: integer('id').primaryKey().default(1),
    account_number: text('account_number').notNull().default(''),
    account_name: text('account_name').notNull().default(''), bank: text('bank').notNull().default('OPay'),
    contact_email: text('contact_email').notNull().default(''), whatsapp: text('whatsapp').notNull().default('')
});

export const adminTable = pgTable("admin", {
    id: serial("id").primaryKey(),
    admin_id: uuid("admin_id")
        .default(sql`gen_random_uuid()`)
        .unique()
        .notNull(),
    name: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }).notNull().unique(),
    username: varchar({ length: 255 }).unique().notNull(),
    password: varchar({ length: 255 }).notNull(),
    role: varchar({ length: 32 }).notNull().default("admin"),
    created_at: timestamp().notNull().defaultNow(),
    updated_at: timestamp().notNull().defaultNow(),
});

export const adminSessionsTable = pgTable('admin_sessions', {
    token_hash: text('token_hash').primaryKey(),
    admin_id: uuid('admin_id').notNull().references(() => adminTable.admin_id, { onDelete: 'cascade' }),
    expires_at: timestamp('expires_at', { withTimezone: true }).notNull(),
    created_at: timestamp('created_at', { withTimezone: true }).notNull().defaultNow()
});

export const usersTable = pgTable("users", {
    id: serial("id").primaryKey(),
    user_id: uuid("user_id")
        .default(sql`gen_random_uuid()`)
        .unique()
        .notNull(),
    name: varchar({ length: 255 }).notNull(),
    email: varchar({ length: 255 }).notNull().unique(),
    username: varchar({ length: 255 }).unique().notNull(),
    role: varchar({ length: 50 }).notNull().default("user"),
    status: varchar({ length: 32 }).notNull().default("active"),
    created_at: timestamp().notNull().defaultNow(),
    updated_at: timestamp().notNull().defaultNow(),
});

export const commentsTable = pgTable("comments", {
    id: serial("id").primaryKey(),
    comment_id: uuid("comment_id")
        .default(sql`gen_random_uuid()`)
        .unique()
        .notNull(),
    post_id: uuid("post_id").notNull(),
    user_id: uuid("user_id").notNull(),
    content: text("content").notNull(),
    status: varchar({ length: 32 }).notNull().default("approved"),
    created_at: timestamp().notNull().defaultNow(),
    updated_at: timestamp().notNull().defaultNow(),
});

// Categories table for hierarchical category management
export const categoriesTable = pgTable("categories", {
    id: serial("id").primaryKey(),
    category_id: uuid("category_id")
        .default(sql`gen_random_uuid()`)
        .unique()
        .notNull(),
    name: varchar({ length: 128 }).notNull(),
    slug: varchar({ length: 128 }).notNull().unique(),
    display_name: varchar({ length: 128 }).notNull(),
    description: text("description"),
    parent_id: uuid("parent_id"), // For subcategories
    icon: varchar({ length: 128 }), // Icon class or path
    color: varchar({ length: 7 }), // Hex color code
    sort_order: integer("sort_order").notNull().default(0),
    is_active: boolean("is_active").notNull().default(true),
    created_at: timestamp().notNull().defaultNow(),
    updated_at: timestamp().notNull().defaultNow(),
});

export const postTable = pgTable("posts", {
    id: serial("id").primaryKey(),
    post_id: uuid("post_id")
        .default(sql`gen_random_uuid()`)
        .unique()
        .notNull(),
    title: varchar({ length: 255 }).notNull(),
    content: text("content").notNull(),
    excerpt: text("excerpt"),
    category: varchar({ length: 128 }), // Kept for backward compatibility, nullable
    image: varchar({ length: 512 }),
    status: varchar({ length: 32 }).notNull().default("draft"),
    featured: boolean("featured").notNull().default(false),
    isTrendingNews: boolean("is_trending_news").notNull().default(false),
    deleted: boolean("deleted").notNull().default(false),
    views: integer("views").notNull().default(0),
    author: varchar({ length: 255 }).notNull().default("Admin"),
    author_id: uuid("author_id"), // Nullable initially for backfill
    editor: varchar({ length: 255 }), // New column for article editor
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow(),
});


// Junction table for many-to-many relationship between posts and categories
export const postCategoriesTable = pgTable("post_categories", {
    id: serial("id").primaryKey(),
    post_id: uuid("post_id").notNull(),
    category_slug: varchar({ length: 128 }).notNull(),
    created_at: timestamp().notNull().defaultNow(),
});

export const sessionsTable = pgTable("sessions", {
    id: serial("id").primaryKey(),
    session_id: varchar({ length: 255 }).notNull().unique(),
    last_seen: timestamp("last_seen").notNull().defaultNow(),
    created_at: timestamp("created_at").notNull().defaultNow(),
});

export const videosTable = pgTable("videos", {
    id: serial("id").primaryKey(),
    video_id: uuid("video_id")
        .default(sql`gen_random_uuid()`)
        .unique()
        .notNull(),
    title: varchar({ length: 255 }).notNull(),
    description: text("description"),
    video_url: varchar({ length: 512 }).notNull(),
    thumbnail_url: varchar({ length: 512 }).notNull(),
    category: varchar({ length: 128 }).notNull(),
    author: varchar({ length: 255 }).notNull().default("Admin"),
    author_id: uuid("author_id"),
    views: integer("views").notNull().default(0),
    duration: varchar({ length: 32 }), // e.g. "5:23"
    is_featured: boolean("is_featured").notNull().default(false),
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const movieReviewsTable = pgTable("movie_reviews", {
    id: serial("id").primaryKey(),
    review_id: uuid("review_id")
        .default(sql`gen_random_uuid()`)
        .unique()
        .notNull(),
    title: varchar({ length: 255 }).notNull(),
    slug: varchar({ length: 255 }).notNull().unique(),
    genre: varchar({ length: 255 }),
    director: varchar({ length: 255 }),
    cast: text("cast"),
    release_date: date("release_date"),
    runtime: varchar({ length: 64 }),
    rating: real("rating").notNull().default(0),
    poster_url: varchar({ length: 512 }).notNull(),
    backdrop_url: varchar({ length: 512 }),
    trailer_url: varchar({ length: 512 }),
    content: text("content").notNull(),
    status: varchar({ length: 32 }).notNull().default("draft"), // draft, published
    is_recommended: boolean("is_recommended").notNull().default(false),
    views: integer("views").notNull().default(0),
    author: varchar({ length: 255 }).notNull().default("Admin"),
    author_id: uuid("author_id"),
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const newsletterSubscribersTable = pgTable("newsletter_subscribers", {
    id: serial("id").primaryKey(),
    email: varchar({ length: 255 }).unique().notNull(),
    created_at: timestamp("created_at").notNull().defaultNow(),
});

export const dailyStatsTable = pgTable("daily_stats", {
    id: serial("id").primaryKey(),
    date: date("date").notNull().unique(),
    views: integer("views").notNull().default(0),
    updated_at: timestamp("updated_at").notNull().defaultNow(),
});

export const postDailyStatsTable = pgTable("post_daily_stats", {
    id: serial("id").primaryKey(),
    post_id: uuid("post_id").notNull(),
    date: date("date").notNull(),
    views: integer("views").notNull().default(0),
}, (table) => ({
    postDateUnique: uniqueIndex("post_daily_stats_post_date_unique").on(table.post_id, table.date),
}));

export const impactGalleryTable = pgTable("impact_gallery", {
    id: uuid("id").primaryKey().default(sql`gen_random_uuid()`),
    image_url: text("image_url").notNull(),
    caption: text("caption").notNull(),
    tag: varchar("tag", { length: 255 }),
    display_order: integer("display_order").default(0),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow(),
});

export const employeeOfTheMonthTable = pgTable("employee_of_the_month", {
    id: serial("id").primaryKey(),
    name: varchar("name", { length: 255 }).notNull(),
    role: varchar("role", { length: 255 }).notNull(),
    photo_url: varchar("photo_url", { length: 512 }).notNull(),
    bio: text("bio").notNull(),
    impact_quote: text("impact_quote"), // Quote like "Impact starts with a single story."
    contribution: text("contribution"), // Detailed description of contribution
    email: varchar("email", { length: 255 }),
    linkedin_url: varchar("linkedin_url", { length: 512 }),
    twitter_url: varchar("twitter_url", { length: 512 }),
    whatsapp_number: varchar("whatsapp_number", { length: 50 }),
    selected_admin_id: uuid("selected_admin_id"),
    selected_by: uuid("selected_by"),
    selected_at: timestamp("selected_at"),
    created_at: timestamp("created_at").notNull().defaultNow(),
    updated_at: timestamp("updated_at").notNull().defaultNow(),
});

