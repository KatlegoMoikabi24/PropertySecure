export default defineNuxtConfig({
  compatibilityDate: '2026-11-14',
  srcDir: '.', ssr: false, spaLoadingTemplate: 'spa-loading-template.html', devtools: { enabled: false },
  css: ['vuetify/styles', '@mdi/font/css/materialdesignicons.css', '~/assets/main.css', '~/assets/village-v2.css', '~/assets/village-v3.css', '~/assets/village-v4.css', '~/assets/village-light.css', '~/assets/welcome.css', '~/assets/admin.css', '~/assets/chat-v5.css'],
  build: { transpile: ['vuetify'] },
  app: { head: { title: 'Property Secure | Star Village', meta: [{ name: 'description', content: 'Your neighbourhood, connected. Star Village community marketplace, access, finance and more.' }, { name: 'theme-color', content: '#211044' }], link: [{ rel: 'manifest', href: '/manifest.webmanifest' }, { rel: 'icon', href: '/icon.svg', type: 'image/svg+xml' }] } },
  runtimeConfig: { public: { firebaseApiKey: '', firebaseAuthDomain: '', firebaseProjectId: '', firebaseAppId: '', firebaseAppCheckSiteKey: '' } },
  vite: { server: { allowedHosts: true } },
  nitro: { prerender: { routes: ['/'] } }
})
