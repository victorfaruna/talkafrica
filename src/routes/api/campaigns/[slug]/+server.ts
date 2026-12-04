import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getPublicCampaign } from '$lib/server/campaign-data';

export const GET: RequestHandler = async ({ params }) => {
    const data = await getPublicCampaign(params.slug);
    if (!data) error(404, 'Campaign not found');
    return json(data, { headers: { 'cache-control': 'no-store' } });
};
