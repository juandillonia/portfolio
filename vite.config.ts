import { fileURLToPath, URL } from 'node:url'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

export default defineConfig({
	plugins: [vue()],
	resolve: {
		alias: {
			'@content': fileURLToPath(
				new URL('./src/content/fallback.json', import.meta.url),
			),
			'@': fileURLToPath(new URL('./src', import.meta.url)),
		},
	},
	server: {
		fs: { allow: ['..'] },
		proxy: { '/api': 'http://localhost:8080' },
	},
	build: { chunkSizeWarningLimit: 900 },
})
