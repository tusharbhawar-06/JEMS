/* School leadership: saved in the database, editable by the admin. Loaded by config.js. */
(function(){
var CFG=window.JEMS_CONFIG||{};
if(!window.supabase||!/^https?:/.test(CFG.url||''))return;
var sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{autoRefreshToken:false}});
async function q(p){var r=await p;if(r.error)throw r.error;return r.data}
function fail(e,m){console.error(e);toast(m||'Could not save. Try again.')}
async function loadL(){
 var rows=await q(sb.from('leadership').select('*').order('sort_order').order('id')),ps=rows.filter(function(r){return r.photo_path}),U={};
 if(ps.length){var s=await sb.storage.from('photos').createSignedUrls(ps.map(function(r){return r.photo_path}),3600);(s.data||[]).forEach(function(z,i){if(z.signedUrl)U[ps[i].id]=z.signedUrl})}
 S.team=rows.map(function(r){return{_id:r.id,r:r.role,n:r.name,p:U[r.id]||'',pp:r.photo_path,o:r.sort_order}})}
var _fin=fin;fin=function(r){_fin(r);loadL().then(function(){render()}).catch(console.error)};
if(S.in)loadL().then(function(){render()}).catch(console.error);
V.school=function(){var ad=S.role==='admin';
 var T=S.team.map(function(t,i){return ad?`<div class='card'><div class='row' style='justify-content:flex-start;gap:14px'>${av(t.p,t.r)}<div style='flex:1'><label for='tr${i}'>Role</label><input id='tr${i}' value='${esc(t.r)}'><label for='tn${i}'>Name</label><input id='tn${i}' value='${esc(t.n)}' placeholder='Name'><input id='ph${i}' type='file' accept='image/*' onchange='pickPh(${i})'></div></div><button class='btn sm' onclick='svN(${i})'>Save</button> <button class='btn sm ghost' onclick='mvL(${i},-1)'>Move up</button> <button class='btn sm ghost' onclick='mvL(${i},1)'>Move down</button> <button class='btn sm ghost' onclick='delL(${i})'>Remove</button></div>`:`<div class='card tc'>${av(t.p,t.r)}<b>${esc(t.r)}</b><div class='mute'>${t.n?esc(t.n):'Name coming soon'}</div></div>`});
 return `<img src='${IMG.b}' alt='Jagadguru school building' style='width:100%;border-radius:18px;display:block;box-shadow:0 8px 24px rgba(16,20,43,.25)'><h2>About our school</h2><div class='card'><b>Jagadguru English Medium School, Dehugoan</b><p class='mute' style='margin:6px 0 0'>Teaching students since 2011. Run by Sakore Shikshan Sanstha.</p></div><h2>Our leadership</h2>`+(ad?T.join(''):`<div class='grid'>${T.join('')}</div>`)+(ad?`<div class='card'><label for='nr'>Add another role</label><input id='nr' placeholder='e.g. Sports captain'><button class='btn' onclick='addRole()'>Add</button><p class='mute'>New roles are added at the bottom. Use Move up to change the order.</p></div>`:'')+facList()};
svN=async function(i){var t=S.team[i],r=gv('tr'+i),n=gv('tn'+i);if(!r){toast('Enter the role');return}
 try{await q(sb.from('leadership').update({role:r,name:n}).eq('id',t._id));t.r=r;t.n=n;toast('Saved');render()}catch(e){fail(e)}};
addRole=async function(){var r=gv('nr');if(!r){toast('Enter the role');return}var m=S.team.length?Math.max.apply(null,S.team.map(function(t){return t.o||0}))+1:1;
 try{var x=await q(sb.from('leadership').insert({role:r,sort_order:m}).select().single());S.team.push({_id:x.id,r:x.role,n:'',p:'',o:x.sort_order});toast('Role added at the bottom');render()}catch(e){fail(e)}};
window.mvL=async function(i,d){var j=i+d;if(j<0||j>=S.team.length)return;var a=S.team[i],b=S.team[j];
 try{await q(sb.from('leadership').upsert([{id:a._id,role:a.r,name:a.n,photo_path:a.pp||null,sort_order:b.o},{id:b._id,role:b.r,name:b.n,photo_path:b.pp||null,sort_order:a.o}]));
  var t=a.o;a.o=b.o;b.o=t;S.team[i]=b;S.team[j]=a;render()}catch(e){fail(e)}};
window.delL=async function(i){var t=S.team[i];if(!confirm('Remove '+t.r+'?'))return;
 try{await q(sb.from('leadership').delete().eq('id',t._id));if(t.pp)sb.storage.from('photos').remove([t.pp]);S.team.splice(i,1);toast('Removed');render()}catch(e){fail(e)}};
pickPh=function(i){if(S.role!=='admin'){toast('Only the admin can add photos');return}var f=document.getElementById('ph'+i).files[0];if(!f)return;var t=S.team[i],im=new Image();
 im.onload=function(){var s=Math.min(1,300/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*s);c.height=Math.round(im.height*s);c.getContext('2d').drawImage(im,0,0,c.width,c.height);
  c.toBlob(async function(b){var path='leadership/'+t._id+'.jpg';try{var u=await sb.storage.from('photos').upload(path,b,{upsert:true,contentType:'image/jpeg'});if(u.error)throw u.error;
   await q(sb.from('leadership').update({photo_path:path}).eq('id',t._id));t.pp=path;t.p=c.toDataURL('image/jpeg',.8);toast('Photo added');render()}catch(e){fail(e)}},'image/jpeg',.8)};
 im.onerror=function(){toast('That file is not an image')};im.src=URL.createObjectURL(f)};
})();
