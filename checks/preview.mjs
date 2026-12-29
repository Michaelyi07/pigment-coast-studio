import {readFile,writeFile} from 'node:fs/promises'
const read=name=>readFile(new URL('../reference/'+name,import.meta.url),'utf8')
const css=await read('ui.css')
let page=await read('index.html')
page=page.replace('<link rel="stylesheet" href="ui.css">',()=>'<style>'+css+'</style>')
for(const name of ['symbols.js','plane.js','app.js']){
 const source=await read(name)
 page=page.replace('<script src="'+name+'"></script>',()=>'<script>'+source+'</script>')
}
const image=await readFile(new URL('../reference/cala.png',import.meta.url))
page=page.replace('src="cala.png"','src="data:image/png;base64,'+image.toString('base64')+'"')
await writeFile(process.argv[2]||'preview.html',page,{flag:'wx'})
