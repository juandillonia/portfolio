import vue from '@vitejs/plugin-vue'
import { defineConfig, type Plugin } from 'vite'
import { seoPlugin } from './src/seo/seo-plugin'

/**
 * Pide el 3D apenas llega el HTML, sin esperar a que arranque la portada.
 * Es lo más pesado del sitio: así viajan los dos a la vez.
 */
function preloadCastle(): Plugin {
	return {
		name: 'preload-castle',
		transformIndexHtml: {
			order: 'post',
			handler(_, { bundle = {} }) {
				const castle = Object.values(bundle).find(
					(file) =>
						file.type === 'chunk' && file.name === 'CastleView',
				)
				if (!castle) return
				const href = `/${castle.fileName}`
				const attrs = { rel: 'modulepreload', crossorigin: true, href }
				return [{ tag: 'link', attrs, injectTo: 'head' }]
			},
		},
	}
}

export default defineConfig({
	plugins: [vue(), preloadCastle(), seoPlugin()],
	server: { proxy: { '/api': 'http://localhost:8080' } },
	build: { chunkSizeWarningLimit: 900 },
})
