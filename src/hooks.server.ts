import { readAdminSession } from '$lib/server/admin-session';
import type { Handle } from '@sveltejs/kit';
import { cachePublicResponse } from '$lib/server/public-cache';
import { changesPublicContent } from '$lib/server/public-data-cache';
import { invalidatePublicContent } from '$lib/server/invalidate-public-content';

export const handle: Handle = async ({ event, resolve }) => {
    const path = event.url.pathname;

    // Keep public page responses cookie-free; /api/track records actual visits.
    const publicRead = ['GET', 'HEAD'].includes(event.request.method) &&
        (/^\/api\/(search|our-impact|article-media)(\/|$)/.test(path));
    const needsAdmin = !publicRead && (path === '/admin' || path.startsWith('/admin/') || path.startsWith('/api/'));
    const adminId = needsAdmin ? event.cookies.get('admin') : undefined;
    if (adminId) {
        try {
            event.locals.session = await readAdminSession(adminId);
        } catch (error) {
            console.error('Failed to fetch admin in hook:', error);
        }
    }

    const response = await resolve(event);
    // Invalidate even after a failed write: a multi-step mutation may have
    // partially succeeded. Never let an in-flight read repopulate old content.
    if (event.locals.session && changesPublicContent(path, event.request.method)) await invalidatePublicContent();
    cachePublicResponse(event.route.id, event.request, response);
    return response;
};
