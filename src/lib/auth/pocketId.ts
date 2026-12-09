import type { OIDCConfig, OIDCUserConfig } from '@auth/core/providers';

/** Auth.js provider id; also the segment for the direct `/auth/signin/<id>` redirect. */
export const POCKET_ID_PROVIDER_ID = 'pocket-id';

/** Claims Pocket ID puts in the ID token and userinfo response. */
export interface PocketIdProfile extends Record<string, unknown> {
	sub: string;
	name?: string;
	given_name?: string;
	family_name?: string;
	preferred_username?: string;
	email?: string;
	email_verified?: boolean;
	picture?: string;
	groups?: string[];
}

type PocketIdOptions = {
	issuer: string;
	clientId: string;
	/** Absent for a public client: Pocket ID then expects PKCE only. */
	clientSecret?: string;
};

/**
 * Pocket ID is a plain OIDC provider, so it needs no vendor package: Auth.js
 * discovers the endpoints from `${issuer}/.well-known/openid-configuration`.
 */
export default function PocketId({
	issuer,
	clientId,
	clientSecret,
	...config
}: PocketIdOptions & OIDCUserConfig<PocketIdProfile>): OIDCConfig<PocketIdProfile> {
	return {
		id: POCKET_ID_PROVIDER_ID,
		name: 'Pocket ID',
		type: 'oidc',
		issuer,
		clientId,
		checks: ['pkce', 'state'],
		// Auth.js falls back to https://authjs.dev/img/providers/<id>.svg, which does
		// not exist for Pocket ID (404) and would be a third-party image anyway.
		style: { logo: '/pocket-id.svg', bg: '#fff' },
		// A confidential client authenticates with its secret; a public one sends
		// only its id and relies on PKCE, so tell Auth.js which to do.
		...(clientSecret
			? { clientSecret }
			: { client: { token_endpoint_auth_method: 'none' as const } }),
		authorization: { params: { scope: 'openid profile email' } },
		profile(profile) {
			return {
				id: profile.sub,
				name: profile.name ?? profile.preferred_username ?? profile.given_name,
				email: profile.email,
				image: profile.picture
			};
		},
		...config
	};
}
