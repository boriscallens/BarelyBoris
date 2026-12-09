import { defineEnvVars } from '@sveltejs/kit/env';

export const variables = defineEnvVars({
	AUTH_SECRET: {},
	POCKET_ID_ISSUER: {},
	POCKET_ID_CLIENT_ID: {},
	POCKET_ID_CLIENT_SECRET: {}
});
