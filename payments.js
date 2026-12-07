/* QR payments for activity charges (picnic, trips and so on). Loaded by config.js once the page has started. */
(function(){
var CFG=window.JEMS_CONFIG||{};
if(!window.supabase||!/^https?:/.test(CFG.url||''))return;
var sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{autoRefreshToken:false}}),CL=[],QR='';
async function q(p){var r=await p;if(r.error)throw r.error;return r.data}
async function all(t,c){var o=[],i=0;for(;;){var d=await q(sb.from(t).select(c).order('id').range(i,i+999));o=o.concat(d);if(d.length<1000)return o;i+=1000}}
function fail(e,m){console.error(e);toast(m||'Could not save. Try again.')}
async function loadX(){
 var K={};(await all('fees','id,kind')).forEach(function(r){K[r.id]=r.kind});S.fees.forEach(function(f){f.k=K[f._id]||'tuition'});
 CL=(await all('payment_claims','*')).map(function(r){return{id:r.id,fee:r.fee_id,ref:r.reference,st:r.status}});
 try{var u=await sb.storage.from('photos').createSignedUrl('settings/qr.png',3600);QR=(u.data&&u.data.signedUrl)||''}catch(e){QR=''}}
var _fin=fin;fin=function(r){_fin(r);loadX().then(function(){render()}).catch(console.error)};
if(S.in)loadX().then(function(){render()}).catch(console.error);
function img(){return QR?"<img src='"+esc(QR)+"' alt='UPI QR code' style='display:block;width:100%;max-width:240px;margin:8px auto;border-radius:8px;background:#fff'>":''}
function box(){
 if(S.office)return "<div class='card'><b>School fees</b><p class='mute'>Please pay this fee at the school office.</p><button class='btn ghost' onclick='S.office=0;render()'>Close</button></div>";
 if(S.qpay==null)return '';
 var f=S.fees[S.qpay],c=CL.filter(function(x){return x.fee===f._id}),p=c.filter(function(x){return x.st==='pending'})[0],rj=c.some(function(x){return x.st==='rejected'});
 return "<div class='card'><b>Pay "+esc(f.n)+"</b><div>"+rs(f.a)+"</div>"+img()+
  (p?"<p class='mute'>Reference "+esc(p.ref)+" sent. Waiting for the school to confirm.</p>":!QR?"<p class='mute'>The school has not added the QR yet. Please ask the school office.</p>":
  (rj?"<p class='mute'>Your last payment was not confirmed. Please check and try again.</p>":'')+
  "<p class='mute'>Scan the QR in any UPI app, pay "+rs(f.a)+", then enter the reference number shown for the payment.</p><label for='upr'>UPI reference number</label><input id='upr' autocomplete='off'><button class='btn' onclick='sendClaim()'>I have paid</button> ")+
  "<button class='btn ghost' onclick='S.qpay=null;render()'>Close</button></div>"}
function feeAddK(){return feeAdd().replace("<button class='btn' onclick='addFee()'>","<label for='fk'>Type</label><select id='fk'><option value='tuition'>School fee (paid at office)</option><option value='activity'>Activity or picnic (QR payment)</option></select><button class='btn' onclick='addFee()'>")}
function qrAdmin(){return "<h2>QR for activity payments</h2><div class='card'>"+(QR?img():"<div class='mute'>No QR uploaded yet.</div>")+"<label for='qrf'>Upload your UPI QR image</label><input id='qrf' type='file' accept='image/*'><button class='btn' onclick='upQR()'>Save QR</button></div>"}
function claimsAdmin(){var p=CL.filter(function(c){return c.st==='pending'});
 return "<h2>QR payments to confirm</h2>"+(p.length?p.map(function(c){var f=S.fees.filter(function(x){return x._id===c.fee})[0]||{n:'',a:0,st:''};
  return "<div class='card'><b>"+esc(f.n)+" \u2022 "+esc(stN(f.st))+"</b><div class='mute'>"+rs(f.a)+" \u2022 Ref "+esc(c.ref)+"</div><button class='btn sm' onclick=\"decide('"+c.id+"',true)\">Mark paid</button> <button class='btn sm ghost' onclick=\"decide('"+c.id+"',false)\">Not received</button></div>"}).join(''):"<div class='card mute'>Nothing waiting.</div>")}
V.fees=function(){
 if(S.pay!=null){var i=S.pay,f=S.fees[i];S.pay=null;if(f&&f.k==='activity'){S.qpay=i;S.office=0}else{S.office=1;S.qpay=null}}
 var h=viewFees2().replace('<h2>Fees</h2>','<h2>Fees</h2>'+box());
 return S.role==='admin'?h+feeAddK()+qrAdmin()+claimsAdmin():h};
addFee=async function(){var n=gv('fn'),a=+gv('fa2'),d=gv('fd')||'Soon',t=gv('fc2'),k=gv('fk')||'tuition';
 if(!n||!(a>0)){toast('Enter the fee name and amount');return}
 var L=S.students.filter(function(s){return!s.left&&(t==='All students'||s.c===t)});if(!L.length){toast('No students found');return}
 try{var rows=await q(sb.from('fees').insert(L.map(function(s){return{student_id:s._id,name:n,amount:a,due_date:d,kind:k}})).select('id,student_id')),B={};
  S.students.forEach(function(s){B[s._id]=s});
  rows.forEach(function(r){S.fees.push({_id:r.id,n:n,a:a,d:d,p:0,st:B[r.student_id].id,q:S.fees.length+1,k:k})});toast('Fee added for '+L.length+' students');render()}catch(e){fail(e)}};
window.upQR=function(){var f=document.getElementById('qrf').files[0];if(!f){toast('Choose the QR image first');return}
 var im=new Image();im.onload=function(){var s=Math.min(1,800/Math.max(im.width,im.height)),c=document.createElement('canvas'),x=c.getContext('2d');
  c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.drawImage(im,0,0,c.width,c.height);
  c.toBlob(async function(b){try{var r=await sb.storage.from('photos').upload('settings/qr.png',b,{upsert:true,contentType:'image/png'});if(r.error)throw r.error;
   var u=await sb.storage.from('photos').createSignedUrl('settings/qr.png',3600);QR=u.data.signedUrl;toast('QR saved');render()}catch(e){fail(e)}},'image/png')};
 im.onerror=function(){toast('That file is not an image')};im.src=URL.createObjectURL(f)};
window.sendClaim=async function(){var f=S.fees[S.qpay],r=gv('upr');
 if(!/^[A-Za-z0-9]{8,30}$/.test(r)){toast('Enter the UPI reference number (8 to 30 letters or numbers)');return}
 try{var m=ME(),row=await q(sb.from('payment_claims').insert({fee_id:f._id,student_id:m._id,reference:r}).select().single());
  CL.push({id:row.id,fee:row.fee_id,ref:row.reference,st:'pending'});toast('Sent. The school will confirm it.');render()}
 catch(e){fail(e,'Could not send. This reference may already be used.')}};
window.decide=async function(id,ok){try{await q(sb.rpc('approve_claim',{cid:id,ok:ok}));var c=CL.filter(function(x){return x.id===id})[0];c.st=ok?'approved':'rejected';
 if(ok){var f=S.fees.filter(function(x){return x._id===c.fee})[0];if(f){f.p=1;S.txn.push({id:'UPI '+c.ref,i:S.fees.indexOf(f),n:f.n,a:f.a,m:'UPI QR'})}}
 toast(ok?'Marked as paid':'Marked as not received');render()}catch(e){fail(e,e.message)}};
})();
