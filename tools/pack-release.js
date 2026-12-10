// Packs main.js for a release: the whole file compressed with Brotli, and a few lines that unpack it when Obsidian loads
// the plugin. Usage: node tools/pack-release.js [out file, default dist/main.js]
// main.js in the repository stays as it is written, readable, and is what the tests run; only the file attached to a
// release is packed. Most of main.js is text (the interface in 15 languages, MathLive, liblouis, prompts), which Brotli
// makes about a fifth of its size, so the packed file is about half of main.js: far from the 5 MB that Obsidian Sync
// Standard syncs. Nothing is downloaded and nothing is hidden: unpacking gives main.js of the tagged commit, byte for
// byte (checked here, and by anyone with the command in the first lines of the packed file).
'use strict';
const fs=require('fs'),path=require('path'),zlib=require('zlib'),crypto=require('crypto');
const ROOT=path.join(__dirname,'..'),MAIN=path.join(ROOT,'main.js');
const LIMIT=5*1024*1024;
function pack(src,version){
  const buf=Buffer.from(src,'utf8');
  const packed=zlib.brotliCompressSync(buf,{params:{[zlib.constants.BROTLI_PARAM_QUALITY]:11,[zlib.constants.BROTLI_PARAM_LGWIN]:24,[zlib.constants.BROTLI_PARAM_SIZE_HINT]:buf.length}});
  const sha=crypto.createHash('sha256').update(buf).digest('hex');
  return '/* Neurodian (formerly Claude Note CLI) · Copyright 2026 Matthew · MIT\n'
    +'   This file is main.js '+version+' of https://github.com/matthew-pot/neurodian, compressed with Brotli so that it stays\n'
    +'   small (tools/pack-release.js). The readable source is main.js at the tag '+version+' of that repository; its SHA-256 is\n'
    +'   '+sha+'. To get it from this file:\n'
    +'   node -e "const s=require(\'fs\').readFileSync(\'main.js\',\'utf8\');process.stdout.write(require(\'zlib\').brotliDecompressSync(Buffer.from(/\\nconst P=\'([^\']+)\'/.exec(s)[1],\'base64\')))" */\n'
    +'"use strict";\n'
    +'const P=\''+packed.toString('base64')+'\';\n'
    +'new Function(\'require\',\'module\',\'exports\',require(\'zlib\').brotliDecompressSync(Buffer.from(P,\'base64\')).toString(\'utf8\')+\'\\n//# sourceURL=neurodian-main.js\')(require,module,exports);\n';
}
// What the packed file unpacks to.
function unpack(out){
  return zlib.brotliDecompressSync(Buffer.from(/\nconst P='([^']+)'/.exec(out)[1],'base64')).toString('utf8');
}
function main(){
  const out=path.resolve(process.argv[2]||path.join(ROOT,'dist','main.js'));
  if(out===MAIN)throw new Error('The packed file cannot replace main.js of the repository: give another path.');
  const src=fs.readFileSync(MAIN,'utf8'),version=JSON.parse(fs.readFileSync(path.join(ROOT,'manifest.json'),'utf8')).version;
  const packed=pack(src,version);
  if(unpack(packed)!==src)throw new Error('The packed file does not unpack to main.js.');
  if(Buffer.byteLength(packed)>=LIMIT)throw new Error('The packed file is over 5 MB.');
  fs.mkdirSync(path.dirname(out),{recursive:true});
  fs.writeFileSync(out,packed);
  const kb=n=>(n/1024).toFixed(0)+' KB';
  console.log('main.js '+kb(Buffer.byteLength(src))+' -> '+path.relative(ROOT,out)+' '+kb(Buffer.byteLength(packed))+' ('+Math.round(100*Buffer.byteLength(packed)/Buffer.byteLength(src))+'%)');
}
if(require.main===module)main();
module.exports={pack,unpack};
