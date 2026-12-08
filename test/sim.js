// Mô phỏng: node test/sim.js — nạp thuật toán từ public/index.html và kiểm tra các ràng buộc
const vm=require('vm'),fs=require('fs'),path=require('path');
const html=fs.readFileSync(path.join(__dirname,'../public/index.html'),'utf8');
const code=html.match(/<script>([\s\S]*)<\/script>/)[1].replace(/^let db=/m,'var db=').replace(/,S=\{/,';var S={').replace(/^const D=/m,'var D=');
const el=()=>({hidden:0,innerHTML:'',value:''});
const ctx={document:{getElementById:el},addEventListener(){},location:{protocol:'http:'},fetch:async()=>({ok:1,status:200,json:async()=>({})}),alert(){},console};
vm.createContext(ctx);vm.runInContext(code+';this.__x={get db(){return db},get S(){return S}};',ctx);ctx.render=()=>{};
const seed=require('../seed'),{db,S}=ctx.__x;
const rnd=a=>()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const setup=(code,pts)=>{const s=seed.find(x=>x.code===code),d={...JSON.parse(JSON.stringify(s.data)),id:1,code,name:code};d.patients=pts.map((p,i)=>({id:i+1,name:'BN'+(i+1),date:S.date,staff:'',...p}));db.depts=[d];S.did=1;return d};
const run=d=>{vm.runInContext('auto()',ctx);return{its:d.sched[S.date]||[],carried:d.patients.filter(p=>p.carry)}};
const minOf=t=>{const[a,b]=t.split(':');return a*60+ +b};
function check(d,its,np,carried){const bad=[],st=Object.fromEntries(d.staff.map(s=>[s.name,s])),pr=n=>d.procs.find(p=>p.name===n);
 for(const i of its){if(!st[i.staff].procs.includes(i.proc))bad.push('sai chuyên môn');if(!d.shifts.some(([a,b])=>i.s>=a&&i.e<=b))bad.push('ngoài ca');
  if(i.s<i.req)bad.push('sớm hơn giờ yêu cầu');if(i.assist&&i.assist===i.staff)bad.push('phụ trùng chính');if(i.e-i.s!==pr(i.proc).dur)bad.push('sai thời lượng');
  if(i.assist&&(i.as!==i.e-pr(i.proc).free||i.e0!==i.as))bad.push('sai khung người phụ')}
 for(const s of d.staff){const iv=its.flatMap(i=>[...(i.staff===s.name?[[i.s,i.e0]]:[]),...(i.assist===s.name?[[i.as,i.e]]:[])]).sort((a,b)=>a[0]-b[0]);for(let k=1;k<iv.length;k++)if(iv[k][0]<iv[k-1][1])bad.push('trùng lịch '+s.name)}
 for(const p of d.procs.filter(p=>p.cap))for(let t=450;t<1110;t+=5)if(its.filter(i=>i.proc===p.name&&i.s<=t&&t<i.e).length>p.cap)bad.push('vượt số máy');
 if(its.length+carried.length!==np)bad.push('mất/nhân đôi bệnh nhân');
 if(new Set(its.map(i=>i.pid)).size!==its.length)bad.push('một BN nhiều lịch');return[...new Set(bad)]}
let pass=0,fail=0;const T=(name,ok,info='')=>{ok?pass++:fail++;console.log((ok?'✔ ':'✘ ')+name+(info?'  → '+info:''))};
const rand=(code,n,seed_)=>{const r=rnd(seed_),d0=seed.find(x=>x.code===code).data,P=d0.procs;return Array.from({length:n},()=>({time:String(7+(r()*10|0)).padStart(2,'0')+':'+['00','15','30','45'][r()*4|0],proc:P[r()*P.length|0].name}))};
for(const code of['PHCN','YHCT'])for(const n of[20,60,120,250])for(const sd of[1,2,3]){const pts=rand(code,n,sd*100+n),d=setup(code,pts),{its,carried}=run(d),b=check(d,its,n,carried);
 T(`${code} ngẫu nhiên ${n} BN (seed ${sd})`,!b.length,b.length?b.join('; '):`xếp ${its.length}, dời ${carried.length}, đổi giờ ${its.filter(i=>i.s!==i.req).length}, có người phụ ${its.filter(i=>i.assist).length}`)}
{let d=setup('YHCT',Array.from({length:40},()=>({time:'07:30',proc:'Cấy chỉ'})));const{its,carried}=run(d);T('40 BN cấy chỉ cùng 7:30: 14 BN đúng giờ, số còn lại xếp vào ca trống phía sau',!check(d,its,40,carried).length&&its.filter(i=>i.s===450).length===14&&carried.length===0,`đúng 7:30: ${its.filter(i=>i.s===450).length}, đổi giờ: ${its.filter(i=>i.s!==i.req).length}`)}
{let d=setup('YHCT',Array.from({length:300},()=>({time:'07:30',proc:'Cấy chỉ'})));const{its,carried}=run(d);T('Quá tải thật: 300 BN cấy chỉ (tối đa 14×16=224 suất/ngày) → phần dư dời sang ngày mai',!check(d,its,300,carried).length&&its.length===224&&carried.length===76&&d.patients.filter(p=>p.carry).every(p=>p.date>S.date),`xếp ${its.length}, dời ${carried.length}`)}
{let d=setup('YHCT',Array.from({length:15},()=>({time:'08:00',proc:'Xông hơi thuốc'})));const{its,carried}=run(d);T('Xông hơi: 15 BN cùng 8:00, tối đa 10 máy',!check(d,its,15,carried).length&&its.filter(i=>i.s===480).length===10,`8:00 xếp ${its.filter(i=>i.s===480).length}, 5 BN còn lại xếp sau`)}
{let d=setup('YHCT',[{time:'12:00',proc:'Cấy chỉ'}]);const{its}=run(d);T('Qua giờ nghỉ trưa: cấy chỉ 30p yêu cầu 12:00 → 13:30',its[0]&&its[0].s===810)}
{let d=setup('YHCT',[{time:'16:50',proc:'Điện châm'}]);const{its,carried}=run(d);T('Yêu cầu muộn 16:50 điện châm 25p → dời sang ngày mai',!its.length&&carried.length===1&&d.patients[0].date>S.date)}
{let d=setup('YHCT',[{time:'09:00',proc:'Điện châm',staff:'Hoàng Thị Tâm'}]);const{its}=run(d);T('Ưu tiên nhân viên được chọn khi rảnh',its[0]&&its[0].staff==='Hoàng Thị Tâm'&&its[0].s===540)}
{const P=[{time:'09:00',proc:'Điện châm',staff:'Hoàng Thị Tâm'},{time:'09:00',proc:'Điện châm',staff:'Hoàng Thị Tâm'}];let d=setup('YHCT',P);const{its}=run(d);T('NV ưu tiên bận → chuyển sang NV khác, không đổi giờ',its.length===2&&its[0].staff!==its[1].staff&&its.every(i=>i.s===540))}
{let d=setup('YHCT',[{time:'09:00',proc:'Điện châm'}]);d.staff=d.staff.slice(0,1);const{its}=run(d);T('Thiếu người phụ: vẫn xếp, NV chính làm trọn 25 phút',its.length===1&&!its[0].assist&&its[0].e0===its[0].e)}
{let d=setup('YHCT',[{time:'09:00',proc:'Điện châm'},{time:'09:05',proc:'Thủy châm'},{time:'09:10',proc:'Chườm ngải'}]);const{its,carried}=run(d);const a=its.filter(i=>i.assist).length;T('Người phụ cho điện châm / thủy châm / chườm ngải',!check(d,its,3,carried).length&&a===3,`${a}/3 ca có người phụ`)}
{let d=setup('PHCN',rand('PHCN',80,7));let r1=run(d),k1=JSON.stringify(r1.its);d.patients.forEach(p=>{p.date=S.date;p.carry=false});const k2=JSON.stringify(run(d).its);T('Chạy sắp xếp 2 lần cho kết quả giống nhau, không nhân đôi',k1===k2)}
{let d=setup('YHCT',Array.from({length:14},(_,i)=>({time:'08:00',proc:'Xoa bóp bấm huyệt'})));const{its}=run(d);T('Cân bằng tải: 14 ca xoa bóp cùng giờ chia đều cho 14 người',new Set(its.map(i=>i.staff)).size===14)}
{let d=setup('YHCT',[{time:'09:00',proc:'Cấy chỉ'},{time:'09:00',proc:'Cấy chỉ'}]);const{its}=run(d);ctx.tmp={d,its,i:its[0]};const r=vm.runInContext("tryAt(tmp.d,tmp.its,tmp.d.procs.find(p=>p.name==='Cấy chỉ'),tmp.i.s+10,tmp.its[1].staff,tmp.i)",ctx);T('Sửa tay: từ chối đổi giờ gây trùng lịch (AC09)',r===null)}
console.log(`\nKết quả: ${pass} đạt, ${fail} lỗi`);process.exit(fail?1:0);
