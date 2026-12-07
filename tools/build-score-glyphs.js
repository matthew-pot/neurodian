// Writes the shapes of the music signs that Write a score or chords draws (clefs, note heads, rests, flags,
// accidentals, digits) into main.js, between the <score-glyphs> markers. Usage:
//   npm pack abcjs@6.7.3 && tar xzf abcjs-6.7.3.tgz
//   node tools/build-score-glyphs.js package/src/write/creation/glyphs.js
// The shapes are those of abcjs 6.7.3 (MIT; licenses/abcjs-MIT.txt). Only the outlines are taken, as data: SVG path
// strings, one unit = one unit of abcjs, where a staff space is 7.75. With each its bounding box [x0,y0,x1,y1],
// computed here from the points of the path (control points included), so the plugin can place it.
'use strict';
const fs=require('fs'),path=require('path');
const MAIN=path.join(__dirname,'..','main.js');
const NEED=['0','1','2','3','4','5','6','7','8','9','rests.whole','rests.half','rests.quarter','rests.8th','rests.16th','rests.32nd',
  'accidentals.sharp','accidentals.nat','accidentals.flat','accidentals.dblflat','accidentals.dblsharp','dots.dot',
  'noteheads.dbl','noteheads.whole','noteheads.half','noteheads.quarter','flags.u8th','flags.u16th','flags.u32nd','flags.d8th','flags.d16th','flags.d32nd',
  'clefs.C','clefs.F','clefs.G','timesig.common','timesig.cut'];
const file=process.argv[2];
if(!file)throw new Error('usage: node tools/build-score-glyphs.js <abcjs>/src/write/creation/glyphs.js');
const src=fs.readFileSync(file,'utf8');
// The table is a literal of numbers, strings and arrays: read it as JSON, not as code.
const a=src.indexOf('{',src.indexOf('var glyphs')),b=src.indexOf('\n};',a);
const json=src.slice(a,b+2).replace(/'/g,'"').replace(/\b(d|w|h):/g,'"$1":').replace(/,(\s*[}\]])/g,'$1');
const all=JSON.parse(json);
const num=v=>{const t=(Math.round(v*100)/100).toString();return t.replace(/^(-?)0\./,'$1.');};
const out={};
for(const name of NEED){
  const g=all[name];
  if(!g)throw new Error('no glyph '+name);
  let x=0,y=0,sx=0,sy=0,x0=Infinity,y0=Infinity,x1=-Infinity,y1=-Infinity,d='';
  const pt=(px,py)=>{x0=Math.min(x0,px);y0=Math.min(y0,py);x1=Math.max(x1,px);y1=Math.max(y1,py);};
  for(const [c,...v] of g.d){
    d+=c+v.map(num).join(' ').replace(/ -/g,'-');
    if(c==='z'||c==='Z'){x=sx;y=sy;continue;}
    const rel=c===c.toLowerCase();
    for(let i=0;i<v.length;i+=2){const px=(rel?x:0)+v[i],py=(rel?y:0)+v[i+1];pt(px,py);if(i+2>=v.length){x=px;y=py;}}
    if(c==='M'||c==='m'){sx=x;sy=y;}
  }
  out[name]=[d,[x0,y0,x1,y1].map(v=>Math.round(v*100)/100)];
}
const text=fs.readFileSync(MAIN,'utf8');
const s=text.indexOf('// <score-glyphs>'),e=text.indexOf('// </score-glyphs>');
if(s<0||e<s)throw new Error('markers <score-glyphs> not found in main.js');
const line='// <score-glyphs> written by tools/build-score-glyphs.js from abcjs 6.7.3 (MIT, licenses/abcjs-MIT.txt): [path, box]\nconst SC_GLYPHS='+JSON.stringify(out)+';\n';
fs.writeFileSync(MAIN,text.slice(0,s)+line+text.slice(e));
console.log(Object.keys(out).length+' glyphs, '+Math.round(line.length/1024)+' KB');
