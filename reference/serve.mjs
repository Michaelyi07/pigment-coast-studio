import http from 'node:http'
import {readFile} from 'node:fs/promises'
const types={html:'text/html; charset=utf-8',js:'text/javascript; charset=utf-8',css:'text/css; charset=utf-8',png:'image/png'}
const allowed=['index.html','plane.js','app.js','ui.css','symbols.js','cala.png']
const server=http.createServer(async (req,res)=>{
  const name=req.url==='/'?'index.html':req.url.slice(1)
  if(!allowed.includes(name)||req.method!=='GET'){res.writeHead(404);res.end();return}
  try {
    const bytes=await readFile(new URL(name,import.meta.url))
    res.writeHead(200,{'Content-Type':types[name.split('.').pop()],'Cache-Control':'no-store'})
    res.end(bytes)
  }catch{res.writeHead(404);res.end()}
})
server.listen(0,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'))

if (!process.stdin.isTTY) {
  process.stdin.on('data',chunk=>{
    if (chunk.toString().trim()==='close') {
      server.close(()=>process.exit(0))
    }
  })
}
