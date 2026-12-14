const fs=require('node:fs'),vm=require('node:vm');
if(fs.existsSync('.env'))process.loadEnvFile('.env')
const url=process.env.SUPABASE_URL||'',key=process.env.SUPABASE_PUBLISHABLE_KEY||''
if((key||url)&&(!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(url)||!/^sb_publishable_[\w-]+$/.test(key)))throw Error('Cần URL Supabase và publishable key hợp lệ')
fs.writeFileSync('dist/config.js','window.cloudConfig='+JSON.stringify({url,key})+';\n')
const html=fs.readFileSync('dist/index.html','utf8')
for(const [,file] of html.matchAll(/(?:src|href)="([^"]+)"/g)){
 const body=fs.readFileSync('dist/'+file,'utf8')
 if(file.endsWith('.js'))new vm.Script(body,{filename:file})
}
console.log('dist ready',url?'Supabase configured':'offline')
