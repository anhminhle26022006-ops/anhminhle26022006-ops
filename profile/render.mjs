import {readFile,writeFile,mkdir} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import sharp from 'sharp'
import * as icons from 'simple-icons'
import subset from 'subset-font'
import config from './config.json' with {type:'json'}
const {username,name,role,location,about,projects,stack,links}=config
const font=await readFile('node_modules/@fontsource/jetbrains-mono/files/jetbrains-mono-latin-500-normal.woff2')
await mkdir('profile/cards',{recursive:true})
const [left,top,width]=config.crop
const pixels=await sharp('profile/'+config.photo).extract({left,top,width,height:width}).resize(40,40).greyscale().raw().toBuffer()
const mask=await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="40" height="40" viewBox="0 0 110 110"><path d="${config.mask}"/></svg>`)).ensureAlpha().raw().toBuffer()

function example(){
 const days=Array.from({length:365},(_,i)=>({
  date:new Date(Date.UTC(2025,0,i+1)).toISOString().slice(0,10),
  contributionCount:Math.floor(Math.abs(Math.sin(i*13.3)*Math.cos(i/9))*8)
 }))
 return {commits:312,prs:36,issues:12,stars:19,repos:8,languages:{'C#':42,Java:30,PHP:18,HTML:10},
 calendar:{totalContributions:days.reduce((n,d)=>n+d.contributionCount,0),
 weeks:Array.from({length:53},(_,i)=>({contributionDays:days.slice(Math.max(0,i*7-3),i*7+4)}))}}
}
let data
try {data=JSON.parse(await readFile('profile/data/github.json'))}
catch(e){if(e.code!=='ENOENT')throw e}
const sample=data?.username!==username
if(sample)data=example()
const {weeks,totalContributions}=data.calendar
const days=weeks.flatMap(w=>w.contributionDays)
let current=[],best=[]
for(const day of days){
 if(day.contributionCount)current.push(day)
 else if(day!==days.at(-1))current=[]
 if(current.length>best.length)best=current.slice()
}
const range=a=>a.length?a[0].date+' – '+a.at(-1).date:'No active days'
function percentages(sizes){
 const list=Object.entries(sizes).filter(([,s])=>s).sort((a,b)=>b[1]-a[1])
 if(list.length>6)list.push(['Other',list.splice(5).reduce((s,x)=>s+x[1],0)])
 const total=list.reduce((s,x)=>s+x[1],0)
 const parts=list.map(([label,n])=>({label,n:Math.floor(n*100/total),rest:n*100%total}))
 const extra=100-parts.reduce((s,p)=>s+p.n,0)
 for(const p of [...parts].sort((a,b)=>b.rest-a.rest).slice(0,extra))p.n++
 return parts
}
const alphabet='EHHVHHHE UHHUHHU FGGGGGF UHHHHHU VGGUGGV VGGUGGG FGGNHHF HHHVHHH E44444E 72222IC HIKOKIH GGGGGGV HLRLHHH HPLJHHH EHHHHHE UHHUGGG EHHHHJE UHHUKIH FGGE11U V444444 HHHHHHE HHHHHA4 HHHLRLH HHA4AHH HHA4444 V1248GV'.split(' ')
const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const rows=[]
const loop=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const anim=(delay=0,type='pop')=>`class="${type}" style="animation-delay:${Math.round(delay)}ms"`
for(const [mode,[bg,border,ink,muted,...q]] of Object.entries(config.themes)){
 const accent=q[4], dark=mode==='dark'
 const box=(x,y,w,h,fill,r=3,attr='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${attr}/>`
 const sq=(x,y,s,c,d,type)=>box(x,y,s,s,c,Math.min(4,s/5),d==null?'':anim(d,type))
 let chars=''
 function txt(x,y,s,size=24,color=ink,anchor='start',delay=0){
  chars+=s
  return `<text x="${x}" y="${y}" font-size="${size}" fill="${color}" text-anchor="${anchor}" ${anim(delay,'fade')}>${esc(s)}</text>`
 }
 const title=(label,w=1280,stats=false)=>loop(4,i=>sq(32+i%2*13,29+Math.floor(i/2)*13,10,q[i+1],i*80))+txt(72,51,label,27)+
 (sample&&stats?txt(w-30,50,'Sample data',19,muted,'end'):'')
 async function card(id,w,h,alt,body,url){
  const face=await subset(font,[...new Set(chars)].join(''),{targetFormat:'woff2'})
  chars=''
  const css=`@font-face{font-family:JB;src:url(data:font/woff2;base64,${face.toString('base64')}) format("woff2")}text{font-family:JB,monospace}
@media(prefers-reduced-motion:no-preference){
.pop,.fade,.tile,.drop,.line,.glow{animation:pop 12s ease-in-out infinite backwards;transform-box:fill-box;transform-origin:center}
.fade{animation-name:fade}.tile{animation-name:tile}.drop{animation-name:drop}.line{animation-name:line;transform-origin:top}.glow{animation-name:glow}
@keyframes pop{0%,84%,100%{opacity:0;transform:scale(.2)}2%{transform:scale(1.1)}4%,81%{opacity:1;transform:scale(1)}}
@keyframes fade{0%,84%,100%{opacity:0}4%,81%{opacity:1}}
@keyframes tile{0%,84%,100%{opacity:0;transform:rotateY(90deg)}5%,81%{opacity:1;transform:rotateY(0)}}
@keyframes drop{0%,84%,100%{opacity:0;transform:translateY(-36px)}4%,81%{opacity:1;transform:translateY(0)}}
@keyframes line{0%,84%,100%{transform:scaleY(0)}4%,81%{transform:scaleY(1)}}
@keyframes glow{0%,84%,100%{opacity:0}3%,12%,81%{opacity:1}8%{opacity:1;fill:${dark?'#FFFFFF':q[2]}}}
}`
  await writeFile(`profile/cards/${id}-${mode}.svg`,`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><title>${esc(alt)}</title><style>${css}</style>${box(1,1,w-2,h-2,bg,22,`stroke="${border}" stroke-width="2"`)}${body}</svg>\n`)
  if(!dark)rows.push({id,alt:(sample&&["stats","languages","streak"].includes(id)?"Sample data · ":"")+alt,url,width:w===1280?100:w===630?49:Math.floor(100/Object.keys(links).length)-1})
 }
 function icon(label,x,y,size){
  const key=label.toLowerCase().replace(/[^a-z0-9]/g,'')
  const logo=label!=="C#" && icons['si'+({java:'Openjdk',html5:'Html5',github:'Github','nodejs':'Nodedotjs'}[key]??key[0].toUpperCase()+key.slice(1))]
  const path={Email:'M2 5h20v14H2z M2 5l10 8L22 5',LinkedIn:'M3 8v13M3 3v1M9 21V8m0 6c0-8 11-8 11 0v7','SQL Server':'M3 5a9 3 0 1 0 18 0a9 3 0 1 0-18 0v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0','C#':'M10 6Q2 2 2 12T10 18M15 6l-2 12m7-12-2 12m-6-8h10m-11 4h10'}[label]??'M8 6l-6 6 6 6M16 6l6 6-6 6M14 3l-4 18'
  return `<path transform="translate(${x} ${y}) scale(${size/24})" ${logo?`fill="${accent}" d="${logo.path}"`:`fill="none" stroke="${accent}" stroke-width="2" d="${path}"`}/>`
 }

 const shades=config.portrait[mode]
 const portrait=loop(1600,i=>{
  const x=i%40,y=Math.floor(i/40)
  const level=Math.max(0,Math.min(6,Math.round((pixels[i]-38)/33)))
  return sq(32+x*9,31+y*9,7.7,mask[i*4+3]>110?shades[dark?level:6-level]:q[0],(x+y)*14)
 })
 const letters=[...name.toUpperCase()].map(l=>alphabet[l.charCodeAt(0)-65])
 const pitch=Math.min(17,790/(letters.length*6-1))
 const word=loop(letters.length*6-1,x=>loop(7,y=>{
  const on=parseInt(letters[Math.floor(x/6)]?.[y]??'0',32)&(16>>(x%6))
  const draw=(c,d,t)=>sq(432+x*pitch,109+y*pitch,pitch-2,c,d,t)
  return draw(q[Math.floor(Math.abs(Math.sin(x*47+y*83)*777)%2)],x*6+y*19)+
    (on?draw(x<24?(dark?q[2]:shades[5]):accent,450+x*24,'glow'):'')
 }))
 await card('header',1280,420,name+' · '+role+' · '+location,portrait+word+
 txt(433,74,'@'+username,23,muted)+txt(433,290,role,Math.min(34,Math.floor(1320/role.length)),ink,'start',850)+
 sq(435,326,17,q[3],930)+txt(466,344,location,25,muted,'start',990))
 await card('about',1280,96+about.length*56,'About — '+about.map(a=>a.join(' · ')).join(', '),
 title('git log --graph')+about.map(([msg,date],i)=>{
  const y=106+i*56,d=i*350,hash=createHash('sha1').update(msg).digest('hex').slice(0,7)
  return (i?box(42,y-64,4,56,q[2],1,anim(d-250,'line')):'')+sq(34,y-18,20,i?q[2]:accent,d)+
  txt(78,y,hash,23,accent,'start',d)+(i?'':txt(202,y,'(HEAD -> main)',22,accent))+
  txt(i?202:408,y,msg,Math.min(23,(i?1400:1040)/msg.length),ink,'start',d)+txt(1244,y,date,21,muted,'end',d)
 }).join(''))
 await card('stack',1280,100+Math.ceil(stack.length/8)*154,'Stack — '+stack.join(', '),title('Stack')+stack.map((label,i)=>{
  const x=34+i%8*153,y=80+Math.floor(i/8)*154
  return `<g ${anim(i*96,'tile')}>`+box(x,y,140,140,q[0],12)+icon(label,x+44,y+23,52)+txt(x+70,y+113,label,19,ink,'middle',i*96)+'</g>'
 }).join(''))
 const values=[data.commits,data.prs,data.issues,data.stars,data.repos]
 const labels=['Commits','PRs','Issues','Stars','Repos']
 await card('stats',630,390,'GitHub activity — '+labels.map((l,i)=>l+' '+values[i]).join(', '),
 title('GitHub activity',630,true)+values.map((n,i)=>{
  const h=Math.ceil(10*Math.log1p(n)/Math.log1p(Math.max(1,...values))),x=83+i*116
  return loop(10,j=>loop(4,k=>sq(x-36+k*19,307-j*20,16,j<h?q[Math.ceil(4*(j+1)/h)]:q[0],i*110+j*80+k*15,'drop')))+
  txt(x,295-h*20,n,24,ink,'middle',i*110+h*80)+txt(x,357,labels[i],20,muted,'middle')
 }).join(''))
 const parts=percentages(data.languages),colors=[accent,q[2],muted,q[1],ink,q[3]]
 const cells=parts.flatMap((p,i)=>Array(p.n).fill(colors[i]))
 await card('languages',630,390,'Language bytes — '+parts.map(p=>p.label+' '+p.n+'%').join(', '),
 title('Languages',630,true)+loop(100,i=>sq(33+i%10*28,84+Math.floor(i/10)*28,24,cells[i]??q[0],i*14))+
 (parts.length?parts.map(({label,n},i)=>{
  const y=112+i*46
  return sq(341,y-17,17,colors[i],i*180)+txt(372,y,label,Math.min(21,245/label.length),ink,'start',i*180)+txt(600,y,n+'%',20,muted,'end',i*180)
 }).join(''):txt(338,220,'No language data',20,muted)))
 const step=Math.min(16,855/weeks.length)
 let month=''
 const graph=weeks.map(({contributionDays:a},i)=>{
  const x=32+i*step,m=new Date(a[0].date).toLocaleString('en-US',{month:'short',timeZone:'UTC'})
  const label=m!==month&&i<weeks.length-2&&(i===0||i>2)?txt(x,108,m,17,muted):''
  month=m
  return label+a.map(day=>{
   const y=125+new Date(day.date).getUTCDay()*step,j=best.indexOf(day)
   const level=['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(day.contributionLevel)
   return sq(x,y,step-2,q[level<0?Math.ceil(day.contributionCount/2):level],i*12+y)+
    (j<0?'':sq(x,y,step-2,accent,880+j*950/best.length,'glow'))
  }).join('')
 }).join('')
 await card('streak',1280,305,`${totalContributions} contributions, current streak ${current.length}, longest streak ${best.length}`,
 title('Contribution streak',1280,true)+graph+txt(32,275,range(days),19,muted)+
 loop(5,i=>sq(775+i*21,260,16,q[i],i*80))+
 [days,current,best].map((a,i)=>txt(920,95+i*73,[totalContributions,current.length,best.length][i],27,accent)+
 txt(1028,95+i*73,['Contributions','Current streak','Longest streak'][i],21)+txt(920,122+i*73,range(a),18,muted)).join(''))
 await card('projects',1280,82,'Selected projects',title('Selected projects')+loop(19,i=>sq(819+i*23,32,17,q[i%5],i*70)))
 for(const [i,p] of projects.entries()){
  const lines=['']
  for(const word of p.description.split(' ')){
   if(lines.at(-1).length+word.length>42)lines.push('')
   lines[lines.length-1]=(lines.at(-1)+' '+word).trim()
  }
  await card('project-'+i,630,245,p.name+' — '+p.description+' '+p.language,
   loop(4,j=>sq(30+j%2*12,33+Math.floor(j/2)*12,10,q[j+1],j*145))+
   txt(68,54,p.name,Math.min(26,877/p.name.length))+
   lines.map((s,j)=>txt(30,102+j*30,s,22,muted,'start',300+j*180)).join('')+
   sq(31,194,15,accent,805)+txt(58,209,p.language,21,ink,'start',805)+
   txt(600,209,p.tags.map(t=>'#'+t).join('  '),19,accent,'end',990),p.url)
 }
 for(const [label,url] of Object.entries(links)){
  await card(label.toLowerCase(),295,92,label+(url?'':' (link pending)'),`<g ${anim(100,'tile')}>${icon(label,28,29,34)}</g>`+
   txt(82,55,label,25)+loop(3,j=>sq(238+j*11,41,8,q[j+1],450+j*150)),url)
 }
 await card('footer',1280,100,'git push origin main — Everything up-to-date',
 txt(32,59,'$ git push origin main',24)+loop(26,i=>sq(388+20*i,42,16,q[1+Math.floor(i/7)],i*52))+
 txt(1245,59,'Everything up-to-date',24,accent,'end',1550))
}
const pictures=rows.map(({id,width,alt,url})=>{
 const path='profile/cards/'+id
 const img=`<picture><source media="(prefers-color-scheme: dark)" srcset="${path}-dark.svg"><img width="${width}%" alt="${esc(alt)}" src="${path}-light.svg"></picture>`
 return url?`<a href="${esc(url)}">${img}</a>`:img
})
let readme=''
for(let i=0;i<rows.length;){
 const count=Math.floor(100/rows[i].width)
 readme+='<p align="center">\n'+pictures.slice(i,i+count).join('\n')+'\n</p>\n\n'
 i+=count
}
await writeFile('README.md',readme.trimEnd()+'\n')
