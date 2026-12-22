import { sveltekit } from '@sveltejs/kit/vite';
import type { UserConfig } from 'vite';

const config: UserConfig = {
	plugins: [sveltekit()],
	// tabulator-tables ships CommonJS for SSR; let Vite process its ESM build so named imports work
	ssr: { noExternal: ['tabulator-tables'] }
};

export default config;
