import { defineEnvVars } from '@sveltejs/kit/env';
import { building } from '$app/env';

// Pocket ID is optional so a checkout (or a preview deploy) without credentials
// still builds; without them the sign-in page simply offers no providers.
const optional = (value: string | undefined) => value;

// Required at runtime, tolerated during the build so previews of a fresh
// checkout can prerender without secrets.
const requiredAtRuntime = (value: string | undefined) => {
	if (value) return value;
	if (building) return undefined;
	throw new Error('AUTH_SECRET must be set to keep sessions secure');
};

export const variables = defineEnvVars({
	AUTH_SECRET: { schema: requiredAtRuntime },
	POCKET_ID_ISSUER: { schema: optional, description: 'Pocket ID issuer URL' },
	POCKET_ID_CLIENT_ID: { schema: optional, description: 'Pocket ID OIDC client ID' },
	POCKET_ID_CLIENT_SECRET: { schema: optional, description: 'Pocket ID OIDC client secret' }
});
