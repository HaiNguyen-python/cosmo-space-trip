import fs from 'node:fs'; import vm from 'node:vm';
const SA={state:{hemi:'north'}}; const c={window:{SA},SA,console,Math,Date,JSON,Object,Array,String,Number,localStorage:{getItem(){return null},setItem(){}},navigator:{},document:{}}; vm.createContext(c);
for(const f of ['util','data'])vm.runInContext(fs.readFileSync('src/'+f+'.js','utf8'),c); SA.state={hemi:'north',moonSeen:{}}; vm.runInContext(fs.readFileSync('src/sky-today.js','utf8'),c);
const out=new Set();
for(const h of ['north','south']){SA.state.hemi=h;for(let y=2027;y<=2031;y++)for(let i=0;i<366;i++){const d=new Date(y,0,1+i,12);const s=SA.skyToday(d);s.events.forEach(e=>out.add(e.text));const m=s.moon;out.add('Tonight the Moon is '+m.look+': a '+m.name+'!');out.add("Tonight's Moon is a "+m.name+'.')}}
for(let n=1;n<8;n++)out.add('You have seen '+n+' of the 8 Moon shapes.');
for(const b of Object.values(SA.BODY))out.add('Drag to turn '+b.name.replace(/^The /,'the ')+', and tap the glowing pins!');
const old=fs.readFileSync('voice/extra-lines.txt','utf8'); const have=new Set(old.split(/\r?\n/)); const add=[...out].filter(x=>!have.has(x));
fs.writeFileSync('voice/extra-lines.txt',old.trimEnd()+'\n# Built from the date and from names (sky-today.js, viewer.js), 2027 to 2031\n'+add.join('\n')+'\n'); console.log(add.length,add.slice(0,5));
