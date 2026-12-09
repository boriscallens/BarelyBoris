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

			// Pin the serverless functions to Paris. The default (iad1, US East) means
			// every OIDC call to Pocket ID leaves from an American IP, which the edge
			// geo-fence blocks — and a BE audience gets lower latency from cdg1 anyway.
			adapter: adapter({ regions: ['cdg1'] }),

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
