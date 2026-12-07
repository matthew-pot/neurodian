// Packs the translated texts of the interface into main.js, between the <text> markers (2.9.2).
// Usage: node tools/pack-text.js
// The texts are in tools/text/<name>.json, one file per table of main.js, one line per language:
//   {"en":{key:text,…},
//   "ja":{…},
//   …}
// main.js holds them compressed with Brotli (base64) in ND_TEXT, unpacked when the plugin loads, and each table is
// taken from it where it was written before (const aiTextRef=ND_TEXT.aiTextRef;). Edit a text in tools/text, then run
// this. main.js has to stay under 5 MB, the largest file Obsidian Sync Standard syncs.
'use strict';
const fs=require('fs'),path=require('path'),{pack}=require('./embed-braille.js');
const MAIN=path.join(__dirname,'..','main.js'),DIR=path.join(__dirname,'text');
const START='// <text> written by tools/pack-text.js from tools/text/: the translated texts of the interface, compressed\n';
const END='// </text>\n';
function read(){
  const all={};
  for(const f of fs.readdirSync(DIR).filter(f=>f.endsWith('.json')).sort()){
    const name=f.slice(0,-5),v=JSON.parse(fs.readFileSync(path.join(DIR,f),'utf8'));
    if(!/^[A-Za-z_$][\w$]*$/.test(name))throw new Error(f+': not a name');
    if(!v||typeof v!=='object'||Array.isArray(v))throw new Error(f+': not an object of languages');
    for(const [lang,t] of Object.entries(v))if(!t||typeof t!=='object')throw new Error(f+': '+lang+' is not an object');
    all[name]=v;
  }
  return all;
}
// One line per language, so that a change shows as the line of its language.
function format(v){return '{'+Object.entries(v).map(([k,t])=>JSON.stringify(k)+':'+JSON.stringify(t)).join(',\n')+'}\n';}
function main(){
  const all=read();
  let src=fs.readFileSync(MAIN,'utf8');
  for(const name of Object.keys(all))if(!src.includes('ND_TEXT.'+name+')')&&!src.includes('ND_TEXT.'+name+';'))throw new Error(name+' is not used in main.js');
  const blob=pack(Buffer.from(JSON.stringify(all)));
  const block=START+"const ND_TEXT=JSON.parse(require('zlib').brotliDecompressSync(Buffer.from('"+blob+"','base64')).toString('utf8'));\n"+END;
  const a=src.indexOf(START.slice(0,30)),b=src.indexOf(END);
  if(a<0||b<a)throw new Error('the text markers were not found in main.js');
  src=src.slice(0,a)+block+src.slice(b+END.length);
  fs.writeFileSync(MAIN,src);
  console.log(Object.keys(all).length+' tables, '+Math.round(blob.length/1024)+' KB in main.js');
}
module.exports={read,format};
if(require.main===module){try{main();}catch(e){console.error(e.message);process.exit(1);}}
