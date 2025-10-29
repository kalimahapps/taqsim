import tailwindcss from '@tailwindcss/vite';

export default defineNuxtConfig({
	modules: [
		'@vueuse/nuxt',
		'reka-ui/nuxt',
		'@nuxt/ui',
		'@kalimahapps/vue-icons/nuxt',
		'vue-sonner/nuxt',
	],
	app: {
		head: {
			title: 'Taqsim',
			charset: 'utf-8',
			viewport: 'width=device-width, initial-scale=1',
			meta: [
				{
					name: 'format-detection',
					content: 'no',
				},
			],
		},
	},
	components: [
		{
			path: '~/components',
			pathPrefix: false,
		},
	],
	css: ['@/assets/css/main.css'],
	ssr: false,
	dir: {
		modules: 'app/modules',
	},
	imports: {
		dirs: ['types'],
		presets: [
			{
				from: 'zod',
				imports: [
					'z',
					{
						name: 'infer',
						as: 'zInfer',
						type: true,
					},
				],
			},
		],
	},
	vite: {
		clearScreen: false,
		envPrefix: ['VITE_', 'TAURI_'],
		server: {
			strictPort: true,
			hmr: {
				protocol: 'ws',
				host: '0.0.0.0',
				port: 3001,
			},
			watch: {
				ignored: ['**/src-tauri/**'],
			},
		},
		 plugins: [tailwindcss()],
		 optimizeDeps: {
			include: [
				'@tauri-apps/plugin-fs',
				'@tauri-apps/plugin-shell',
				'@tauri-apps/api/core',
				'@tauri-apps/plugin-store',
				'@tauri-apps/plugin-notification',
				'@tauri-apps/plugin-dialog',
				'@kalimahapps/vue-icons',
				'vue-timeline-chart',
				'waveform-data',
				'peaks.js',
				'vue-sonner',
				'zod',
				'mediabunny',
				'@mediabunny/mp3-encoder',
			],
		 },
	},
	devServer: {
		host: '0.0.0.0',
	},
	router: {
		options: {
			scrollBehaviorType: 'smooth',
		},
	},
	devtools: {
		enabled: false,
	},
	experimental: {
		typedPages: true,
	},
	compatibilityDate: '2025-09-01',
});
