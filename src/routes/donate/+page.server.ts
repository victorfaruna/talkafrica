import type { PageServerLoad } from './$types';
import { CAMPAIGN_SLUG } from '$lib/campaign';
import { loadCampaignPage } from '$lib/server/campaign-data';
export const load: PageServerLoad = ({ setHeaders }) => loadCampaignPage(CAMPAIGN_SLUG, setHeaders);
