import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			adapter: adapter(),

			prerender: {
				// `/auth/*` is served by the auth hook, not by a route, so the
				// prerender crawler 404s on the sign-in links in the header.
				handleHttpError: ({ path, message }) => {
					if (path.startsWith('/auth/')) return;
					throw new Error(message);
				}
			},

			csp: {
				mode: 'auto',
				directives: {
					'default-src': ['self'],
					'script-src': ['self', 'https://va.vercel-scripts.com'],
					'connect-src': [
						'self',
						'https://va.vercel-scripts.com',
						'https://vitals.vercel-insights.com'
					],
					'img-src': ['self', 'data:'],
					'font-src': ['self', 'data:'],
					'style-src': ['self'],
					'style-src-attr': ['unsafe-inline'],
					'frame-ancestors': ['none'],
					'base-uri': ['self'],
					'form-action': ['self']
				}
			}
		})
	]
});
