import {XMLValidator} from 'fast-xml-parser'
import {readFile,readdir} from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const readme=await readFile('README.md','utf8')
const files=(await readdir('profile/cards')).filter(f=>f.endsWith('.svg'))
assert.equal(files.length,2*(readme.match(/<picture>/g)??[]).length)
for(const file of files){
 const svg=await readFile('profile/cards/'+file,'utf8')
 assert.ok(readme.includes('profile/cards/'+file),file)
 assert.equal(XMLValidator.validate(svg),true,file)
 assert.match(svg,/data:font\/woff2;base64,/)
 assert.match(svg,/prefers-reduced-motion:no-preference/)
 assert.doesNotMatch(svg,/NaN|undefined|<script|href=/)
 await sharp(Buffer.from(svg)).png().toBuffer()
}
console.log(files.length+' SVGs validated and rasterized')
