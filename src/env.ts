import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	AUTH_SECRET: {},
	AUTH0_CLIENT_ID: {},
	AUTH0_CLIENT_SECRET: {},
	AUTH0_ISSUER_BASE_URL: {},
	AUTH_TRUST_HOST: {}
});
