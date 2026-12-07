/* Screen changes: tick boxes for teacher classes, shorter login ID, and less shown to teachers and students. Loaded by config.js. */
(function(){
// ---- tick boxes for classes taught and class teacher ----
function sync(p){document.getElementById(p).value=[].map.call(document.querySelectorAll('.'+p+'k:checked'),function(x){return x.value}).join(', ')}
function grid(p,q,sel){var by={};S.classes.forEach(function(c){var g=parseInt(c.n);(by[g]=by[g]||[]).push(c.n)});
 return Object.keys(by).map(function(g){return "<div style='display:flex;align-items:center;gap:14px;margin:6px 0'><b style='width:70px'>Class "+g+"</b>"+by[g].map(function(n){return "<label style='display:flex;align-items:center;gap:4px;margin:0'><input type='checkbox' class='"+p+"k' value='"+n+"'"+(sel.indexOf(n)>-1?' checked':'')+" onchange=\"tickC('"+p+"','"+q+"',this)\" style='width:auto;margin:0'>"+n.split('-')[1]+"</label>"}).join('')+"</div>"}).join('')}
function pick(p,a,b){var A=a?a.split(/,\s*/).filter(Boolean):[],B=b?[b]:[];
 return "<label>Classes taught (tick all)</label>"+grid(p[0],'',A)+"<input type='hidden' id='"+p[0]+"' value='"+A.join(', ')+"'><label>Class teacher of (tick one)</label>"+grid(p[1],p[0],B)+"<input type='hidden' id='"+p[1]+"' value='"+B.join(', ')+"'>"}
window.tickC=function(p,q,el){if(q&&el.checked){[].forEach.call(document.querySelectorAll('.'+p+'k'),function(x){if(x!==el)x.checked=false});var t=document.querySelector('.'+q+'k[value="'+el.value+'"]');if(t){t.checked=true;sync(q)}}sync(p)};
var _st=V.staff;V.staff=function(){return _st()
 .replace(/<label for='cl(\d+)'>Classes taught<\/label><input id='cl\1' value='([^']*)'><label for='ct\1'>Class teacher of<\/label><input id='ct\1' value='([^']*)'>/g,function(m,i,a,b){return pick(['cl'+i,'ct'+i],a,b)})
 .replace(/<label for='tl'>[^<]*<\/label><input id='tl'><label for='tt'>[^<]*<\/label><input id='tt'[^>]*>/,function(){return pick(['tl','tt'],'','')})};
pcl=function(s){var ok=S.classes.map(function(c){return c.n}),bad=[],r=[];
 (s||'').split(/[,;\n]+/).forEach(function(x){x=x.trim().toUpperCase().replace(/^CLASS\s*/,'');if(!x)return;var m=/^(\d{1,2})\s*[- ]?\s*([A-D])$/.exec(x),c=m?m[1]+'-'+m[2]:x;if(ok.indexOf(c)>-1){if(r.indexOf(c)<0)r.push(c)}else bad.push(x)});
 if(bad.length)toast('Class not found: '+bad.join(', '));return r};
// ---- easier login ID: 1003 for a student, 101 for a teacher ----
var _dl=doLogin;doLogin=function(){var e=document.getElementById('li');if(e){var v=e.value.trim().toUpperCase().replace(/\s+/g,'');if(/^\d{4,6}$/.test(v))e.value='JEMS'+v;else if(/^\d{3}$/.test(v))e.value='STF'+v}return _dl()};
// ---- login screen: do not show the admin ID ----
var _l2=login2;login2=function(){_l2();var p=document.querySelector('#main p.mute');if(p)p.textContent='Enter the ID and password given by the school. The number alone works too.'};
// ---- teachers and students: no password change, no login history ----
var _ph=profHead;profHead=function(){var h=_ph();return S.role==='admin'?h:h.split(pwCard()).join('')};
var _me=V.me;V.me=function(){var h=_me();return S.role==='admin'?h:h.replace(/<div class="card"><b>Login history<\/b>(?:<div class="mute">[^<]*<\/div>)*<\/div>/,'')};
})();
