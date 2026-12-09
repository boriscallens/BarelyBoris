<script lang="ts">
	import { page } from '$app/state';
	import { LogIn, LogOut } from '@lucide/svelte';
	let signedIn = $derived(page.data.session);
	let authEnabled = $derived(page.data.authEnabled);
	let signInHref = $derived(
		page.data.authProvider ? `/auth/signin/${page.data.authProvider}` : '/auth/signin'
	);
</script>

{#if authEnabled}
	<div data-sveltekit-preload-data="false">
		{#if !signedIn}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- /auth/* is served by the auth hook -->
			<a href={signInHref} class="btn" aria-label="sign in">
				<LogIn /><span class="label">sign in</span>
			</a>
		{:else}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- /auth/* is served by the auth hook -->
			<a href="/auth/signout" title="log out" class="btn" aria-label="log out">
				<LogOut /><span class="label">log out</span>
			</a>
		{/if}
	</div>
{/if}

<style>
	div {
		height: 100%;
		display: flex;
		justify-content: flex-end;
		align-items: center;
	}

	/* Icon-only below the tablet breakpoint so the centred nav keeps room. */
	@media (max-width: 52rem) {
		.label {
			display: none;
		}
	}
</style>
