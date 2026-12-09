<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { Coffee, FileLock, FileText, House, MessagesSquare } from '@lucide/svelte';

	type RouteHref = '/' | '/resume' | '/beancounter' | '/protected';
	type NavItem = { label: string; href: RouteHref; icon: typeof House };

	const anonymousNavItems: NavItem[] = [
		{ label: 'Home', href: '/', icon: House },
		{ label: 'Resume', href: '/resume', icon: FileText },
		{ label: 'Beancounter', href: '/beancounter', icon: Coffee }
		// { label: "Fashionably Late", href: "/fashionablylate" },
	];
	const authenticatedNavItems: NavItem[] = [
		...anonymousNavItems,
		{ label: 'Protected', href: '/protected', icon: FileLock }
	];

	let navItems = $derived(page.data.session ? authenticatedNavItems : anonymousNavItems);
</script>

{#if navItems.length > 1}
	<nav>
		{#each navItems as navItem (navItem.href)}
			<a
				href={resolve(navItem.href)}
				aria-current={page.url.pathname === navItem.href}
				aria-label={navItem.label}
			>
				<navItem.icon />
				<span class="label">{navItem.label}</span>
			</a>
		{/each}

		{#if page.data.session}
			<a href="https://chat.barelyboris.be" target="_blank" rel="noreferrer" aria-label="Chat">
				<MessagesSquare />
				<span class="label">Chat</span>
			</a>
		{/if}
	</nav>
{/if}

<style>
	nav {
		grid-area: nav;
		display: flex;
		align-items: center;
		justify-content: center;
		justify-self: center;
		column-gap: var(--size-6);
	}
	a {
		display: flex;
		align-items: center;
		column-gap: var(--size-2);
		color: var(--text-2);
		text-decoration: none;
	}
	a[aria-current='true'] {
		color: var(--text-1);
		border-bottom: var(--size-0);
		border-bottom-style: solid;
		border-bottom-color: var(--brand);
	}

	@media (max-width: 48rem) {
		.label {
			display: none;
		}
	}
</style>
