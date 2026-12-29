import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname, relative, isAbsolute } from 'node:path'
import { build } from 'esbuild'
import { root, readContent } from './content.mjs'

async function compile(entry, raw) {
  const result = await build({
    plugins: [
      {
        name: 'local-runtime-only',
        setup(builder) {
          builder.onResolve({ filter: /.*/ }, ({ path, importer }) => {
            const abs = resolve(importer ? dirname(importer) : root, path)
            const local = relative(root, abs)
            if (isAbsolute(local) || local.startsWith('..') || !abs.endsWith('.js'))
              throw Error('Only project JS can enter the offline build: ' + path)
            return { path: abs, namespace: 'game' }
          })
          builder.onLoad({ filter: /.*/, namespace: 'game' }, (args) => ({
            contents: readFileSync(args.path, 'utf8'),
            loader: 'js',
          }))
        },
      },
    ],
    absWorkingDir: root,
    entryPoints: [entry],
    bundle: true,
    write: false,
    format: 'iife',
    charset: 'utf8',
    minify: true,
    target: 'es2022',
    legalComments: 'none',
    define: {
      __CONTENT__: JSON.stringify(raw),
      __VERSION__: JSON.stringify(
        JSON.parse(readFileSync(resolve(root, 'package.json'), 'utf8')).version
      ),
    },
  })
  const code = result.outputFiles[0].text.replace(/<\/script/gi, '<\\/script')
  return code
}
export async function bundle(raw = readContent(), out = 'dist') {
  const [code, scaleCode] = await Promise.all([compile('src/main.js', raw), compile('src/scale.js', raw)])
  const scale = readFileSync(resolve(root, 'src/scale.html'), 'utf8')
    .replaceAll('\r\n', '\n')
    .replace('<!--CODE-->', () => '<script>' + scaleCode + '</script>')
  const html = readFileSync(resolve(root, 'src/page.html'), 'utf8')
    .replaceAll('\r\n', '\n')
    .replace(
      '<!--STYLE-->',
      () =>
        '<style>' +
        ['src/style.css', 'src/ui/shop.css', 'src/ui/editor.css']
          .map((file) => readFileSync(resolve(root, file), 'utf8').replaceAll('\r\n', '\n'))
          .join('\n') +
        '</style>'
    )
    .replace('<!--CODE-->', () => '<script>' + code + '</script>')
  mkdirSync(resolve(root, out), { recursive: true })
  writeFileSync(resolve(root, out, 'index.html'), html)
  console.log(out + '/index.html · ' + (Buffer.byteLength(html) / 1048576).toFixed(2) + ' MiB · offline')
  writeFileSync(resolve(root, out, 'scale.html'), scale)
  console.log(out + '/scale.html · ' + Math.round(Buffer.byteLength(scale) / 1024) + ' KiB · offline')
  return html
}
if (process.argv[1] === resolve(root, 'tools/build.mjs')) await bundle()
