import { Auth } from '@auth/core';
import type { AuthConfig, Session } from '@auth/core/types';
import { building, dev } from '$app/env';
import {
	AUTH_SECRET,
	POCKET_ID_CLIENT_ID,
	POCKET_ID_ISSUER,
	POCKET_ID_CLIENT_SECRET
} from '$app/env/private';
import { redirect } from '@sveltejs/kit';
import type { RequestEvent } from '@sveltejs/kit';
import type { Handle } from '@sveltejs/kit/hooks';
import DevCredentials from './devCredentials.js';
import PocketId, { POCKET_ID_PROVIDER_ID } from './pocketId.js';

const AUTH_PATH = '/auth';

/** The parts of a Set-Cookie header SvelteKit's cookie API understands. */
type ParsedCookie = {
	name: string;
	value: string;
	path?: string;
	expires?: Date;
	maxAge?: number;
	domain?: string;
	secure?: boolean;
	httpOnly?: boolean;
	sameSite?: 'lax' | 'strict' | 'none';
};

// Only advertise Pocket ID once all three values are present, so a checkout or
// preview deploy without credentials still builds and runs.
const pocketId =
	POCKET_ID_ISSUER && POCKET_ID_CLIENT_ID
		? PocketId({
				issuer: POCKET_ID_ISSUER,
				clientId: POCKET_ID_CLIENT_ID,
				clientSecret: POCKET_ID_CLIENT_SECRET
			})
		: undefined;

const providers: AuthConfig['providers'] = [
	...(pocketId ? [pocketId] : []),
	...(dev ? [DevCredentials()] : [])
];

// Without a provider (no Pocket ID credentials, production build) the app should
// still run: no sign-in control and a 404 for the auth endpoints instead of
// Auth.js failing on an empty provider list.
const authEnabled = providers.length > 0;

const config: AuthConfig = {
	basePath: AUTH_PATH,
	providers,
	secret: AUTH_SECRET,
	trustHost: true,
	callbacks: {
		jwt({ token, account }) {
			// Pocket ID needs the ID token back as `id_token_hint` to end its own
			// session, so keep it inside the encrypted session cookie.
			if (account?.id_token) token.id_token = account.id_token;
			return token;
		}
	}
};

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.authEnabled = building ? false : authEnabled;
	// A single real provider can be entered directly at `/auth/signin/<id>`,
	// skipping Auth.js's provider list; the dev credentials provider needs
	// that list to reach its form.
	event.locals.authProvider = building || !pocketId ? null : POCKET_ID_PROVIDER_ID;

	if (building) {
		event.locals.auth = () => Promise.resolve(null);
		return resolve(event);
	}

	if (!authEnabled) {
		event.locals.auth = () => Promise.resolve(null);
		return resolve(event);
	}

	if (event.request.method === 'POST' && event.url.pathname === `${AUTH_PATH}/signout`) {
		const idToken = await readIdToken(event);
		const response = await Auth(event.request, config);
		for (const { name, value, ...options } of parseSetCookie(response.headers.getSetCookie())) {
			event.cookies.set(name, value, { path: '/', ...options });
		}
		const target = endSessionUrl(event.url.origin, idToken);
		redirect(303, target, { external: target.startsWith('http') });
	}

	// Auth.js only turns its provider form POST into an authorization redirect; a
	// GET of the same URL renders an error. The header control links here instead
	// of the provider list, so drive that POST internally (CSRF handshake and
	// all) and hand the browser its redirect.
	if (
		pocketId &&
		event.request.method === 'GET' &&
		event.url.pathname === `${AUTH_PATH}/signin/${POCKET_ID_PROVIDER_ID}`
	) {
		return startSignIn(event, POCKET_ID_PROVIDER_ID);
	}

	if (event.url.pathname === AUTH_PATH || event.url.pathname.startsWith(`${AUTH_PATH}/`)) {
		return Auth(event.request, config);
	}

	event.locals.auth = () => getSession(event);
	return resolve(event);
};

/**
 * Starts the OAuth redirect for `providerId` from a plain GET. Auth.js expects a
 * CSRF-protected form POST from its sign-in page; obtain a token from its own
 * endpoint, post it back with the caller's cookies, and return the redirect.
 */
