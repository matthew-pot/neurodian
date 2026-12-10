// Builds the reference collection of Enter a formula… (2.8.0) into main.js, between the <references> markers:
// theorems, laws, formulas and constants with their names in Japanese and English and a short description in each.
// Usage: node tools/build-references.js
// The entries are in tools/references/*.js, one file per part of the source tables. Each entry:
//   {id, f: field, ja: [names], en: [names], tex, dja: description in Japanese, den: in English, same?: Wikidata ID}
// The first name is the one shown. same: the entry is a formula of the collection checked with numbers
// (tools/build-formulas.js); it then gives that formula its names and description instead of being listed twice.
// The part fx (2.26.8) describes the formulas checked with numbers that no other part describes: every entry has same.
// An entry whose first English name is already in an earlier part is merged into it (its names are added).
// The parts c1–c8 come from the user's CSV (natural-science-formulas.csv, 1,247 rows): a row that names an entry already
// there is {row, aliasOf: id, ja: [names]}, and only adds its names; every other row is an entry as above.
'use strict';
const fs=require('fs'),path=require('path'),Module=require('module'),{pack}=require('./embed-braille.js');
const MAIN=path.join(__dirname,'..','main.js');
const PARTS=['g1','g2','st','el','ar','sc','ad','c1','c2','c3','c4','c5','c6','c7','c8','fx'];
const FIELDS=new Set(['math','logic','stats','cs','physics','chem','bio','earth','econ','eng']);
function engine(){
  const load=Module._load;
  class Stub{}
  Module._load=function(req,...a){return req==='obsidian'?new Proxy({},{get:(t,k)=>k==='normalizePath'?(s=>s):k==='getLanguage'?(()=>'en'):Stub}):load.call(this,req,...a);};
  try{return require(MAIN).mathInternals;}finally{Module._load=load;}
}
const fold=s=>String(s).normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu,'');
function main(){
  const M=engine(),known=new Set(M.M_FORMULAS.map(f=>f.id)),ids=new Set(),byName=new Map(),byId=new Map(),out=[],merged=[];
  let total=0,aliases=0,joined=0;
  // The rows of the CSV were not compared with the formulas checked with numbers: one with the same first name joins it.
  const formulaByName=new Map();
  for(const f of M.M_FORMULAS)for(const l of ['ja','en'])if(f.names[l]?.[0])formulaByName.set(l+fold(f.names[l][0]),f.id);
  for(const part of PARTS){
    const file=path.join(__dirname,'references',part+'.js');
    const list=require(file);
    for(const e of list){
      total++;
      if(e.aliasOf){
        const r=byId.get(e.aliasOf);
        if(!r)throw new Error(part+' row '+e.row+': '+e.aliasOf+' is not an entry');
        if(!Array.isArray(e.ja)||!e.ja.length)throw new Error(part+' row '+e.row+': no name');
        r.names.ja=[...new Set([...r.names.ja,...e.ja])];aliases++;
        continue;
      }
      const where=part+': '+e.id;
      if(ids.has(e.id))throw new Error(where+': the id is used twice');
      ids.add(e.id);
      if(!FIELDS.has(e.f))throw new Error(where+': unknown field '+e.f);
      for(const k of ['ja','en'])if(!Array.isArray(e[k])||!e[k].length||e[k].some(n=>typeof n!=='string'||!n.trim()))throw new Error(where+': no '+k+' name');
      for(const k of ['tex','dja','den'])if(typeof e[k]!=='string'||!e[k].trim())throw new Error(where+': no '+k);
      if(/\$/.test(e.tex+e.dja+e.den))throw new Error(where+': $ in the formula or a description');
      if(!M.mTexSafe(e.tex))throw new Error(where+': the brackets of the formula do not balance');
      if(/\\(oiint|unicode|require)\b/.test(e.tex))throw new Error(where+': a command MathJax does not draw');
      if(!e.same && /^c\d/.test(part)){const q=formulaByName.get('ja'+fold(e.ja[0]))||formulaByName.get('en'+fold(e.en[0]));if(q){e.same=q;joined++;}}
      if(e.same && !known.has(e.same))throw new Error(where+': '+e.same+' is not in the collection');
      const key=fold(e.en[0]),earlier=byName.get(key);
      if(earlier){
        for(const k of ['ja','en'])earlier.names[k]=[...new Set([...earlier.names[k],...e[k]])];
        merged.push(e.id+' → '+earlier.id);byId.set(e.id,earlier);continue;
      }
      const r={id:e.id,field:e.f,tex:e.tex.trim(),names:{ja:[...new Set(e.ja)],en:[...new Set(e.en)]},desc:{ja:e.dja.trim(),en:e.den.trim()}};
      if(e.same)r.same=e.same;
      byName.set(key,r);byId.set(e.id,r);out.push(r);
    }
  }
  // Every reference must be found by its own first name, in both languages.
  const block='// <references> written by tools/build-references.js on '+new Date().toISOString().slice(0,10)+' from tools/references/\n'
    // Compressed with Brotli (2.9.1), and unpacked by mRefs() the first time Enter a formula… needs it (2.9.2): main.js has to stay under 5 MB, the largest file Obsidian Sync Standard syncs.
    +"const M_REFS_PACKED='"+pack(Buffer.from(JSON.stringify(out)))+"';\n"
    +'// </references>\n';
  let src=fs.readFileSync(MAIN,'utf8');
  const a=src.search(/\/\/ <references>[^\n]*\n/),b=src.indexOf('// </references>\n');
  if(a<0||b<a)throw new Error('the references markers were not found in main.js');
  src=src.slice(0,a)+block+src.slice(b+'// </references>\n'.length);
  fs.writeFileSync(MAIN,src);
  console.log(total+' entries read ('+aliases+' only add names), '+out.length+' written ('+merged.length+' merged: '+merged.join(', ')+'), '
    +out.filter(r=>r.same).length+' joined to formulas checked with numbers ('+joined+' of the CSV by name), '+Math.round(block.length/1024)+' KB');
}
try{main();}catch(e){console.error(e.message);process.exit(1);}
