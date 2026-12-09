// See https://svelte.dev/docs/kit/types#app.d.ts
// for information about these interfaces
import type { Session } from '@auth/core/types';

declare global {
	namespace App {
		interface Locals {
			auth: () => Promise<Session | null>;
			/** False when no auth provider is configured (e.g. no Pocket ID credentials). */
			authEnabled: boolean;
		}
		interface PageData {
			session: Session | null;
			authEnabled: boolean;
		}
		// interface Error {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
