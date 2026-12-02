/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' + HashRouter: the built site works from any folder or host (Netlify, GitHub Pages, a USB stick).
export default defineConfig({ base: './', plugins: [react()], test: { environment: 'node' } });
