<script lang="ts">
	import { page } from '$app/state';
</script>

{#if page.data.session}
	<h1>Protected page</h1>
	<p>This is a protected content. You can access this content because you are signed in.</p>
	<p>Session expiry: {page.data.session?.expires}</p>
{:else}
	<h1>Access Denied</h1>
	<p>
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- /auth/* is served by the auth hook -->
		<a href="/auth/signin"> You must be signed in to view this page </a>
	</p>
{/if}
