export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  future: { compatibilityVersion: 4 },
  devtools: { enabled: true },

  modules: ['@nuxt/ui', '@pinia/nuxt', '@vueuse/nuxt'],

  css: ['~/assets/css/global.css'],

  runtimeConfig: {
    mongodbUri: process.env.MONGODB_URI || 'mongodb://localhost:27017/stubstitute',
  },

  vite: {
    optimizeDeps: {
      include: ['vue-codemirror', '@codemirror/state', '@codemirror/view'],
    },
  },
})
