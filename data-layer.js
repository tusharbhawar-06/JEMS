/* Jagadguru School App: Supabase data layer. Loaded after the main script; it replaces the demo storage with the real backend. */
(function(){
var CFG=window.JEMS_CONFIG||{},sb=null,CN={},CI={},SU={},SC={},AM={},AT={};
try{if(window.supabase&&/^https?:/.test(CFG.url||''))sb=window.supabase.createClient(CFG.url,CFG.key)}catch(e){}
function fail(e,m){console.error(e);toast(m||'Could not save. Check your connection and try again.')}
async function Jq(p){var r=await p;if(r.error)throw r.error;return r.data}
async function Ja(t,o,f){var out=[],i=0;for(;;){var b=sb.from(t).select('*');if(f)b=f(b);o.split(',').forEach(function(c){b=b.order(c)});var d=await Jq(b.range(i,i+999));out=out.concat(d);if(d.length<1000)return out;i+=1000}}
function fmt(t){var d=new Date(t);return d.toLocaleDateString('en-IN',{day:'numeric',month:'short'})+', '+d.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}
function toISO(s){s=(s||'').trim();if(!s)return null;if(/^\d{4}-\d{2}-\d{2}$/.test(s))return s;var d=new Date(s);return isNaN(d)?null:d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function nextCode(p,L,s){var m=s;L.forEach(function(x){var n=parseInt(x.id.slice(p.length),10);if(n>=m)m=n+1});return p+m}
var LT={transferred:'Transferred',passed_out:'Passed out',left:'Left school'};
function mapSt(r){var n=CN[r.class_id]||'',lf=r.status!=='active',o={_id:r.id,n:r.full_name,a:'P',c:lf?(r.status==='passed_out'?'Passed out':'Left'):n,oc:n,id:r.code,roll:r.roll_no||'',dob:r.dob?new Date(r.dob+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}):'',bg:r.blood_group||'',par:r.parent_name||'',p:'',pp:r.photo_path,pw:r.user_id?1:0,left:lf?1:0,lt:LT[r.status]||''};SU[r.id]=SC[r.code]=o;return o}
function mapSf(r){return{_id:r.id,n:r.full_name,r:r.subject||'Teacher',id:r.code,q:r.qualification||'',x:r.experience||'',p:'',pp:r.photo_path,pw:r.user_id?1:0,left:r.status==='left'?1:0,cls:[],ct:''}}
function addAtt(r){var s=SU[r.student_id];if(!s)return;if(r.day===dkey())s.a=r.status;var c=s.oc||s.c,n=s.id.slice(4);S.att[r.day]=S.att[r.day]||{};var e=S.att[r.day][c]=S.att[r.day][c]||{A:[],L:[]};if(r.status==='A'&&e.A.indexOf(n)<0)e.A.push(n);if(r.status==='L'&&e.L.indexOf(n)<0)e.L.push(n)}
async function loadAtt(mo){AM[mo]=1;var z=new Date(+mo.slice(0,4),+mo.slice(5,7),1),b=z.getFullYear()+'-'+('0'+(z.getMonth()+1)).slice(-2)+'-01';(await Ja('attendance','id',function(x){return x.gte('day',mo+'-01').lt('day',b)})).forEach(addAtt)}
function grp(rows,k,f){var o={};rows.forEach(function(x){var v=f(x);if(v)(o[x[k]]=o[x[k]]||[]).push(v)});return o}
async function loadAll(){
 var cl=await Ja('classes','id');CN={};CI={};cl.forEach(function(c){var n=c.grade+'-'+c.division;CN[c.id]=n;CI[n]=c.id});
 S.classes=Object.keys(CI).sort(function(a,b){return parseInt(a)-parseInt(b)||(a<b?-1:1)}).map(function(n){return{n:n}});SU={};SC={};AM={};S.att={};
 var R=await Promise.all([Ja('students','id'),Ja('staff','id'),Ja('staff_classes','staff_id,class_id'),Ja('homework','id'),Ja('homework_done','homework_id,student_id'),Ja('notices','id'),Ja('notice_reads','notice_id,student_id'),Ja('fees','id'),Ja('payments','id'),Ja('marks','id'),Ja('timetable','id'),Ja('messages','id')]);
 var dsc=function(a,b){return a.created_at<b.created_at?1:-1},asc=function(a,b){return a.created_at<b.created_at?-1:1};
 S.students=R[0].map(mapSt);S.staff=R[1].map(mapSf);
 R[2].forEach(function(x){var t=S.staff.filter(function(z){return z._id===x.staff_id})[0];if(t){t.cls.push(CN[x.class_id]);if(x.is_class_teacher)t.ct=CN[x.class_id]}});
 var code=function(x){return SU[x.student_id]&&SU[x.student_id].id},dm=grp(R[4],'homework_id',code),nm=grp(R[6],'notice_id',code);
 S.hw=R[3].sort(dsc).map(function(r){return{_id:r.id,c:CN[r.class_id],s:r.subject,t:r.description,d:r.due_date||'',dn:dm[r.id]||[]}});
 S.notices=R[5].sort(dsc).map(function(r){return{_id:r.id,t:r.title,b:r.body||'',d:fmt(r.created_at),g:r.class_id?CN[r.class_id]:'Whole school',u:r.urgent?1:0,rd:nm[r.id]||[]}});
 var fi={};S.fees=R[7].sort(asc).map(function(r,i){fi[r.id]=i;return{_id:r.id,n:r.name,a:+r.amount,d:r.due_date||'',p:r.paid?1:0,st:SU[r.student_id]?SU[r.student_id].id:'',q:i+1}});
 S.txn=R[8].filter(function(p){return fi[p.fee_id]!=null}).map(function(p,i){var f=S.fees[fi[p.fee_id]];return{id:p.gateway_ref||'TXN'+(1001+i),i:fi[p.fee_id],n:f.n,a:+p.amount,m:p.method||''}});
 S.marks=R[9].filter(function(r){return SU[r.student_id]}).map(function(r){return{n:SU[r.student_id].n,e:r.exam,s:r.subject,m:+r.marks,x:+r.out_of}});
 S.tms={};R[10].forEach(function(r){var c=CN[r.class_id],d=S.tms[c]=S.tms[c]||{},a=d[r.day]=d[r.day]||defBlank();while(a.length<r.period)a.push({t:'',s:'',h:''});a[r.period-1]={t:r.start_time||'',s:r.subject||'',h:r.teacher_name||''}});
 S.msgs=R[11].sort(asc).map(function(r){return{_id:r.id,s:SU[r.student_id]?SU[r.student_id].id:'',f:r.sender==='parent'?'p':'t',x:r.body,t:fmt(r.created_at)}});
 try{var ps=[].concat(S.students,S.staff).filter(function(x){return x.pp});if(ps.length){var sg=await sb.storage.from('photos').createSignedUrls(ps.map(function(x){return x.pp}),3600);(sg.data||[]).forEach(function(z,i){if(z.signedUrl)ps[i].p=z.signedUrl})}}catch(e){console.error(e)}
 if(!S.fresh){S.fresh=1;S.ach=[];S.docs=[];S.adm=[];S.leaves=[];S.early=[];S.inc=[];S.pick=[];S.fb=[];S.ptm=[];S.mats=[];S.ev=[];S.gal=[];S.books.forEach(function(b){b.to=null});S.clubs.forEach(function(c){c.m=[]})}
 await loadAtt(dkey().slice(0,7));LD=true}
async function afterAuth(u){var p=await Jq(sb.from('profiles').select('*').eq('id',u.id).maybeSingle());
 if(!p){await sb.auth.signOut();toast('This login has no school profile. Ask the admin.');return}
 S.uid=p.user_code;await loadAll();fin(p.role==='student'?'parent':p.role)}
async function mkLogin(action,role,code){var r=await sb.functions.invoke('manage-user',{body:{action:action,role:role,code:code}});if(r.error){var m=r.error.message;try{m=(await r.error.context.json()).error||m}catch(e){}throw new Error(m)}return r.data}
// ---- sign in and out ----
doLogin=async function(){var id=gv('li').toUpperCase(),pw=document.getElementById('lw').value;
 if(!sb){toast('Add your Supabase URL and key in config.js');return}if(!id||!pw){toast('Enter your ID and password');return}
 if(TRY>=5){toast('Too many tries. Reload the page');return}
 var r=await sb.auth.signInWithPassword({email:id.toLowerCase()+'@jems.school',password:pw});
 if(r.error){TRY++;toast('Wrong ID or password');return}TRY=0;toast('Loading school data...');
 try{await afterAuth(r.data.user)}catch(e){fail(e,'Could not load school data')}};
window.logout=function(){sb.auth.signOut().finally(function(){S.in=0;S.students=[];S.staff=[];render()})};
chMy=async function(){var o=document.getElementById('pw0').value,n=document.getElementById('pw1').value;if(n.length<6){toast('Use 6 or more characters');return}
 var r=await sb.auth.signInWithPassword({email:S.uid.toLowerCase()+'@jems.school',password:o});if(r.error){toast('Current password is wrong');return}
 var u=await sb.auth.updateUser({password:n});toast(u.error?u.error.message:'Password changed');if(!u.error)render()};
var _ph=profHead;profHead=function(){return S.role==='admin'?"<div class='card'><b>School Admin</b><div class='mute'>Admin</div></div>"+pwCard():_ph()};
dayReset=function(){};
ME=function(){return S.students.filter(function(s){return s.id===S.uid})[0]||S.students[0]||{n:'',c:'',id:'',a:'P'}};
MT=function(){return S.staff.filter(function(s){return s.id===S.uid})[0]||S.staff[0]||{n:'',id:'',cls:[],r:'',p:''}};
av=function(p,r){return(typeof p==='string'&&(p.indexOf('data:image/')===0||p.indexOf('https://')===0))?"<img class='av' alt='' src='"+esc(p)+"'>":"<div class='av'>"+esc(r.charAt(0))+"</div>"};
// ---- attendance ----
var _rec=recAtt;recAtt=function(cls){_rec(cls);clearTimeout(AT[cls]);AT[cls]=setTimeout(async function(){try{var rows=S.students.filter(function(s){return s.c===cls&&!s.left}).map(function(s){return{student_id:s._id,day:dkey(),status:s.a}});if(rows.length)await Jq(sb.from('attendance').upsert(rows,{onConflict:'student_id,day'}))}catch(e){fail(e,'Attendance not saved')}},700)};
var _va=viewArep;V.arep=function(){var mo=S.am||dkey().slice(0,7);if(!AM[mo])loadAtt(mo).then(function(){render()}).catch(function(e){AM[mo]=0;fail(e)});return _va()};
// ---- homework ----
addHw2=async function(){var t=gv('ht'),c=gv('hc'),s=gv('hs'),d=gv('hd')||'Next class';if(!t){toast('Write the homework first');return}if(!c){toast('You have no classes assigned');return}
 try{var r=await Jq(sb.from('homework').insert({class_id:CI[c],subject:s,description:t,due_date:d}).select().single());S.hw.unshift({_id:r.id,c:c,s:s,t:t,d:d,dn:[]});toast('Homework posted');render()}catch(e){fail(e)}};
tgl2=async function(i){var h=S.hw[i],m=ME(),j=(h.dn=h.dn||[]).indexOf(m.id);try{if(j>-1){await Jq(sb.from('homework_done').delete().match({homework_id:h._id,student_id:m._id}));h.dn.splice(j,1)}else{await Jq(sb.from('homework_done').insert({homework_id:h._id,student_id:m._id}));h.dn.push(m.id)}render()}catch(e){fail(e)}};
// ---- notices ----
async function postN(t,b,c,u){var r=await Jq(sb.from('notices').insert({class_id:c&&c!=='Whole school'?CI[c]:null,title:t,body:b,urgent:!!u}).select().single());S.notices.unshift({_id:r.id,t:t,b:b,d:fmt(r.created_at),g:c||'Whole school',u:u?1:0,rd:[]})}
addN2=async function(){var t=gv('nt');if(!t){toast('Add a title first');return}try{await postN(t,gv('nb'),gv('ng'),document.getElementById('nu').checked);toast('Notice sent');render()}catch(e){fail(e)}};
alertAll=async function(){var n=gv('ea');if(!n){toast('Write the alert');return}try{await postN('Emergency alert',n,null,1);toast('Alert sent to all parents');render()}catch(e){fail(e)}};
ttNote=function(){postN('Timetable updated','The timetable for Class '+S.tc+' was changed. Please check it.',S.tc,0).catch(console.error)};
rd2=async function(i){var n=S.notices[i],m=ME();try{await Jq(sb.from('notice_reads').insert({notice_id:n._id,student_id:m._id}));(n.rd=n.rd||[]).push(m.id);render()}catch(e){fail(e)}};
// ---- fees: payments are recorded by the server only ----
addFee=async function(){var n=gv('fn'),a=+gv('fa2'),d=gv('fd')||'Soon',t=gv('fc2');if(!n||!(a>0)){toast('Enter the fee name and amount');return}
 var L=S.students.filter(function(s){return!s.left&&(t==='All students'||s.c===t)});if(!L.length){toast('No students found');return}
 try{var rows=await Jq(sb.from('fees').insert(L.map(function(s){return{student_id:s._id,name:n,amount:a,due_date:d}})).select());rows.forEach(function(r){S.fees.push({_id:r.id,n:n,a:a,d:d,p:0,st:SU[r.student_id].id,q:S.fees.length+1})});toast('Fee added for '+L.length+' students');render()}catch(e){fail(e)}};
payGo=function(){S.pay=null;toast('Online payment is not connected yet. Please pay at the school office.');render()};
// ---- marks ----
async function putMarks(rows){await Jq(sb.from('marks').upsert(rows,{onConflict:'student_id,exam,subject'}));rows.forEach(function(r){var st=SU[r.student_id];S.marks=S.marks.filter(function(z){return!(z.n===st.n&&z.e===r.exam&&z.s===r.subject)});S.marks.push({n:st.n,e:r.exam,s:r.subject,m:r.marks,x:r.out_of})})}
saveMk=async function(){var e=gv('me'),su=gv('ms2'),x=+gv('mx'),rows=[];if(!(x>0)){toast('Enter the total marks');return}
 S.students.filter(function(s){return s.c===S.mc}).forEach(function(st,i){var v=gv('mk'+i),m=+v;if(v!==''&&m>=0&&m<=x)rows.push({student_id:st._id,exam:e,subject:su,marks:m,out_of:x})});
 if(!rows.length){toast('Enter some marks first');return}try{await putMarks(rows);toast('Saved marks for '+rows.length+' students');render()}catch(er){fail(er)}};
addM=async function(){var v=gv('rm'),m=+v,n=gv('rn'),e=gv('re'),su=gv('rs'),st=S.students.filter(function(s){return s.n===n&&MC().indexOf(s.c)>-1})[0];
 if(v===''||!(m>=0&&m<=50)||!st){toast('Enter marks from 0 to 50');return}try{await putMarks([{student_id:st._id,exam:e,subject:su,marks:m,out_of:50}]);toast('Marks saved');render()}catch(er){fail(er)}};
// ---- timetable ----
async function putTT(c,map){var id=CI[c],ds=Object.keys(map).map(Number),rows=[];await Jq(sb.from('timetable').delete().eq('class_id',id).in('day',ds));
 ds.forEach(function(d){map[d].forEach(function(p,i){if((p.s||p.t||p.h)&&i<8)rows.push({class_id:id,day:d,period:i+1,start_time:p.t||null,subject:p.s||null,teacher_name:p.h||null})})});if(rows.length)await Jq(sb.from('timetable').insert(rows))}
saveTT=async function(){var d=curDay(),a=readTT(),m={};m[d]=a;try{await putTT(S.tc,m);S.tms[S.tc]=S.tms[S.tc]||{};S.tms[S.tc][d]=a;ttNote();toast('Timetable saved');render()}catch(e){fail(e)}};
allTT=async function(){var a=readTT(),m={};for(var d=0;d<6;d++)m[d]=JSON.parse(JSON.stringify(a));try{await putTT(S.tc,m);S.tms[S.tc]=m;ttNote();toast('Copied to all days');render()}catch(e){fail(e)}};
cpTT=async function(){var s=gv('cf2');if(!S.tms[s]){toast('That class has no timetable yet');return}var m={};for(var d=0;d<6;d++)m[d]=JSON.parse(JSON.stringify(S.tms[s][d]||[]));try{await putTT(S.tc,m);S.tms[S.tc]=m;ttNote();toast('Timetable copied');render()}catch(e){fail(e)}};
// ---- chat ----
send2=async function(){var v=gv('cm');if(!v||!S.csid)return;var st=SC[S.csid],par=S.role==='parent';try{var r=await Jq(sb.from('messages').insert({student_id:st._id,sender:par?'parent':'teacher',body:v}).select().single());S.msgs.push({_id:r.id,s:S.csid,f:par?'p':'t',x:v,t:fmt(r.created_at)});render()}catch(e){fail(e)}};
// ---- admin: students, staff and logins ----
rpw=async function(k,i){var u=(k===1?S.students:S.staff)[i];try{var l=await mkLogin(u.pw?'reset':'create',k===1?'student':'teacher',u.id);u.pw=1;S.cred={n:u.n,id:u.id,pw:l.password};toast('Login ready');render()}catch(e){fail(e,e.message)}};
addS2=async function(){var n=gv('sn'),c=gv('sc1')+'-'+gv('sd1'),par=gv('sp');if(!n){toast('Enter the student name');return}var code=nextCode('JEMS',S.students,1001);
 try{var r=await Jq(sb.from('students').insert({code:code,full_name:n,class_id:CI[c],roll_no:S.students.filter(function(s){return s.c===c}).length+1,parent_name:par||null}).select().single()),o=mapSt(r);S.students.push(o);
  try{var l=await mkLogin('create','student',code);o.pw=1;S.cred={n:n,id:code,pw:l.password}}catch(e){fail(e,'Student saved, but the login failed: '+e.message)}toast('Student admitted');render()}catch(e){fail(e)}};
impGo=async function(){var out=[],bad=0,lines=gv('imt').split(/\r?\n/);toast('Working. Please wait...');
 for(var k=0;k<lines.length;k++){var p=lines[k].split(',').map(function(x){return x.trim()});if(!p[0]||p[0].toLowerCase()==='name')continue;var c=(p[1]||'').toUpperCase();if(!CI[c]){bad++;continue}
  try{var code=nextCode('JEMS',S.students,1001),r=await Jq(sb.from('students').insert({code:code,full_name:p[0],class_id:CI[c],roll_no:S.students.filter(function(s){return s.c===c}).length+1,parent_name:p[2]||null,parent_mobile:p[2]||null}).select().single()),o=mapSt(r);S.students.push(o);var l=await mkLogin('create','student',code);o.pw=1;out.push({n:p[0],c:c,id:code,pw:l.password})}catch(e){bad++}}
 S.cl=out;toast('Added '+out.length+' students'+(bad?', skipped '+bad+' lines':''));render()};
lgGo=async function(){var out=[],L=S.students.filter(function(s){return s.c===S.lc&&!s.pw});if(!L.length){toast('Everyone in this class already has a login');return}toast('Working. Please wait...');
 for(var k=0;k<L.length;k++){try{var l=await mkLogin('create','student',L[k].id);L[k].pw=1;out.push({n:L[k].n,c:L[k].c,id:L[k].id,pw:l.password})}catch(e){}}S.cl=out;toast('Created '+out.length+' logins');render()};
saveStud=async function(){var i=S.es,s=S.students[i],o=s.n,c=gv('ec')+'-'+gv('ed'),st=gv('es'),f={full_name:gv('en')||o,class_id:CI[c],roll_no:parseInt(gv('er'),10)||null,dob:toISO(gv('eb')),blood_group:gv('eg')||null,parent_name:gv('ep')||null,status:st==='Active'?'active':st==='Transferred'?'transferred':'left'};
 try{var r=await Jq(sb.from('students').update(f).eq('id',s._id).select().single()),n=mapSt(r);n.a=s.a;n.p=s.p;S.students[i]=n;if(o!==n.n)S.marks.forEach(function(z){if(z.n===o)z.n=n.n});S.es=null;toast('Saved');render()}catch(e){fail(e)}};
saveStaff=async function(){var i=S.et,t=S.staff[i],f={full_name:gv('tn2')||t.n,subject:gv('tr2')||t.r,qualification:gv('tq2')||null,experience:gv('tx2')||null,status:gv('ts2')==='Left school'?'left':'active'};
 try{await Jq(sb.from('staff').update(f).eq('id',t._id));t.n=f.full_name;t.r=f.subject;t.q=f.qualification||'';t.x=f.experience||'';t.left=f.status==='left'?1:0;S.et=null;toast('Saved');render()}catch(e){fail(e)}};
async function putCls(t,cl,ct){await Jq(sb.from('staff_classes').delete().eq('staff_id',t._id));if(cl.length)await Jq(sb.from('staff_classes').insert(cl.map(function(c){return{staff_id:t._id,class_id:CI[c],is_class_teacher:c===ct}})));t.cls=cl;t.ct=ct}
svC=async function(i){var cl=pcl(gv('cl'+i)),ct=pcl(gv('ct'+i))[0]||'';if(ct&&cl.indexOf(ct)<0)cl.push(ct);try{await putCls(S.staff[i],cl,ct);toast('Classes saved');render()}catch(e){fail(e)}};
addT3=async function(){var n=gv('tn');if(!n){toast('Enter the name');return}var code=nextCode('STF',S.staff,101),cl=pcl(gv('tl')),ct=pcl(gv('tt'))[0]||'',f={code:code,full_name:n,subject:gv('tr')||'Teacher',qualification:gv('tq')||null,experience:gv('tx')||null};if(ct&&cl.indexOf(ct)<0)cl.push(ct);
 try{var o=mapSf(await Jq(sb.from('staff').insert(f).select().single()));S.staff.push(o);await putCls(o,cl,ct);var l=await mkLogin('create','teacher',code);o.pw=1;S.cred={n:n,id:code,pw:l.password};toast('Staff member added');render()}catch(e){fail(e,e.message)}};
promGo=async function(){try{for(var g=10;g>=1;g--)for(var d of['A','B','C','D']){var from=CI[g+'-'+d],to=CI[(g+1)+'-'+d];if(!from||(g<10&&!to))continue;await Jq(sb.from('students').update(g===10?{status:'passed_out'}:{class_id:to}).eq('class_id',from).eq('status','active'))}
 S.pa=0;await loadAll();toast('Students promoted');render()}catch(e){fail(e,'Promotion stopped part-way. Reload and check the classes.')}};
setPh=function(k,i,id){if(S.role!=='admin'){toast('Only the admin can add photos');return}var f=document.getElementById(id).files[0];if(!f)return;
 shrink(f,async function(d){var u=(k===1?S.students:S.staff)[i],path=(k===1?'students/':'staff/')+u.id+'.jpg';try{var b=await(await fetch(d)).blob(),up=await sb.storage.from('photos').upload(path,b,{upsert:true,contentType:'image/jpeg'});if(up.error)throw up.error;await Jq(sb.from(k===1?'students':'staff').update({photo_path:path}).eq('id',u._id));u.p=d;toast('Photo added');render()}catch(e){fail(e)}})};
// ---- start: restore an existing session ----
if(sb)sb.auth.getSession().then(function(s){if(s.data.session)return afterAuth(s.data.session.user)}).catch(console.error);else LD=true;
})();
