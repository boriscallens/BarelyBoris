// See https://svelte.dev/docs/kit/types#app
// for information about these interfaces
declare namespace App {
	interface Locals {
		auth: () => Promise<import('@auth/core/types').Session | null>;
	}
	// interface PageData {}
	// interface Error {}
	// interface Platform {}
}
