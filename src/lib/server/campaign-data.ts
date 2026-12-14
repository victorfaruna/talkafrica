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

const recognition = (row: Record<string, unknown>) =>
  ({ ...row, amount: null }) as unknown as Recognition;

export async function getCampaignTopSupporters(campaignId: string, limit = 5) {
  const rows = await db.execute(
    sql`select rank, name, tier, founding, medal from public.campaign_top_supporters where campaign_id = ${campaignId} order by rank limit ${limit}`,
  );
  return rows.map(recognition);
}

export async function getPublicCampaign(
  slug: string,
): Promise<PublicCampaign | null> {
  const rows = await db.execute(
    sql`select id, slug, title, description, status, cover_image from public.campaign_public_info where slug = ${slug} limit 1`,
  );
  if (!rows[0]) return null;
  const raw = rows[0];
  const campaign: Campaign = {
    id: String(raw.id),
    slug: String(raw.slug),
    title: String(raw.title),
    description: String(raw.description),
    status: raw.status as Campaign["status"],
    cover_image: raw.cover_image == null ? null : String(raw.cover_image),
  };
  const [top, recent, settings] = await Promise.all([
    getCampaignTopSupporters(campaign.id),
    db.execute(
      sql`select id, name, tier, founding, medal, paid_at, just_donated from public.campaign_recent_supporters where campaign_id = ${campaign.id} order by paid_at desc, id desc limit 10`,
    ),
    db.execute(sql`select * from public.campaign_transfer_settings`),
  ]);
  return {
    campaign,
    top,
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
