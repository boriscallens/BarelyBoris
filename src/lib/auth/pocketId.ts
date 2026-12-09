import type { OIDCConfig, OIDCUserConfig } from '@auth/core/providers';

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
	clientSecret: string;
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
		id: 'pocket-id',
		name: 'Pocket ID',
		type: 'oidc',
		issuer,
		clientId,
		clientSecret,
		checks: ['pkce', 'state'],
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
