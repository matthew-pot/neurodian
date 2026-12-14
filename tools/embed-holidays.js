// Bundles the holiday rules of Make a schedule (2.59.0, specification 5.4): the calculation of date-holidays
// (date-holidays-parser and the calendars it uses) and its rules (data/holidays.json), into main.js between the
// <holidays> markers.
// Usage: in an empty folder, npm i date-holidays@4 esbuild, then node tools/embed-holidays.js <that folder>
// - The calculation is written as code (minified by esbuild, not run from a string): schHolMake() returns it the first
//   time it is needed. Only the parts of astronomia the calendars use are taken (the package's own modules, unmodified).
// - The rules are written compressed with Brotli and in base64 (about 860 KB of JSON become about 100 KB), unpacked
//   and read as JSON only: never run.
// main.js has to stay under 5 MB (test/math.test.js).
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib');
const dir=process.argv[2];
if(!dir){console.error('usage: node tools/embed-holidays.js <folder with node_modules/date-holidays and esbuild>');process.exit(1);}
const MAIN=path.join(__dirname,'..','main.js');
const req=m=>require(require.resolve(m,{paths:[dir]}));
const esbuild=req('esbuild');
const pkg=JSON.parse(fs.readFileSync(path.join(dir,'node_modules/date-holidays/package.json'),'utf8'));
const parser=JSON.parse(fs.readFileSync(path.join(dir,'node_modules/date-holidays-parser/package.json'),'utf8'));
const data=JSON.parse(fs.readFileSync(path.join(dir,'node_modules/date-holidays/data/holidays.json'),'utf8'));
const tmp=fs.mkdtempSync(path.join(require('os').tmpdir(),'nd-holidays-'));
fs.writeFileSync(path.join(tmp,'entry.js'),"export { default as Holidays } from 'date-holidays-parser'\nexport { plugins } from 'date-holidays-parser/plugins'\n");
fs.writeFileSync(path.join(tmp,'astronomia.js'),['base','solstice','solar','moonphase','planetposition','julian'].map(m=>"export * as "+m+" from 'astronomia/"+m+"'\n").join(''));
(async()=>{
const out=await esbuild.build({entryPoints:[path.join(tmp,'entry.js')],bundle:true,format:'iife',globalName:'DHP',platform:'neutral',mainFields:['module','main'],minify:true,legalComments:'none',write:false,
  nodePaths:[path.join(dir,'node_modules')],absWorkingDir:dir,
  plugins:[{name:'astronomia',setup(b){b.onResolve({filter:/^astronomia$/},()=>({path:path.join(tmp,'astronomia.js')}));}}]});
let code=out.outputFiles[0].text.trim();
if(/\beval\(|new Function\(/.test(code))throw new Error('The bundle runs code from a string.');
if(/\n/.test(code))code=code.replace(/\n/g,' ');
const json=Buffer.from(JSON.stringify(data));
const packed=zlib.brotliCompressSync(json,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:11,[zlib.constants.BROTLI_PARAM_LGWIN]:24,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:json.length}});
if(!zlib.brotliDecompressSync(packed).equals(json))throw new Error('The packed rules do not unpack.');
const block='// <holidays> written by tools/embed-holidays.js: date-holidays-parser '+parser.version+' (ISC, https://github.com/commenthol/date-holidays-parser) with its calendars, and the rules of date-holidays '+pkg.version+' (data/holidays.json '+data.version+', CC BY-SA 4.0, https://github.com/commenthol/date-holidays): see THIRD_PARTY_NOTICES.md\n'+
  "const SCH_HOL_PKG={version:'"+pkg.version+"',major:"+Number(pkg.version.split('.')[0])+",data:'"+data.version+"',countries:"+Object.keys(data.holidays).length+"};\n"+
  "const SCH_HOL_PACKED='"+packed.toString('base64')+"';\n"+
  'function schHolMake(){\n'+code+'\nreturn DHP;\n}\n';
let src=fs.readFileSync(MAIN,'utf8');
const a=src.indexOf('// <holidays>'),b=src.indexOf('// </holidays>');
if(a<0||b<a)throw new Error('the <holidays> markers were not found in main.js');
src=src.slice(0,a)+block+src.slice(b);
fs.writeFileSync(MAIN,src);
fs.rmSync(tmp,{recursive:true,force:true});
console.log('date-holidays',pkg.version,'('+data.version+') embedded:',Math.round(code.length/1024)+' KB of code,',Math.round(packed.length*4/3/1024)+' KB of rules');
})().catch(e=>{console.error(e.message);process.exit(1);});
