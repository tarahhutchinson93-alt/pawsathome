/** Packs the whole game into dist/index.html, for places that only accept one file (such as a Claude artifact). */
import { build } from 'esbuild';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const root = (path) => fileURLToPath(new URL('../' + path, import.meta.url));

const recordings = (await readFile(root('assets/audio/animal-voices.mp3'))).toString('base64');

/** Swaps the network request for the recordings with the bytes themselves. */
const inlineRecordings = {
  name: 'inline-recordings',
  setup(pluginBuild) {
    pluginBuild.onLoad({ filter: /recorded-voices\.js$/ }, async ({ path }) => {
      const source = await readFile(path, 'utf8');
      const request = 'await fetch(RECORDINGS_URL)';
      if (!source.includes(request)) throw new Error('recorded-voices.js no longer fetches RECORDINGS_URL');
      const bytes = `new Response(Uint8Array.from(atob(${JSON.stringify(recordings)}), (c) => c.charCodeAt(0)))`;
      return { contents: source.replace(request, bytes).replace(/new URL\([^)]*import\.meta\.url\)/, "''") };
    });
  },
};

const script = await build({
  entryPoints: [root('src/main.js')],
  bundle: true,
  format: 'iife',
  write: false,
  charset: 'utf8',
  alias: { three: root('vendor/three.module.min.js') },
  plugins: [inlineRecordings],
});
const styles = await build({ entryPoints: [root('styles/main.css')], bundle: true, write: false });

const page = (await readFile(root('index.html'), 'utf8'))
  .replace(
    /<link rel="stylesheet" href="styles\/main\.css"\s*\/?>/,
    () => `<style>${styles.outputFiles[0].text}</style>`,
  )
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, '')
  .replace(/<script type="module" src="src\/main\.js"><\/script>/, '')
  .replace(
    '</body>',
    () => `<script>${script.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></body>`,
  );

await mkdir(root('dist'), { recursive: true });
await writeFile(root('dist/index.html'), page);
console.log(`dist/index.html, ${(page.length / 1e6).toFixed(1)} MB`);
