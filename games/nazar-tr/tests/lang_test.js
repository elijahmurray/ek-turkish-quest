const E=require('../lang/core.js');
const R=(w,k)=>E.findRoot(w,k);
const cases=[
['ev','noun',['pl','p1p','loc','ki','pl'],'evlerimizdekiler'],
['gör','verb',['cant','dik','p1p','acc'],'göremediğimizi'],
['yap','verb',['abil','acakP','p1p','acc'],'yapabileceğimizi'],
['gel','verb',['vn','p3s','acc'],'gelmesini'],
['oku','verb',['dik','p1s'],'okuduğum'],
['çalış','verb',['neg','iyor','copDI','p1'],'çalışmıyorduk'],
['otur','verb',['an','pl','dat'],'oturanlara'],
['git','verb',['madan'],'gitmeden'],
['kitap','noun',['acc'],'kitabı'],['kitap','noun',['loc'],'kitapta'],['kitap','noun',['p1s'],'kitabım'],
['renk','noun',['p3s'],'rengi'],['top','noun',['acc'],'topu'],['saat','noun',['pl'],'saatler'],['saat','noun',['acc'],'saati'],
['kalp','noun',['acc'],'kalbi'],['kalp','noun',['pl'],'kalpler'],['şehir','noun',['p3s'],'şehri'],['şehir','noun',['loc'],'şehirde'],
['araba','noun',['acc'],'arabayı'],['araba','noun',['p3s'],'arabası'],['araba','noun',['gen'],'arabanın'],['araba','noun',['p3s','acc'],'arabasını'],
['ev','noun',['p3s','loc'],'evinde'],['ev','noun',['p3p','acc'],'evlerini'],['kahve','noun',['ins'],'kahveyle'],['ev','noun',['ins'],'evle'],
['Miami','noun',['loc'],"Miami'de"],['İstanbul','noun',['dat'],"İstanbul'a"],['Miami','noun',['loc','ki'],"Miami'deki"],
['masa','noun',['loc','ki','acc'],'masadakini'],['iş','noun',['abl'],'işten'],['ofis','noun',['loc'],'ofiste'],['çocuk','noun',['p1s'],'çocuğum'],
['ağaç','noun',['dat'],'ağaca'],['şirket','noun',['acc'],'şirketi'],['anne','noun',['p1s','gen','ki'],'anneminki'],
['gel','verb',['iyor','s1'],'geliyorum'],['bekle','verb',['iyor','s3'],'bekliyor'],['ara','verb',['iyor','s2'],'arıyorsun'],['söyle','verb',['iyor','p1'],'söylüyoruz'],
['oku','verb',['neg','iyor','s1'],'okumuyorum'],['git','verb',['iyor','s1'],'gidiyorum'],['ye','verb',['iyor','s3'],'yiyor'],['uyu','verb',['iyor','p3'],'uyuyorlar'],
['yap','verb',['aor','s3'],'yapar'],['gel','verb',['aor','s1'],'gelirim'],['çalış','verb',['aor','s3'],'çalışır'],['oku','verb',['aor','s3'],'okur'],
['git','verb',['aor','s3'],'gider'],['al','verb',['aor','s3'],'alır'],['gel','verb',['neg','aor','s1'],'gelmem'],['gel','verb',['neg','aor','p1'],'gelmeyiz'],
['gel','verb',['neg','aor','s3'],'gelmez'],['gel','verb',['neg','aor','s2'],'gelmezsin'],['hallet','verb',['aor','s1'],'hallederim'],
['gel','verb',['di','s1'],'geldim'],['git','verb',['di','s3'],'gitti'],['yap','verb',['di','p1'],'yaptık'],['gör','verb',['mis','s1'],'görmüşüm'],
['gel','verb',['acak','s1'],'geleceğim'],['gel','verb',['acak','p1'],'geleceğiz'],['git','verb',['acak','s2'],'gideceksin'],['oku','verb',['acak','s3'],'okuyacak'],
['ye','verb',['acak','s1'],'yiyeceğim'],['gel','verb',['neg','acak','s1'],'gelmeyeceğim'],
['gel','verb',['abil','aor','s1'],'gelebilirim'],['gel','verb',['cant','aor','s1'],'gelemem'],['uyu','verb',['cant','di','s1'],'uyuyamadım'],['konuş','verb',['abil','iyor','s1'],'konuşabiliyorum'],
['git','verb',['vn','p1s'],'gitmem'],['git','verb',['mali','s1'],'gitmeliyim'],['gel','verb',['aor','copSa','s1'],'gelirsem'],['gel','verb',['sa','s1'],'gelsem'],
['gel','verb',['mak'],'gelmek'],['yüz','verb',['mak','acc'],'yüzmeyi'],['yap','verb',['mak','abl'],'yapmaktan'],['öğren','verb',['mak','dat'],'öğrenmeye'],
['gel','verb',['dik','p3s','acc'],'geldiğini'],['git','verb',['dik','p1p'],'gittiğimiz'],['gel','verb',['dik','p3p'],'geldikleri'],
['bekle','verb',['an'],'bekleyen'],['gel','verb',['neg','an'],'gelmeyen'],['ye','verb',['an'],'yiyen'],
['gel','verb',['inca'],'gelince'],['oku','verb',['inca'],'okuyunca'],['git','verb',['inca'],'gidince'],['ye','verb',['aor','ken'],'yerken'],
['yap','verb',['diktan'],'yaptıktan'],['kalk','verb',['ip'],'kalkıp'],['git','verb',['ip'],'gidip'],['oku','verb',['arak'],'okuyarak'],
['gel','verb',['iyor','copDI','s1'],'geliyordum'],['gel','verb',['acak','copDI','s1'],'gelecektim'],['gel','verb',['mali','copDI','s3'],'gelmeliydi'],
['gel','verb',['neg','aor','copDI','s1'],'gelmezdim'],['gel','verb',['di','copSa','s1'],'geldiysem'],['gel','verb',['iyor','copMis','s1'],'geliyormuşum'],
['gel','verb',['abil','acak','s1'],'gelebileceğim'],['git','verb',['abil','di','s1'],'gidebildim'],['ye','verb',['abil','aor','s1'],'yiyebilirim'],
['çalış','verb',['neg','iyor','copDI','p3'],'çalışmıyordular'],['ekip','noun',['p1p'],'ekibimiz'],['köpek','noun',['pl','abl'],'köpeklerden'],['müşteri','noun',['p3s'],'müşterisi'],
];
let bad=0;
for(const [w,k,keys,exp] of cases){const r=R(w,k); if(!r){console.log('NO ROOT',w);bad++;continue}
 const st=E.build(r,keys); const got=st.w; const joined=st.parts.map(p=>p.m).join('');
 if(got!==exp||joined!==got){bad++;console.log('FAIL',w,keys.join('.'),'got',got,'exp',exp,'parts',st.parts.map(p=>p.m).join('|'))}}
