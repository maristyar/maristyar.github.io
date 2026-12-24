// Keep originals as zoom targets. Only use lossless copies with a smaller payload.
const fs=require('fs'),sharp=require('sharp');
(async()=>{
let old=0,saved=0,count=0;
for(const d of fs.readdirSync('artikel')){
 const root='artikel/'+d+'/',file=root+'index.html';
 if(!fs.existsSync(file))continue;
 let html=fs.readFileSync(file,'utf8');
 for(const [,name] of html.matchAll(/<img [^>]*?src="([^"/]+\.png)"/g)){
  const src=root+name, webp=name.replace(/\.png$/,'.webp');
  const bytes=fs.statSync(src).size;
  const buffer=await sharp(src).webp({lossless:true,effort:5}).toBuffer();
  old+=bytes;
  if(buffer.length>bytes*.96)continue;
  const decode=input=>sharp(input).ensureAlpha().raw().toBuffer();
  if(!(await decode(src)).equals(await decode(buffer)))continue;
  saved+=bytes-buffer.length;count++;
  fs.writeFileSync(root+webp,buffer);
  html=html.replace('src="'+name+'"','src="'+webp+'"');
 }
 fs.writeFileSync(file,html);
}
console.log({old,saved,count});
})();
