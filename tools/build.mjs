import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { resolve, dirname, relative, isAbsolute } from 'node:path'
import { build } from 'esbuild'
import { root,readContent } from './content.mjs'

export async function bundle(){
  const raw=readContent()
  const result=await build({
    plugins:[{
      name:'local-runtime-only',
      setup(builder){
        builder.onResolve({filter:/.*/},({path,importer})=>{
          const abs=resolve(importer?dirname(importer):root,path)
          const local=relative(root,abs)
          if(isAbsolute(local)||local.startsWith('..')||!abs.endsWith('.js')) throw Error('Only project JS can enter the offline build: '+path)
          return {path:abs,namespace:'game'}
        })
        builder.onLoad({filter:/.*/,namespace:'game'},args=>({contents:readFileSync(args.path,'utf8'),loader:'js'}))
      }
    }],
    absWorkingDir:root,entryPoints:['src/main.js'],bundle:true,write:false,format:'iife',
    charset:'utf8',minify:true,target:'es2022',legalComments:'none',
    define:{__CONTENT__:JSON.stringify(raw),__VERSION__:JSON.stringify(JSON.parse(readFileSync(resolve(root,'package.json'),'utf8')).version)}
  })
  const code=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script')
  const html=readFileSync(resolve(root,'src/page.html'),'utf8')
    .replace('<!--STYLE-->',()=>'<style>'+readFileSync(resolve(root,'src/style.css'),'utf8')+'</style>')
    .replace('<!--CODE-->',()=>'<script>'+code+'</script>')
  mkdirSync(resolve(root,'dist'),{recursive:true})
  writeFileSync(resolve(root,'dist/index.html'),html)
  console.log('dist/index.html · '+(Buffer.byteLength(html)/1048576).toFixed(2)+' MiB · offline')
  return html
}
if(process.argv[1]===resolve(root,'tools/build.mjs'))await bundle()
