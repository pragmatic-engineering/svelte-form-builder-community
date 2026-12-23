import { defineConfig } from 'vitest/config';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { svelteTesting } from '@testing-library/svelte/vite';
import path from 'node:path';

// Runs tests against the built package with the Svelte production compiler.
export default defineConfig({
	mode: 'production',
	plugins: [
		svelte({
			compilerOptions: {
				dev: false
			}
		}),
		svelteTesting()
	],
	resolve: {
		alias: {
			'#lib': path.resolve(import.meta.dirname, 'src/lib')
		}
	},
	test: {
		environment: 'jsdom',
		include: ['tests/**/*.prod.ts'],
		setupFiles: ['./tests/setup.ts'],
		clearMocks: true,
		restoreMocks: true
	}
});
