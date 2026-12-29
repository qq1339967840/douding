import {createServer} from 'node:http'
import {bundle} from './build.mjs'
const port=Number(process.env.PORT||4173)
createServer(async (req,res)=>{
  if(req.url!=='/' && req.url!=='/index.html'){res.writeHead(404);return res.end()}
  try{
    const page=await bundle()
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store'})
    res.end(page)
  } catch(error) {
    console.error(error)
    res.writeHead(500,{'Content-Type':'text/plain; charset=utf-8'})
    res.end(String(error))
  }
}).listen(port,'127.0.0.1',()=>console.log('http://127.0.0.1:'+port+'  修改后刷新浏览器即可。'))
