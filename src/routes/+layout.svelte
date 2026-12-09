<script lang="ts">
	import '../app.css';

	import { injectSpeedInsights } from '@vercel/speed-insights';
	import { inject as analyticsConfig } from '@vercel/analytics';

	import { dev } from '$app/env';
	import Footer from '#lib/footer/Footer.svelte';
	import Navigation from '#lib/header/Navigation.svelte';
	import Logo from '#lib/Logo.svelte';
	import Profile from '#lib/auth/Profile.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	// Both scripts wrap `history.pushState`; SvelteKit's dev-only guard then blames
	// the app for the third-party frame. They also have nothing to report locally.
	if (!dev) {
		injectSpeedInsights();
		analyticsConfig();
	}
</script>

<header>
	<Logo />
</header>
<Navigation />
<div id="signIn"><Profile /></div>
<main>{@render children()}</main>
<footer>
	<Footer />
</footer>

<style>
	:global(body) {
		display: grid;
		height: 100%;
		grid-template-rows: var(--size-10) auto var(--size-10);
		grid-template-columns: 1fr auto 1fr;
		grid-template-areas:
			'logo nav signIn'
			'main main main'
			'footer footer footer';
	}

	header {
		grid-area: logo;
		justify-self: start;
		padding-left: var(--size-1);
		padding-top: var(--size-1);
	}

	main {
		grid-area: main;
	}

	#signIn {
		grid-area: signIn;
		justify-self: end;
		padding: var(--size-fluid-1);
	}

	footer {
		grid-area: footer;
	}
</style>
