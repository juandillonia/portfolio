import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { seoPlugin } from './src/seo/seo-plugin'

export default defineConfig({
	plugins: [vue(), seoPlugin()],
	server: { proxy: { '/api': 'http://localhost:8080' } },
	build: { chunkSizeWarningLimit: 900 },
})
