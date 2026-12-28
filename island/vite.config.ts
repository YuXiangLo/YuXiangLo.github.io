import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { resumeHtml } from './src/resume';

/** Old addresses of the previous site, and where they should lead now. */
const MOVED: Record<string, string> = { about: '../resume/', projects: '../resume/#projects', contact: '../resume/', game: '../?go=arcade' };
const redirect = (to: string) => `<!doctype html><html lang="en"><meta charset="utf-8"><title>Yu Xiang Luo</title><meta http-equiv="refresh" content="0; url=${to}"><p>This page has moved. <a href="${to}">Continue</a></p></html>`;

const pages = (): Plugin => ({
  name: 'static-pages',
  transformIndexHtml: (html) => html.replace('<!--resume-->', resumeHtml),
  generateBundle() { for (const [name, to] of Object.entries(MOVED)) this.emitFile({ type: 'asset', fileName: `${name}/index.html`, source: redirect(to) }); },
});

export default defineConfig({
  base: './', // works at the root and in a folder such as /island-test/
  cacheDir: '.cache/vite',
  // Three's font loader fetches this library from a CDN. Bundle it, so the island does not depend on another site.
  resolve: { alias: [{ find: /^https:\/\/cdn\.jsdelivr\.net\/npm\/opentype\.js@.*$/, replacement: 'opentype.js' }] },
  plugins: [react(), pages()],
  build: { rollupOptions: { input: ['index.html', 'resume/index.html'] }, chunkSizeWarningLimit: 4000 },
});
