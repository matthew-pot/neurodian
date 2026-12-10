// Builds the substances of Enter a formula… (2.27.0) into main.js, between the <compounds> markers: ions, inorganic
// substances and organic compounds, each a formula with its names.
//   node tools/build-compounds.js           checks the lists and writes main.js (no network)
//   node tools/build-compounds.js --fetch   first asks PubChem and Wikidata for what is not yet in the cache files
//
// The lists are tools/compounds/{ions,inorganic,organic}.txt, one substance per line:
//   formula | English names; … | Japanese names; … [| cid NNN] [| unverified: reason]
// Nothing is written unless every line passes:
//   1. the plugin's own reader (mParseSpecies) reads the formula;
//   2. PubChem (public domain) knows one of the English names, or the compound "cid NNN" names, and its molecular
//      formula has the same atoms and the same charge as ours;
//   3. the molar mass the plugin computes is PubChem's molecular weight (within 0.05 %, or within the digits PubChem
//      gives: it rounds lithium and lead compounds to fewer);
//   4. where Wikidata's item of that PubChem compound has a chemical formula (P274), its atoms are ours too.
// A line PubChem cannot confirm must say so ("unverified: reason"), and is listed at the end of the run.
// English names are written in the lists after PubChem and IUPAC usage; Japanese names are written in the lists after
// the nomenclature of the Chemical Society of Japan and are never taken from Wikidata or Wikipedia. The names in the
// other interface languages are Wikidata's labels (CC0) of the item with that PubChem CID; English when there is none.
'use strict';
const fs=require('fs'),path=require('path'),Module=require('module'),{pack}=require('./embed-braille.js');
const MAIN=path.join(__dirname,'..','main.js'),DIR=path.join(__dirname,'compounds');
const PUBCHEM=path.join(DIR,'pubchem.json'),WIKIDATA=path.join(DIR,'wikidata.json');
const AGENT={'User-Agent':'NeurodianBuild/1.0 (build script)'};
const KINDS=[['ions','i'],['inorganic','n'],['organic','o']];
// The interface languages other than English and Japanese, and Wikidata's codes for them.
const LANGS={de:['de'],es:['es'],fr:['fr'],id:['id'],it:['it'],ko:['ko'],'pt-BR':['pt-br','pt'],ru:['ru'],tr:['tr'],uk:['uk'],vi:['vi'],'zh-CN':['zh-hans','zh-cn','zh'],'zh-TW':['zh-hant','zh-tw','zh']};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const json=f=>fs.existsSync(f)?JSON.parse(fs.readFileSync(f,'utf8')):{};
const save=(f,v)=>fs.writeFileSync(f,JSON.stringify(Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)),null,1)+'\n');

function read(){
  const out=[];
  for(const [name,kind] of KINDS){
    const lines=fs.readFileSync(path.join(DIR,name+'.txt'),'utf8').split('\n');
    lines.forEach((line,i)=>{
      if(!line.trim()||line.startsWith('#'))return;
      const at=name+'.txt:'+(i+1),parts=line.split('|').map(x=>x.trim());
      if(parts.length<3)throw new Error(at+': formula | English names | Japanese names');
      const [shown,en,ja,...more]=parts,e={at,kind,shown,en:en.split(';').map(x=>x.trim()).filter(Boolean),ja:ja.split(';').map(x=>x.trim()).filter(Boolean)};
      if(!e.en.length||!e.ja.length)throw new Error(at+': a name is missing');
      for(const m of more){
        let x;
        if((x=/^cid\s+(\d+)$/.exec(m)))e.cid=Number(x[1]);
        else if((x=/^unverified:\s*(.+)$/.exec(m)))e.unverified=x[1];
        else throw new Error(at+': not understood: '+m);
      }
      // Bonds are drawn, not typed: CH2=CH2 is typed CH2CH2 in the chemistry field (= would read as an arrow).
      e.f=shown.replace(/[=≡]/g,'');
      out.push(e);
    });
  }
  return out;
}
function engine(){
  const load=Module._load;
  class Stub{}
  Module._load=function(req,...a){return req==='obsidian'?new Proxy({},{get:(t,k)=>k==='normalizePath'?(s=>s):k==='getLanguage'?(()=>'en'):Stub}):load.call(this,req,...a);};
  try{return require(MAIN).mathInternals;}finally{Module._load=load;}
}
const atomsKey=m=>[...m].filter(([,v])=>v).sort(([a],[b])=>a<b?-1:1).map(([k,v])=>k+v).join(' ');
// PubChem's and Wikidata's formulas: Hill order, a charge at the end (O4S-2), subscript digits, dots between parts.
function foreignAtoms(M,formula){
  let s=String(formula).replace(/[₀-₉]/g,ch=>String(ch.charCodeAt(0)-0x2080)).replace(/[⁺⁻⁰¹²³⁴-⁹]+$/,'').replace(/[+-]\d*$/,'').replace(/\s+/g,'');
  const total=new Map();
  for(const part of s.split(/[.·*]/)){
    const m=/^(\d+)?(.+)$/.exec(part);if(!m)continue;
    for(const [k,v] of M.mParseFormula(m[2]))total.set(k,(total.get(k)||0)+v*(m[1]?Number(m[1]):1));
  }
  return total;
}

