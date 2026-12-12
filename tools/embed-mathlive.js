// Bundles MathLive (the formula field of Enter a formula…: specification rev. E, 5.6.2, 7.5, 7.6, 10.4).
// Usage: npm pack mathlive@0.111.4 && tar xzf mathlive-0.111.4.tgz && node tools/embed-mathlive.js package
// Writes mathlive.min.js, unmodified, into main.js between the <mathlive> markers, compressed with Brotli and written
// in base64 (2.51.0: 830 KB of code become about 250 KB, to keep main.js under 5 MB, the largest file Obsidian Sync
// Standard syncs), with the SHA-256 of the file. mMathLiveModule() unpacks and runs it the first time the panel opens
// (nothing is unpacked or evaluated when the plugin loads). Unpacking gives the file of the package byte for byte
// (checked here and by test/math.test.js). The plugin's own strings for MathLive (Russian, which MathLive does not
// have) are given through MathfieldElement.strings, never written into the library.
// This is the one place where main.js runs code from a string (an exception to rev. D, 7.5 and 10.2, agreed in 2.51.0):
// mMathLiveModule() first checks that the unpacked code has the SHA-256 written here, the one of mathlive.min.js of the
// package, and runs nothing otherwise. test/ai-actions.test.js allows no other new Function or eval.
// It also writes the KaTeX fonts that come with MathLive into styles.css between the <mathlive-fonts> markers, as
// data: URIs, so that nothing is fetched at run time (the plugin sets MathfieldElement.fontsDirectory and
// soundsDirectory to null).
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const dir=process.argv[2];
if(!dir){console.error('usage: node tools/embed-mathlive.js <unpacked mathlive package>');process.exit(1);}
const pkg=JSON.parse(fs.readFileSync(path.join(dir,'package.json'),'utf8'));
const MAIN=path.join(__dirname,'..','main.js'),CSS=path.join(__dirname,'..','styles.css');
const swap=(file,open,close,body)=>{
  const src=fs.readFileSync(file,'utf8'),a=src.indexOf(open),b=src.indexOf(close);
  if(a<0||b<a)throw new Error(open+' not found in '+file);
  fs.writeFileSync(file,src.slice(0,a)+body+src.slice(b));
};
const js=fs.readFileSync(path.join(dir,'mathlive.min.js'),'utf8').replace(/\n\/\/# sourceMappingURL=.*$/,'');
const buf=Buffer.from(js,'utf8');
const packed=zlib.brotliCompressSync(buf,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:11,[zlib.constants.BROTLI_PARAM_LGWIN]:24,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:buf.length}});
if(!zlib.brotliDecompressSync(packed).equals(buf))throw new Error('The packed MathLive does not unpack to mathlive.min.js.');
const sha=crypto.createHash('sha256').update(buf).digest('hex');
swap(MAIN,'// <mathlive>','// </mathlive>','// <mathlive> MathLive '+pkg.version+' (MIT, https://github.com/arnog/mathlive), mathlive.min.js unmodified, compressed with Brotli: see THIRD_PARTY_NOTICES.md\n'+
  '// The only code main.js runs from a string: checked against this SHA-256 of mathlive.min.js (without its\n'+
  '// sourceMappingURL line) each time before it runs, and not run when it differs.\n'+
  "const M_MATHLIVE_SHA256='"+sha+"';\n"+
  "const M_MATHLIVE_PACKED='"+packed.toString('base64')+"';\n"+
  "function mMathLiveModule(){\n"+
  "  const js=require('zlib').brotliDecompressSync(Buffer.from(M_MATHLIVE_PACKED,'base64'));\n"+
  "  if(require('crypto').createHash('sha256').update(js).digest('hex')!==M_MATHLIVE_SHA256)throw new Error('The bundled MathLive is not mathlive.min.js "+pkg.version+": not run.');\n"+
  "  const module={exports:{}};\n"+
  "  new Function('module','exports','\"use strict\";'+js.toString('utf8')+'\\n//# sourceURL=mathlive.min.js')(module,module.exports);\n"+
  "  return module.exports;\n}\n");
let css=fs.readFileSync(path.join(dir,'mathlive-fonts.css'),'utf8').replace(/^\/\*.*?\*\//,'');
css=css.replace(/url\(fonts\/([^)]+\.woff2)\)/g,(m,f)=>'url(data:font/woff2;base64,'+fs.readFileSync(path.join(dir,'fonts',f)).toString('base64')+')');
swap(CSS,'/* <mathlive-fonts>','/* </mathlive-fonts> */','/* <mathlive-fonts> KaTeX fonts of MathLive '+pkg.version+', written by tools/embed-mathlive.js: see THIRD_PARTY_NOTICES.md */\n'+css+'\n');
console.log('MathLive',pkg.version,'embedded:',Math.round(buf.length/1024)+' KB of code packed into '+Math.round(packed.length*4/3/1024)+' KB,',Math.round(css.length/1024)+' KB of fonts');