async function startSignIn(event: RequestEvent, providerId: string): Promise<Response> {
	const origin = event.url.origin;
	const callerCookie = event.request.headers.get('cookie') ?? '';

	const csrfResponse = await Auth(
		new Request(new URL(`${AUTH_PATH}/csrf`, origin), { headers: { cookie: callerCookie } }),
		config
	);
	const csrfCookies = parseSetCookie(csrfResponse.headers.getSetCookie());
	const { csrfToken } = (await csrfResponse.json()) as { csrfToken: string };

	// Auth.js serialises its cookie values; forward them verbatim so the POST
	// validates the token it just issued.
	const jar = new Map<string, string>();
	for (const part of callerCookie.split(';')) {
		const separator = part.indexOf('=');
		if (separator > 0) jar.set(part.slice(0, separator).trim(), part.slice(separator + 1).trim());
	}
	for (const { name, value } of csrfCookies) jar.set(name, value);

	const response = await Auth(
		new Request(new URL(`${AUTH_PATH}/signin/${providerId}`, origin), {
			method: 'POST',
			headers: {
				cookie: [...jar].map(([name, value]) => `${name}=${value}`).join('; '),
				'content-type': 'application/x-www-form-urlencoded'
			},
			body: new URLSearchParams({ csrfToken })
		}),
		config
	);

	for (const { name, value, ...options } of [
		...csrfCookies,
		...parseSetCookie(response.headers.getSetCookie())
	]) {
		event.cookies.set(name, value, { path: '/', ...options, encode: (v) => v });
	}

	const location = response.headers.get('location');
	if (!location) return response;
	// Cookies set above are only flushed for a thrown redirect, not a returned
	// Response.
	redirect(302, location, { external: location.startsWith('http') });
}

/** Reads the stored ID token without exposing it in the session payload. */
async function readIdToken(event: RequestEvent): Promise<string | undefined> {
	let hint: string | undefined;
	const url = new URL(`${AUTH_PATH}/session`, event.url.origin);
	await Auth(new Request(url, { headers: { cookie: event.request.headers.get('cookie') ?? '' } }), {
		...config,
		callbacks: {
			...config.callbacks,
			jwt({ token }) {
				if (typeof token.id_token === 'string') hint = token.id_token;
				return token;
			}
		}
	});
	return hint;
}

/** RP-initiated logout; falls back to the local session only when there is no ID token. */
function endSessionUrl(origin: string, idToken: string | undefined): string {
	if (!idToken || !POCKET_ID_ISSUER) return '/';
	const url = new URL('/api/oidc/end-session', POCKET_ID_ISSUER);
	url.searchParams.set('id_token_hint', idToken);
	url.searchParams.set('post_logout_redirect_uri', `${origin}/`);
	return url.toString();
}

async function getSession(event: RequestEvent): Promise<Session | null> {
	const url = new URL(`${AUTH_PATH}/session`, event.url.origin);
	const request = new Request(url, {
		headers: { cookie: event.request.headers.get('cookie') ?? '' }
	});
	const response = await Auth(request, config);

	// Auth.js refreshes the session cookie on every read; hand the updates to
	// SvelteKit so it emits a single, correctly merged Set-Cookie header.
	for (const { name, value, ...options } of parseSetCookie(response.headers.getSetCookie())) {
		// Auth.js already serialises its cookie values; SvelteKit would encode them
		// again, and Auth.js then rejects its own (double-encoded) callback URL.
		event.cookies.set(name, value, { path: '/', ...options, encode: (v) => v });
	}

	const data: unknown = await response.json();
	if (!data || typeof data !== 'object' || !Object.keys(data).length) return null;
	return data as Session;
}

/**
 * Minimal Set-Cookie parser. `Headers.getSetCookie()` already splits the cookies,
 * so only the `name=value` pair and the attributes each cookie carries need reading.
 */
export function parseSetCookie(headers: string[]): ParsedCookie[] {
	return headers.map((header) => {
		const [pair, ...attributes] = header.split(';');
		const separator = pair.indexOf('=');
		const rawValue = pair.slice(separator + 1).trim();
		const cookie: ParsedCookie = {
			name: pair.slice(0, separator).trim(),
			value: rawValue.startsWith('"') && rawValue.endsWith('"') ? rawValue.slice(1, -1) : rawValue
		};

		for (const attribute of attributes) {
			const [rawKey, ...rest] = attribute.split('=');
			const key = rawKey.trim().toLowerCase();
			const value = rest.join('=').trim();

			switch (key) {
				case 'path':
					cookie.path = value;
					break;
				case 'domain':
					cookie.domain = value;
					break;
				case 'expires':
					cookie.expires = new Date(value);
					break;
				case 'max-age':
					cookie.maxAge = Number(value);
					break;
				case 'secure':
					cookie.secure = true;
					break;
				case 'httponly':
					cookie.httpOnly = true;
					break;
				case 'samesite': {
					const mode = value.toLowerCase();
					if (mode === 'lax' || mode === 'strict' || mode === 'none') cookie.sameSite = mode;
					break;
				}
			}
		}

		return cookie;
	});
}