async function fetchPubchem(entries){
  const cache=json(PUBCHEM);
  const props='property/MolecularFormula,MolecularWeight,Charge,IUPACName,Title/JSON';
  const get=async url=>{
    for(let i=0;i<5;i++){
      const r=await fetch(url,{headers:AGENT});
      if(r.status===404)return [];
      if(r.status===503||r.status===429){await sleep(3000*(i+1));continue;}
      if(!r.ok)throw new Error('PubChem: HTTP '+r.status+' for '+url);
      return ((await r.json()).PropertyTable?.Properties||[]).map(p=>({cid:p.CID,formula:p.MolecularFormula,weight:Number(p.MolecularWeight),charge:Number(p.Charge)||0,iupac:p.IUPACName||'',title:p.Title||''}));
    }
    throw new Error('PubChem: no answer for '+url);
  };
  let n=0;
  for(const e of entries){
    const keys=e.cid?['cid:'+e.cid]:e.en.map(x=>'name:'+x.toLowerCase());
    for(const k of keys){
      if(k in cache)continue;
      const url='https://pubchem.ncbi.nlm.nih.gov/rest/pug/compound/'+(k.startsWith('cid:')?'cid/'+k.slice(4):'name/'+encodeURIComponent(k.slice(5)))+'/'+props;
      cache[k]=(await get(url)).slice(0,5);
      if(++n%25===0){save(PUBCHEM,cache);console.log('PubChem: '+n+' asked');}
      await sleep(260);
    }
  }
  save(PUBCHEM,cache);
  console.log('PubChem: '+n+' asked, '+Object.keys(cache).length+' in the cache');
}
async function fetchWikidata(cids){
  const cache=json(WIKIDATA),codes=[...new Set(Object.values(LANGS).flat())];
  const todo=cids.filter(c=>!(c in cache));
  for(let i=0;i<todo.length;i+=80){
    const part=todo.slice(i,i+80);
    const q='SELECT ?cid ?item ?formula ?lang ?label WHERE { VALUES ?cid { '+part.map(c=>'"'+c+'"').join(' ')+' } ?item wdt:P662 ?cid . OPTIONAL { ?item wdt:P274 ?formula } OPTIONAL { ?item rdfs:label ?label . BIND(LANG(?label) AS ?lang) FILTER(?lang IN ('+codes.map(c=>'"'+c+'"').join(',')+')) } }';
    const r=await fetch('https://query.wikidata.org/sparql',{method:'POST',headers:{...AGENT,Accept:'application/sparql-results+json','Content-Type':'application/x-www-form-urlencoded'},body:'query='+encodeURIComponent(q)});
    if(!r.ok)throw new Error('Wikidata: HTTP '+r.status);
    for(const c of part)cache[c]={items:{}};
    for(const b of (await r.json()).results.bindings){
      const it=cache[b.cid.value].items[b.item.value.replace(/^.*\//,'')]??={formula:'',labels:{}};
      if(b.formula)it.formula=b.formula.value;
      if(b.lang)it.labels[b.lang.value]=b.label.value;
    }
    save(WIKIDATA,cache);console.log('Wikidata: '+Math.min(i+80,todo.length)+' of '+todo.length);
    await sleep(2500);
  }
}

// Each entry against PubChem: the compound that confirms it, or the reason there is none.
function confirm(M,e,cache){
  const sp=M.mParseSpecies(e.f);
  if(sp.coef!=null||sp.state||sp.electron)throw new Error(e.at+': '+e.shown+' is not a bare formula');
  e.atoms=M.mAtoms(sp);e.charge=sp.charge;e.molar=M.mMolar(sp);
  const key=atomsKey(e.atoms),seen=[];
  for(const k of (e.cid?['cid:'+e.cid]:e.en.map(x=>'name:'+x.toLowerCase()))){
    for(const c of cache[k]||[]){
      let theirs='';try{theirs=atomsKey(foreignAtoms(M,c.formula));}catch{}
      if(theirs===key && c.charge===e.charge){
        if(!e.molar.est && Math.abs(c.weight-e.molar.value)>Math.max(0.02,e.molar.value*5e-4,0.6*10**-((String(c.weight).split('.')[1]||'').length)))throw new Error(e.at+': '+e.shown+': molar mass '+e.molar.value.toFixed(3)+', PubChem '+c.weight+' (CID '+c.cid+')');
        if(process.argv.includes('--by') && k!=='name:'+e.en[0].toLowerCase())console.log(e.at+': '+e.shown+' confirmed by '+k+', not by its first name');
        return {...c,by:k};
      }
      seen.push(k+' → CID '+c.cid+' '+c.formula+(c.charge?' ('+c.charge+')':''));
    }
  }
  return {seen};
}

async function main(){
  const M=engine(),entries=read(),fetching=process.argv.includes('--fetch');
  if(fetching)await fetchPubchem(entries);
  const pc=json(PUBCHEM),problems=[],unverified=[];
  for(const e of entries){
    let c;
    try{c=confirm(M,e,pc);}catch(err){problems.push(err instanceof Error && err.message.startsWith(e.at)?err.message:e.at+': '+e.shown+': '+(err.kind||err.message)+(err.detail?' '+err.detail:''));continue;}
    if(c.cid){e.pubchem=c;if(e.unverified)problems.push(e.at+': '+e.shown+' is confirmed by PubChem (CID '+c.cid+'): remove "unverified"');}
    else if(e.unverified)unverified.push(e);
    else problems.push(e.at+': '+e.shown+' ('+e.en[0]+') is not confirmed by PubChem'+(c.seen.length?': '+c.seen.join('; '):': no name is known'+(fetching||Object.keys(pc).length?'':' (run with --fetch)')));
  }
  // The same substance twice: the same formula as typed with the same first name; the same name for two formulas.
  const byName=new Map();
  for(const e of entries)for(const l of ['en','ja'])for(const n of e[l]){
    const k=l+':'+M.mNameKey(n),o=byName.get(k);
    if(o && o!==e)problems.push(e.at+': the name "'+n+'" is also at '+o.at);
    byName.set(k,e);
  }
  if(fetching)await fetchWikidata([...new Set(entries.filter(e=>e.pubchem).map(e=>String(e.pubchem.cid)))]);
  const wd=json(WIKIDATA),disagree=[];
  for(const e of entries){
    if(!e.pubchem)continue;
    const items=Object.entries(wd[e.pubchem.cid]?.items||{});
    e.names={};
    // One item only: two items with the same CID are not told apart here.
    if(items.length!==1)continue;
    const [qid,it]=items[0];e.qid=qid;
    if(it.formula){let theirs='';try{theirs=atomsKey(foreignAtoms(M,it.formula));}catch{}if(theirs && theirs!==atomsKey(e.atoms)){disagree.push(e.at+': '+e.shown+': Wikidata '+qid+' has '+it.formula);continue;}}
    for(const [lang,cs] of Object.entries(LANGS)){
      const n=cs.map(c=>it.labels[c]).find(Boolean);
      // A label that is only the formula or an identifier is no name.
      if(n && !/^[A-Z0-9()\[\]+\-·.\s]+$/.test(n) && n.length<=60)e.names[lang]=n;
    }
  }
  if(problems.length){console.error(problems.join('\n'));throw new Error(problems.length+' problem(s): nothing written');}
  if(disagree.length)console.log('Wikidata\'s formula differs (PubChem agrees with ours; to be looked at):\n  '+disagree.join('\n  '));
  if(unverified.length)console.log('Not confirmed by PubChem, kept as marked:\n  '+unverified.map(e=>e.at+': '+e.shown+' — '+e.unverified).join('\n  '));
  // What main.js holds: [kind, formula as typed, formula as shown or 0, English names, Japanese names, {lang: name}].
  const data=entries.map(e=>[e.kind,e.f,e.shown===e.f?0:e.shown,e.en,e.ja,e.names||{}]);
  const packed=pack(Buffer.from(JSON.stringify(data),'utf8'));
  const START='// <compounds>',END='// </compounds>\n';
  const block=START+' generated by tools/build-compounds.js on '+new Date().toISOString().slice(0,10)+': '+entries.length+' substances checked against PubChem; names in other languages from Wikidata (CC0)\n'
    +"const M_COMPOUNDS_PACKED='"+packed+"';\n"+END;
  let src=fs.readFileSync(MAIN,'utf8');
  const a=src.indexOf(START),b=src.indexOf(END);
  if(a<0||b<a)throw new Error('the <compounds> markers were not found in main.js');
  src=src.slice(0,a)+block+src.slice(b+END.length);
  if(Buffer.byteLength(src)>=5*1024*1024)throw new Error('main.js would be 5 MB or more');
  fs.writeFileSync(MAIN,src);
  const count=k=>entries.filter(e=>e.kind===k).length;
  console.log(entries.length+' substances ('+count('i')+' ions, '+count('n')+' inorganic, '+count('o')+' organic), '+entries.filter(e=>e.pubchem).length+' confirmed by PubChem, '+entries.filter(e=>e.qid).length+' with a Wikidata item; '+Math.round(packed.length/1024)+' KB; main.js '+Buffer.byteLength(src)+' bytes');
}
if(require.main===module)main().catch(e=>{console.error(e.message);process.exit(1);});
module.exports={read};