// sentence frames (verbs in sentences, docs/VERBS_ADJECTIVES_DESIGN.md): E.vform / E.frame, question particles by harmony
const frames=[['al','aor2q','alır mısın'],['al','abilq','alabilir miyim'],['al','di2q','aldın mı'],['al','iyor2q','alıyor musun'],['ye','acak1','yiyeceğim'],
['git','iyor1','gidiyorum'],['gör','aor2q','görür müsün'],['oku','di2q','okudun mu'],['iç','abilq','içebilir miyim'],['ye','imp','ye']];
for(const [w,f,exp] of frames){const got=E.vform(R(w,'verb'),f); if(got!==exp){bad++;console.log('FAIL frame',w,f,'got',got,'exp',exp)}}
const fr=[[E.frame(R('al','verb'),R('kahve','noun'),'acc','di1',1),'Kahveyi aldım.'],[E.frame(R('git','verb'),R('okul','noun'),'dat','acak1'),'Okula gideceğim.'],
[E.frame(R('git','verb'),R('İstanbul','noun'),'dat','iyor1'),"İstanbul'a gidiyorum."],[E.frame(R('al','verb'),R('kitap','noun'),'acc','abilq'),'Kitap alabilir miyim?']];
for(const [got,exp] of fr) if(got!==exp){bad++;console.log('FAIL frame',got,'exp',exp)}
console.log('frames',frames.length+fr.length);
console.log('cases',cases.length,'bad',bad);
// print parts for featured
for(const [w,k,en] of E.FEATURED){const r=E.ROOTS.find(x=>x.w===w);const st=E.build(r,k);console.log(st.parts.map(p=>p.m).join('·'),'|',en)}
console.log('items',E.ITEMS.size);
for(const r of E.RULES) console.log(r.id, E.POOL[r.id].length);
// options sanity
let st=E.newState(R('ev','noun'));console.log(E.options(st).join(','));
st=E.newState(R('gel','verb'));E.apply(st,'iyor');console.log(E.options(st).join(','));
// notes example
st=E.build(R('kitap','noun'),['p1s','loc']);console.log(JSON.stringify(st.steps.map(s=>s.notes)));
console.log(E.answersFor(E.ITEMS.get('c:dur')), E.answersFor(E.ITEMS.get('c:gül')));
console.log(E.check('Miami deki',["Miami’deki"]), E.check("miami'deki",["Miami’deki"]), E.check('gelmesını',['gelmesini']));
