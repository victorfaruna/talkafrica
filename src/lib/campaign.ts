export const CAMPAIGN_SLUG = "equip-the-story-tellers";
export const STORYTELLERS_FEATURE_PATH = "/equip-the-story-tellers";
export const STORYTELLERS_FLYER_PATH = "/images/equip-the-story-tellers.jpeg";
export const STORYTELLERS_SHARE_IMAGE = {
  image: `https://www.talkafricang.com${STORYTELLERS_FLYER_PATH}`,
  imageWidth: 864,
  imageHeight: 1080,
  imageAlt:
    "Equip The Story Tellers — help young Nigerian creators get tripods and lapel microphones.",
} as const;
export const campaignPath = (slug = CAMPAIGN_SLUG) => `/campaigns/${slug}`;
export const money = (kobo: number) =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    maximumFractionDigits: kobo % 100 ? 2 : 0,
  }).format(kobo / 100);

export interface Recognition {
  name: string;
  amount: number | null;
  tier: string | null;
  founding: boolean;
  medal: string | null;
  rank?: number;
  id?: string;
  paid_at?: string;
  just_donated?: boolean;
}
export interface Campaign {
  id: string;
  slug: string;
  title: string;
  description: string;
  goal_amount: number | null;
  status: "active" | "paused" | "completed";
  cover_image: string | null;
  raised: number;
  donor_count: number;
  donation_count: number;
  supporter_threshold: number;
  champion_threshold: number;
  patron_threshold: number;
}
export interface TransferSettings {
  account_number: string;
  account_name: string;
  bank: string;
  contact_email: string;
  whatsapp: string;
}
export interface PublicCampaign {
  campaign: Campaign;
  top: Recognition[];
  recent: Recognition[];
  transfer: TransferSettings | null;
}
export const progress = (c: Campaign) =>
  c.goal_amount ? Math.round((c.raised / c.goal_amount) * 100) : 0;
