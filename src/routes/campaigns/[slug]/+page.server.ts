import type { PageServerLoad } from './$types';
import { loadCampaignPage } from '$lib/server/campaign-data';
export const load: PageServerLoad = ({ params, setHeaders }) => loadCampaignPage(params.slug, setHeaders);
