import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [tailwindcss(), sveltekit()],
	// Vercel's generated function junctions can duplicate the watched tree on Windows.
	server: { watch: { ignored: ['**/.vercel/**'] } }
});
 
