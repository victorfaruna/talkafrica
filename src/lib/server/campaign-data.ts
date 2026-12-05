import { error } from "@sveltejs/kit";
import { sql } from "drizzle-orm";
import { db } from "./db";
import {
  STORYTELLERS_FLYER_PATH,
  STORYTELLERS_SHARE_IMAGE,
  type Campaign,
  type PublicCampaign,
  type Recognition,
  type TransferSettings,
} from "$lib/campaign";
import { paystackConfigured } from "./paystack";

export async function getPublicCampaign(
  slug: string,
): Promise<PublicCampaign | null> {
  const rows = await db.execute(
    sql`select * from public.campaign_progress where slug = ${slug} limit 1`,
  );
  if (!rows[0]) return null;
  const raw = rows[0];
  const campaign = {
    ...raw,
    goal_amount: raw.goal_amount == null ? null : Number(raw.goal_amount),
    raised: Number(raw.raised),
    donor_count: Number(raw.donor_count),
    donation_count: Number(raw.donation_count),
    supporter_threshold: Number(raw.supporter_threshold),
    champion_threshold: Number(raw.champion_threshold),
    patron_threshold: Number(raw.patron_threshold),
  } as Campaign;
  const [top, recent, settings] = await Promise.all([
    db.execute(
      sql`select * from public.campaign_top_supporters where campaign_id = ${campaign.id} order by rank limit 5`,
    ),
    db.execute(
      sql`select * from public.campaign_recent_supporters where campaign_id = ${campaign.id} order by paid_at desc, id desc limit 10`,
    ),
    db.execute(sql`select * from public.campaign_transfer_settings`),
  ]);
  const recognition = (row: Record<string, unknown>) =>
    ({
      ...row,
      amount: row.amount == null ? null : Number(row.amount),
    }) as unknown as Recognition;
  return {
    campaign,
    top: top.map(recognition),
    recent: recent.map(recognition),
    transfer: (settings[0] as unknown as TransferSettings) || null,
  };
}

export async function loadCampaignPage(
  slug: string,
  setHeaders: (headers: Record<string, string>) => void,
) {
  setHeaders({ "cache-control": "private, no-store" });
  const data = await getPublicCampaign(slug);
  if (!data) error(404, "Campaign not found");
  return {
    ...data,
    checkoutAvailable: paystackConfigured(),
    title: `${data.campaign.title} | TalkAfrika`,
    description: data.campaign.description,
    ...(data.campaign.cover_image === STORYTELLERS_FLYER_PATH
      ? STORYTELLERS_SHARE_IMAGE
      : { image: data.campaign.cover_image }),
  };
}
