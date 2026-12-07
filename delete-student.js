/* Admin can permanently delete a student who was added by mistake. Loaded by config.js. */
(function(){
var CFG=window.JEMS_CONFIG||{};
if(!window.supabase||!/^https?:/.test(CFG.url||''))return;
var sb=window.supabase.createClient(CFG.url,CFG.key,{auth:{autoRefreshToken:false}}),_v=V.stud;
V.stud=function(){var h=_v(),s=(S.es!=null&&S.role==='admin')?S.students[S.es]:null;
 return s?h+"<div class='card'><b>Delete this student</b><p class='mute'>Use this only if the student was added by mistake. It permanently removes their attendance, marks, fees, messages and login. If the student left the school, choose Left school above instead.</p><button class='btn ghost' onclick='delStud()'>Delete "+esc(s.n)+"</button></div>":h};
window.delStud=async function(){var s=S.students[S.es];if(!s||S.role!=='admin')return;
 if(!confirm('Delete '+s.n+' ('+s.id+') permanently? This cannot be undone.'))return;
 try{var r=await sb.rpc('delete_student',{sid:s._id});if(r.error)throw r.error;if(s.pp)sb.storage.from('photos').remove([s.pp]);
  toast('Student deleted');S.es=null;setTimeout(function(){location.reload()},500)}
 catch(e){console.error(e);toast('Could not delete: '+(e.message||'try again'))}};
})();
