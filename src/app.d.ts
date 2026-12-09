// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { Session } from '@auth/core/types';

declare global {
	namespace App {
		interface Locals {
			auth: () => Promise<Session | null>;
			/** False when no auth provider is configured (e.g. no Pocket ID credentials). */
			authEnabled: boolean;
			/** Provider id for a direct sign-in redirect, or null when the provider list is needed. */
			authProvider: string | null;
		}
		interface PageData {
			session: Session | null;
			authEnabled: boolean;
			authProvider: string | null;
		}
		// interface Error {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
