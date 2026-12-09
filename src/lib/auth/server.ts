import { Auth } from '@auth/core';
import type { AuthConfig, Session } from '@auth/core/types';
import { building, dev } from '$app/env';
import { AUTH_SECRET, AUTH_TRUST_HOST } from '$app/env/private';
import type { Handle } from '@sveltejs/kit/hooks';
import type { RequestEvent } from '@sveltejs/kit';
import { parse as parseSetCookie } from 'set-cookie-parser';
import BarelyAuth0 from './BarelyAuth0.js';
import FakeProvider from './FakeCredentials.js';

const AUTH_PATH = '/auth';

// Auth.js is framework agnostic; this wires its core into SvelteKit's handle hook
// and locals, replacing @auth/sveltekit (which still imports the removed `base`
// from $app/paths and breaks the build on SvelteKit 3).
const config: AuthConfig = {
	basePath: AUTH_PATH,
	providers: dev ? [BarelyAuth0(), FakeProvider()] : [BarelyAuth0()],
	secret: AUTH_SECRET,
	trustHost: dev || AUTH_TRUST_HOST === 'true'
};

export const handle: Handle = async ({ event, resolve }) => {
	if (building) {
		event.locals.auth = async () => null;
		return resolve(event);
	}

	if (event.url.pathname === AUTH_PATH || event.url.pathname.startsWith(`${AUTH_PATH}/`)) {
		return Auth(event.request, config);
	}

	event.locals.auth = () => getSession(event);
	return resolve(event);
};

async function getSession(event: RequestEvent): Promise<Session | null> {
	const url = new URL(`${AUTH_PATH}/session`, event.url.origin);
	const request = new Request(url, {
		headers: { cookie: event.request.headers.get('cookie') ?? '' }
	});
	const response = await Auth(request, config);

	// Auth.js refreshes the session cookie on every read; hand the updates to
	// SvelteKit so it emits a single, correctly merged Set-Cookie header.
	for (const { name, value, ...options } of parseSetCookie(response.headers.getSetCookie())) {
		event.cookies.set(name, value, {
			path: '/',
			...options,
			sameSite: options.sameSite as boolean | 'lax' | 'strict' | 'none' | undefined
		});
	}

	const data = await response.json();
	return data && Object.keys(data).length ? (data as Session) : null;
}
