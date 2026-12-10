// Builds the formula collection of Enter a formula… (specification rev. D, 5.6.7) into main.js, between the <formulas>
// markers. Usage: node tools/build-formulas.js
// The formulas themselves are written and checked here: each has a numeric test that main.js's own engine must pass
// (the build stops otherwise). Their names and aliases in the interface languages, and what the symbols stand for
// (P7235 "in defining formula" with P9758 "symbol represents"), come from Wikidata (CC0), one request per 40 items.
// Wikidata's own formulas (P2534) are not copied: their notation varies too much to be read and computed reliably.
'use strict';
const fs=require('fs'),path=require('path'),Module=require('module');
const MAIN=path.join(__dirname,'..','main.js');
// [Wikidata ID, field, formula, condition, test values]. A test sets every symbol, so the formula becomes an equation to check.
const FORMULAS=[
  ['Q15909572','math','x=\\frac{-b\\pm\\sqrt{b^{2}-4ac}}{2a}','a\\neq 0',{a:'1',b:'-3',c:'2',x:'1'}],
  ['Q41299','math','ax^{2}+bx+c=0','a\\neq 0',{a:'1',b:'-3',c:'2',x:'2'}],
  ['Q11518','math','c^{2}=a^{2}+b^{2}','',{a:'3',b:'4',c:'5'}],
  ['Q164321','math','c^{2}=a^{2}+b^{2}-2ab\\cos C','',{a:'3',b:'4',c:'5',C:'\\frac{\\pi}{2}'}],
  ['Q170181','math','\\frac{a}{\\sin A}=\\frac{b}{\\sin B}','',{a:'1',A:'\\frac{\\pi}{6}',b:'\\sqrt{2}',B:'\\frac{\\pi}{4}'}],
  ['Q182714','math','A=\\sqrt{s\\left(s-a\\right)\\left(s-b\\right)\\left(s-c\\right)}','s=\\frac{a+b+c}{2}',{a:'3',b:'4',c:'5',s:'6',A:'6'}],
  ['Q41690','math','\\varphi=\\frac{1+\\sqrt{5}}{2}','',{'φ':'1.6180339887498949'}],
  ['Q173523','math','a_{n}=a_{1}q^{n-1}','',{a_n:'54',a_1:'2',q:'3',n:'4'}],
  ['Q470877','math','n!\\approx\\sqrt{2\\pi n}\\left(\\frac{n}{e}\\right)^{n}','',{n:'10'}],
  ['Q275447','math','m=\\frac{y_{2}-y_{1}}{x_{2}-x_{1}}','x_{1}\\neq x_{2}',{m:'2',y_2:'7',y_1:'3',x_2:'3',x_1:'1'}],
  ['Q50695','math','f\\left(x\\right)=ax^{2}+bx+c','a\\neq 0',{a:'2',b:'1',c:'-1',x:'3'},'20'],
  ['Q203425','math','x^{2}+y^{2}=1','',{x:'0.6',y:'0.8'}],
  ['Q852973','math','\\chi=V-E+F','',{'χ':'2',V:'8',E:'12',F:'6'}],
  ['Q133871','stats','f\\left(x\\right)=\\frac{1}{\\sigma\\sqrt{2\\pi}}e^{-\\frac{\\left(x-\\mu\\right)^{2}}{2\\sigma^{2}}}','\\sigma>0',{x:'0','μ':'0','σ':'1'},'0.3989422804014327'],
  ['Q205692','stats','P\\left(k\\right)=\\frac{\\lambda^{k}e^{-\\lambda}}{k!}','',{'λ':'2',k:'3'},'0.18044704431548356'],
  ['Q237193','stats','f\\left(x\\right)=\\lambda e^{-\\lambda x}','x\\geq 0',{'λ':'2',x:'1'},'0.2706705664732254'],
  ['Q729523','stats','P\\left(k\\right)=\\left(1-p\\right)^{k-1}p','',{p:'0.5',k:'2'},'0.25'],
  ['Q2397319','physics','F=ma','',{F:'6',m:'2',a:'3'}],
  ['Q46276','physics','T=\\frac{1}{2}mv^{2}','',{T:'9',m:'2',v:'3'}],
  ['Q35875','physics','E=mc^{2}','',{E:'9',m:'1',c:'3'}],
  ['Q41591','physics','I=\\frac{V}{R}','',{I:'2',V:'6',R:'3'}],
  ['Q191785','physics','pV=nRT','',{p:'2',V:'3',n:'1',R:'2',T:'3'}],
  ['Q83152','physics','F=\\frac{1}{4\\pi\\varepsilon_{0}}\\frac{q_{1}q_{2}}{r^{2}}','',{F:'1','ε_0':'\\frac{1}{4\\pi}',q_1:'2',q_2:'3',r:'\\sqrt{6}'}],
  ['Q134465','physics','F=G\\frac{m_{1}m_{2}}{r^{2}}','',{F:'6',G:'1',m_1:'2',m_2:'12',r:'2'}],
  ['Q170282','physics','F=-kx','',{F:'-6',k:'2',x:'3'}],
  ['Q41273','physics','p=mv','',{p:'6',m:'2',v:'3'}],
  ['Q42213','physics','W=Fs','',{W:'6',F:'2',s:'3'}],
  ['Q25342','physics','P=\\frac{W}{t}','',{P:'2',W:'6',t:'3'}],
  ['Q29539','physics','\\rho=\\frac{m}{V}','',{'ρ':'2',m:'6',V:'3'}],
  ['Q39552','physics','p=\\frac{F}{A}','',{p:'2',F:'6',A:'3'}],
  ['Q172881','physics','F=\\frac{mv^{2}}{r}','',{F:'9',m:'2',v:'3',r:'2'}],
  ['Q20702','physics','T=2\\pi\\sqrt{\\frac{l}{g}}','',{T:'2\\pi',l:'9.8',g:'9.8'}],
  ['Q208391','physics','n_{1}\\sin\\theta_{1}=n_{2}\\sin\\theta_{2}','',{n_1:'1','θ_1':'\\frac{\\pi}{2}',n_2:'2','θ_2':'\\frac{\\pi}{6}'}],
  ['Q175974','physics','pV=k','',{p:'2',V:'3',k:'6'}],
  ['Q193523','physics','\\frac{V}{T}=k','',{V:'6',T:'3',k:'2'}],
  ['Q166530','physics','v_{e}=\\sqrt{\\frac{2GM}{r}}','',{v_e:'2',G:'1',M:'2',r:'1'}],
  ['Q704747','physics','M=\\sigma T^{4}','',{M:'32','σ':'2',T:'2'}],
  ['Q214336','physics','\\lambda=\\frac{b}{T}','',{'λ':'2',b:'6',T:'3'}],
  ['Q76436','physics','f=\\frac{V-v_{o}}{V-v_{s}}f_{0}','',{f:'4',V:'3',v_o:'-1',v_s:'0',f_0:'3'}],
  ['Q599404','physics','\\gamma=\\frac{1}{\\sqrt{1-\\frac{v^{2}}{c^{2}}}}','v<c',{'γ':'1.25',v:'0.6',c:'1'}],
  ['Q164399','physics','C=\\frac{Q}{V}','',{C:'2',Q:'6',V:'3'}],
  ['Q25358','physics','R=\\frac{u}{i}','',{R:'2',u:'6',i:'3'}],
  ['Q582659','math','x_{t}=x_{0}\\left(1+r\\right)^{t}','',{x_t:'121',x_0:'100',r:'0.1',t:'2'}],
  ['Q11652','physics','f=\\frac{1}{T}','',{f:'0.5',T:'2'}],
  ['Q834020','physics','\\omega=2\\pi f','',{'ω':'2\\pi',f:'1'}],
  ['Q192510','physics','\\sigma=\\frac{1}{\\lambda}','',{'σ':'0.5','λ':'2'}],
  ['Q13824','physics','c=\\frac{\\omega}{k}','',{c:'2','ω':'6',k:'3'}],
  ['Q2297853','physics','U=-\\frac{GMm}{r}','',{U:'-3',G:'1',M:'3',m:'2',r:'2'}],
  ['Q503869','physics','\\gamma=\\frac{c_{p}}{c_{V}}','',{'γ':'1.4',c_p:'7',c_V:'5'}],
  ['Q683556','physics','v=\\frac{1}{\\rho}','',{v:'0.5','ρ':'2'}],
  ['Q749542','physics','\\gamma=\\rho g','',{'γ':'6','ρ':'2',g:'3'}],
  ['Q487112','physics','V_{m}=\\frac{V}{n}','',{V_m:'2',V:'6',n:'3'}],
];
const LANGS={en:['en'],ja:['ja'],de:['de'],es:['es'],fr:['fr'],id:['id'],it:['it'],ko:['ko'],'pt-BR':['pt-br','pt'],tr:['tr'],uk:['uk'],vi:['vi'],'zh-CN':['zh-cn','zh-hans','zh'],'zh-TW':['zh-tw','zh-hant','zh']};
// Corrections to what Wikidata gives (2.26.8). Its aliases sometimes name something else: a related quantity, the
// reciprocal, another law, or a vandalized label. Such a name would lead a search to the wrong formula, so it is dropped
// here, in whatever language it appears. NAME_ADD puts a name first where Wikidata's label is wrong or missing.
const NAME_DROP={
  Q41299:['quadratische Formel','Pertidaksamaan kuadrat','Fungsi kuadrat','Công thức bậc hai','квадратний тричлен'],
  Q173523:['série geométrica','séries geométricas'],
  Q275447:['Steigungswinkel','斜坡'],
  Q203425:['単位円盤','Hình tròn đơn vị','Dĩa đơn vị'],
  Q46276:['Teoria cinética do calor','forza cinetica'],
  Q191785:["Charles' Gesetz",'Gay-Lussacsches Gesetz','Boyle-Mariottsches Gesetz'],
  Q83152:['쿨롱 퍼텐셜','库仑势','庫侖位勢','庫倫位勢'],
  Q170282:['Costante elastica','Yay sabiti','용수철 상수'],
  Q41273:['动量定理','xung lượng tương đối tính','động lượng tương đối tính','động lượng-4'],
  Q42213:['電功'],
  Q25342:['Corrente termica'],
  Q29539:['âncora'],
  Q39552:['陰圧','深海逃脫','potenziale meccanico'],
  Q166530:['1. Kosmische Geschwindigkeit','Kreisbahngeschwindigkeit'],
  Q214336:['Constante de Wien'],
  Q76436:['도플러 분광법','都卜勒相位儀'],
  Q164399:['エラスタンス','elastanza elettrica','condensatori interagenti'],
  Q25358:['電気低抗値','resistividade elétrica'],
  Q582659:['二次的増加'],
  Q834020:['velocidad angular','Tốc độ góc','лінійна частота'],
  Q192510:['伝播定数','波数ベクトル','número de onda angular','角波数','角波數'],
  Q2297853:['potencial gravitacional','potentiel de gravitation'],
  Q683556:['體積'],
  Q487112:['metro cubo per mole','metri cubi per mole'],
};
// Where Wikidata mixes several things under one item in a language, only the names that match are kept: the Vietnamese
// aliases of Newton's second law include the first and third laws and the three laws together.
const NAME_ONLY={Q2397319:{vi:/2|hai/}};
const NAME_ADD={Q683556:{'zh-CN':['比容','比体积'],'zh-TW':['比容','比體積']},Q2397319:{vi:['định luật 2 của Newton']}};
// What a symbol stands for, where Wikidata is wrong (null: no meaning shown) or says nothing.
const MEANING_KEPT={Q6158:{ru:'электрическая постоянная'},Q41273:{ru:'импульс'},Q11465:{ru:'скорость'}};
const SYMBOL_FIX={Q41299:{x:null},Q83152:{'ε_0':'Q6158'}};
// Names and meanings not taken from Wikidata: the Russian ones (2.7.0) were written for Neurodian, in Russian as written
// in Ukraine. A build keeps the ones main.js already has.
const KEPT_LANGS=['ru'];
// The Japanese names and symbol meanings are not taken from Wikidata either (2.26.8): its Japanese labels follow the
// Japanese Wikipedia, which gave 隣辺 for a leg of a right triangle, 電流量 for electric current, 統計的尺度 for a
// parameter, 持続時間 for time, 運量 for momentum. They are written here after JIS Z 8000 (quantities), JIS Z 8101-1
// (statistics), the course of study and the encyclopedias and subject dictionaries. First name: the one shown.
// A build fails when a formula or a symbol meaning has no entry here.
const JA_NAMES={
  Q15909572:['二次方程式の解の公式','2次方程式の解の公式','解の公式'],Q41299:['二次方程式','2次方程式'],
  Q11518:['三平方の定理','ピタゴラスの定理','勾股弦の定理'],Q164321:['余弦定理','第二余弦定理'],Q170181:['正弦定理','正弦法則'],
  Q182714:['ヘロンの公式'],Q41690:['黄金比','黄金数','黄金分割','外中比','中末比'],Q173523:['等比数列','幾何数列'],
  Q470877:['スターリングの公式','スターリングの近似'],Q275447:['傾き'],Q50695:['二次関数','2次関数','二次函数','2次函数'],
  Q203425:['単位円'],Q852973:['オイラー標数','オイラー・ポアンカレ標数'],Q133871:['正規分布','ガウス分布','正規分布曲線'],
  Q205692:['ポアソン分布'],Q237193:['指数分布'],Q729523:['幾何分布'],
  Q2397319:['運動の第2法則','運動の第二法則','運動方程式','ニュートンの運動方程式','ニュートンの第二法則'],
  Q46276:['運動エネルギー'],Q35875:['質量とエネルギーの等価性'],Q41591:['オームの法則'],
  Q191785:['理想気体の状態方程式','理想気体の状態式'],Q83152:['クーロンの法則','静電気力','クーロン力','静電力'],
  Q134465:['万有引力の法則','ニュートンの万有引力の法則','万有引力'],Q170282:['フックの法則'],Q41273:['運動量'],
  Q42213:['仕事'],Q25342:['仕事率','工率'],Q29539:['密度'],Q39552:['圧力'],Q172881:['向心力','求心力'],
  Q20702:['単振り子の周期','単振り子','振り子'],Q208391:['スネルの法則','屈折の法則'],Q175974:['ボイルの法則'],
  Q193523:['シャルルの法則','ゲイ＝リュサックの法則','ゲイ・リュサックの法則','ゲイ＝リュサックの第一法則','ゲイ・リュサックの第一法則'],
  Q166530:['脱出速度','第二宇宙速度','第2宇宙速度'],
  Q704747:['シュテファン＝ボルツマンの法則','シュテファン・ボルツマンの法則','ステファン＝ボルツマンの法則','ステファン・ボルツマンの法則'],
  Q214336:['ウィーンの変位則','ヴィーンの変位則'],Q76436:['ドップラー効果'],Q599404:['ローレンツ因子'],
  Q164399:['静電容量','電気容量','キャパシタンス'],Q25358:['電気抵抗','抵抗'],
  Q582659:['指数関数的増加','指数関数的成長','指数関数的増大'],Q11652:['周波数','振動数'],Q834020:['角周波数','角振動数','円振動数'],
  Q192510:['波数'],Q13824:['位相速度'],Q2297853:['万有引力による位置エネルギー','重力エネルギー'],Q503869:['比熱比'],
  Q683556:['比体積','比容積'],Q749542:['比重量'],Q487112:['モル体積'],
};
const JA_MEANINGS={
  Q20113351:'解',Q50700:'係数',Q9391534:'従属変数',Q110812:'直角をはさむ辺',Q104962:'斜辺',Q11500:'面積',Q26382:'辺',Q41690:'黄金比',
  Q10892936:'公比',Q275447:'傾き',Q2487752:'独立変数',Q3250736:'座標',Q112594430:'平均',Q159375:'標準偏差',Q3776487:'パラメータ（母数）',
  Q11423:'質量',Q46276:'運動エネルギー',Q3711325:'速さ',Q11379:'エネルギー',Q2111:'真空中の光速',Q25358:'電気抵抗',Q25428:'電圧',
  Q29996:'電流',Q39552:'圧力',Q39297:'体積',Q104946:'物質量',Q182333:'モル気体定数',Q264647:'熱力学温度',Q11773690:'クーロン力',
  Q1111:'電荷',Q126017:'距離',Q6158:'電気定数（真空の誘電率）',Q18373:'万有引力定数',Q11402:'力',Q338261:'ばね定数',Q41273:'運動量',
  Q11465:'速度',Q25342:'仕事率',Q2199864:'時間',Q29539:'密度',Q36253:'長さ',Q673166:'重力加速度',Q188248:'定数',Q166530:'脱出速度',
  Q51374:'シュテファン＝ボルツマン定数',Q41364:'波長',Q10843113:'ウィーンの変位則の定数',Q599404:'ローレンツ因子',Q1376323:'相対速度',
  Q164399:'静電容量',Q118309876:'電圧',Q11652:'周波数',Q2642727:'周期',Q834020:'角周波数',Q192510:'波数',Q13824:'位相速度',
  Q30338487:'角波数',Q503869:'比熱比',Q75774282:'定圧比熱容量',Q75774757:'定積比熱容量',Q683556:'比体積',Q749542:'比重量',
  Q103982270:'自由落下の加速度',
};
const WD_LANGS=[...new Set(Object.values(LANGS).flat())].join('|');
const AGENT={'User-Agent':'neurodian-formula-collection-build/1.0 (https://github.com/matthew-pot/neurodian)'};
async function entities(ids,props){
  const out={};
  for(let i=0;i<ids.length;i+=40){
    const u='https://www.wikidata.org/w/api.php?action=wbgetentities&format=json&props='+props+'&languages='+encodeURIComponent(WD_LANGS)+'&ids='+ids.slice(i,i+40).join('|');
    const r=await fetch(u,{headers:AGENT});
    if(!r.ok)throw new Error('Wikidata: HTTP '+r.status);
    Object.assign(out,(await r.json()).entities);
    await new Promise(res=>setTimeout(res,3000));
  }
  return out;
}
const pick=(map,codes)=>{for(const c of codes)if(map?.[c])return map[c];return null;};
function engine(){
  const load=Module._load;
  class Stub{}
  Module._load=function(req,...a){return req==='obsidian'?new Proxy({},{get:(t,k)=>k==='normalizePath'?(s=>s):k==='getLanguage'?(()=>'en'):Stub}):load.call(this,req,...a);};
  try{return require(MAIN).mathInternals;}finally{Module._load=load;}
}
async function main(){
  const M=engine();
  // The tests first: nothing is written when one fails.
  const symbolsOf=tex=>new Set(M.mVars(M.mFromTex(tex)));
  for(const [id,,tex,,env,value] of FORMULAS){
    const tree=M.mFromTex(tex),vals={};
    for(const [k,v] of Object.entries(env))vals[k]=M.mEval(M.mFromTex(v),{},{});
    const r=M.mResult(tree,vals,{});
    const ok=value?(r.kind==='values' && M.mCmp(r.values[0],M.mEval(M.mFromTex(value))).equal):(r.kind==='check' && r.ok);
    if(!ok)throw new Error(id+' '+tex+': the test fails ('+JSON.stringify(r,(k,v)=>typeof v==='bigint'?String(v):v)+')');
    for(const s of symbolsOf(tex))if(!(s in env) && !(value && tex.startsWith(s)))throw new Error(id+': the test does not set '+s);
  }
  const ids=FORMULAS.map(f=>f[0]);
  const items=await entities(ids,'labels|aliases|claims');
  const symbolItems=new Set(),out=[],before=new Map((M.M_FORMULAS||[]).map(f=>[f.id,f]));
  for(const [id,field,tex,cond] of FORMULAS){
    const e=items[id];if(!e||e.missing!==undefined)throw new Error(id+' is not on Wikidata');
    const names={},dropped0=new Set(NAME_DROP[id]||[]);
    for(const [lang,codes] of Object.entries(LANGS)){
      const label=pick(e.labels,codes)?.value,aliases=(pick(e.aliases,codes)||[]).map(a=>a.value);
      const dropped=new Set(NAME_DROP[id]||[]);
      const list=[...new Set([...(NAME_ADD[id]?.[lang]||[]),label,...aliases].filter(n=>n && !dropped.has(n) && (!NAME_ONLY[id]?.[lang] || NAME_ONLY[id][lang].test(n))))].slice(0,6);
      if(list.length)names[lang]=list;
    }
    for(const l of KEPT_LANGS){const kept=before.get(id)?.names?.[l];if(kept?.length)names[l]=kept.filter(n=>!dropped0.has(n));}
    if(!JA_NAMES[id]?.length)throw new Error(id+' has no Japanese name in JA_NAMES');
    names.ja=JA_NAMES[id];
    if(!names.en)throw new Error(id+' has no English name');
    // What a symbol stands for, kept only for the symbols that the formula here uses.
    const used=symbolsOf(tex),symbols={};
    for(const st of e.claims?.P7235||[]){
      const raw=String(st.mainsnak.datavalue?.value||'').trim(),q=st.qualifiers?.P9758?.[0]?.datavalue?.value?.id;
      // Only a bare symbol: "\frac1{4\pi\varepsilon_0}" stands for Coulomb's constant, not for ε₀ (2.26.8).
      if(!q)continue;
      const s=(()=>{try{const t=M.mFromTex(raw),v=M.mVars(t);return v.length===1 && (t.k==='sym' || (t.k==='idx' && t.a.k==='sym'))?v[0]:null;}catch{return null;}})();
      if(s && used.has(s) && !symbols[s]){symbols[s]=q;symbolItems.add(q);}
    }
    for(const [sy,q] of Object.entries(SYMBOL_FIX[id]||{})){
      if(!used.has(sy))throw new Error(id+': '+sy+' is not a symbol of the formula');
      if(q){symbols[sy]=q;symbolItems.add(q);}else delete symbols[sy];
    }
    out.push({id,field,tex,cond,names,symbols});
  }
  const sym=await entities([...symbolItems],'labels');
  const meanings={};
  for(const q of symbolItems){
    const m={};for(const [lang,codes] of Object.entries(LANGS)){const v=pick(sym[q]?.labels,codes)?.value;if(v)m[lang]=v;}
    for(const l of KEPT_LANGS){const kept=M.M_SYMBOL_MEANINGS?.[q]?.[l]||MEANING_KEPT[q]?.[l];if(kept)m[l]=kept;}
    if(!JA_MEANINGS[q])throw new Error(q+' ('+m.en+') has no Japanese meaning in JA_MEANINGS');
    m.ja=JA_MEANINGS[q];
    meanings[q]=m;
  }
  const block='// <formulas> generated by tools/build-formulas.js on '+new Date().toISOString().slice(0,10)+': names, aliases and symbol meanings from Wikidata (CC0)\n'
    +'const M_FORMULAS='+JSON.stringify(out)+';\n'
    +'const M_SYMBOL_MEANINGS='+JSON.stringify(meanings)+';\n'
    +'// </formulas>\n';
  let src=fs.readFileSync(MAIN,'utf8');
  const a=src.search(/\/\/ <formulas>[^\n]*\n/),b=src.indexOf('// </formulas>\n');
  if(a<0||b<a)throw new Error('the formulas markers were not found in main.js');
  src=src.slice(0,a)+block+src.slice(b+'// </formulas>\n'.length);
  fs.writeFileSync(MAIN,src);
  console.log(out.length+' formulas, '+symbolItems.size+' symbol meanings, '+Math.round(block.length/1024)+' KB');
}
main().catch(e=>{console.error(e.message);process.exit(1);});
