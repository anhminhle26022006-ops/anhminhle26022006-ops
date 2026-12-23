import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
createServer(async(req,res)=>{
 try{
  if(/^\/profile\/cards\/[a-z0-9-]+\.svg$/.test(req.url)){
   const svg=await readFile('.'+req.url)
   res.writeHead(200,{'Content-Type':'image/svg+xml'})
   return res.end(svg)
  }
  const markup=(await readFile('README.md','utf8')).replace(/<source[^>]+>/g,'')
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.end(`<!doctype html><meta name="viewport" content="width=device-width"><title>Minh Anh · GitHub preview</title>
  <style>body{margin:0;background:#ddd;font:14px system-ui}section{padding:25px 10px}main{max-width:830px;margin:auto}img{vertical-align:middle}p{margin:0 0 16px}section:first-child{background:white}section:last-child{background:#0d1117;color:white}a{color:inherit}</style>
  <section id="light"><main><h3>Light · <a href="#dark">View dark ↓</a></h3>${markup}</main></section>
  <section id="dark"><main><h3>Dark · <a href="#light">View light ↑</a></h3>${markup.replaceAll('-light.svg','-dark.svg')}</main></section>`)
 }catch{res.writeHead(404).end()}
}).listen(4198,'127.0.0.1',()=>console.log('http://127.0.0.1:4198/'))

