import { defineConfig } from 'vite';
export default defineConfig({base:'/Pok/',build:{outDir:'dist/client',target:'es2022',chunkSizeWarningLimit:1600},worker:{format:'es'}});
