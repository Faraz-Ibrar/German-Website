/* Multiple word lists: presets (Difficult, Exam, Verbs, Daily
 * speaking, Favorites) + custom lists. The Difficult list keeps its
 * original storage (deutsch-daily-difficult-v1 via difficult-core) so
 * existing words/progress are preserved untouched; every other list
 * lives in `deutsch-daily-lists-v1`:
 *   { lists:   { id: {name,color,preset,createdAt,updatedAt,deletedAt} },
 *     members: { listId: { "german|english": {addedAt,removedAt} } } }
 * Tombstones everywhere so sync merges latest-event-wins and removals
 * / deleted lists are never resurrected by an older device. */
(function (global) {
  'use strict';
  var STORAGE_KEY = 'deutsch-daily-lists-v1';
  var COLORS = ['#f5c542','#ff7a6b','#4cc9a6','#5aa9ff','#b78bff','#ff8fc7','#ffb35c','#7ee0d2'];
  var PRESETS = [
    { id: 'difficult', name: 'Difficult', color: '#f5c542' },
    { id: 'exam', name: 'Exam', color: '#ff7a6b' },
    { id: 'verbs', name: 'Verbs', color: '#5aa9ff' },
    { id: 'daily', name: 'Daily speaking', color: '#4cc9a6' },
    { id: 'favorites', name: 'Favorites', color: '#ff8fc7' }
  ];
  function keyFor(entry){return (entry.german+'|'+entry.english).toLocaleLowerCase('de');}
  function isActive(r){return !!r && (r.addedAt||0)>(r.removedAt||0);}
  function clone(o){return JSON.parse(JSON.stringify(o||{}));}
  function emptyStore(){return {lists:{},members:{}};}
  function validStore(s){return !!s&&typeof s==='object'&&!Array.isArray(s)&&
    s.lists&&typeof s.lists==='object'&&s.members&&typeof s.members==='object';}
  function ensurePresets(store){
    var out=validStore(store)?clone(store):emptyStore();
    PRESETS.forEach(function(p){
      if(!out.lists[p.id]) out.lists[p.id]={name:p.name,color:p.color,preset:true,createdAt:0,updatedAt:0,deletedAt:0};
      if(!out.members[p.id]) out.members[p.id]={};
    });
    return out;
  }
  function visibleLists(store){
    var s=ensurePresets(store);
    return Object.keys(s.lists).filter(function(id){return !(s.lists[id].deletedAt> (s.lists[id].updatedAt||0));})
      .map(function(id){var l=s.lists[id];return {id:id,name:l.name,color:l.color,preset:!!l.preset,createdAt:l.createdAt||0};})
      .sort(function(a,b){
        var pa=PRESETS.findIndex(function(p){return p.id===a.id;});
        var pb=PRESETS.findIndex(function(p){return p.id===b.id;});
        if(pa>=0&&pb>=0)return pa-pb; if(pa>=0)return -1; if(pb>=0)return 1;
        return a.createdAt-b.createdAt||a.name.localeCompare(b.name);
      });
  }
  function slugId(name,store){
    var base=String(name||'list').toLocaleLowerCase('de').normalize('NFD').replace(/[̀-ͯ]/g,'')
      .replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'list';
    var id=base,n=2;
    while(store.lists[id]&&!(store.lists[id].deletedAt>(store.lists[id].updatedAt||0))) id=base+'-'+(n++);
    return id+'-'+Date.now().toString(36);
  }
  function createList(store,name,color,now){
    var out=ensurePresets(store); var stamp=now==null?Date.now():now;
    var clean=String(name||'').trim().slice(0,60); if(!clean) return {store:out,id:null};
    var id=slugId(clean,out);
    out.lists[id]={name:clean,color:COLORS.indexOf(color)>=0?color:COLORS[3],preset:false,createdAt:stamp,updatedAt:stamp,deletedAt:0};
    out.members[id]={};
    return {store:out,id:id};
  }
  function renameList(store,id,name,color,now){
    var out=ensurePresets(store); if(!out.lists[id])return out;
    var stamp=now==null?Date.now():now; var clean=String(name||'').trim().slice(0,60);
    if(clean)out.lists[id].name=clean;
    if(COLORS.indexOf(color)>=0)out.lists[id].color=color;
    out.lists[id].updatedAt=Math.max(stamp,(out.lists[id].deletedAt||0)+1);
    return out;
  }
  function deleteList(store,id,now){
    var out=ensurePresets(store);
    if(!out.lists[id]||out.lists[id].preset)return out; /* presets stay */
    var stamp=now==null?Date.now():now;
    out.lists[id].deletedAt=Math.max(stamp,(out.lists[id].updatedAt||0)+1);
    return out;
  }
  function setMember(store,listId,key,on,now){
    var out=ensurePresets(store); if(!out.lists[listId])return out;
    if(!out.members[listId])out.members[listId]={};
    var stamp=now==null?Date.now():now;
    var rec={addedAt:(out.members[listId][key]&&out.members[listId][key].addedAt)||0,
             removedAt:(out.members[listId][key]&&out.members[listId][key].removedAt)||0};
    if(on)rec.addedAt=Math.max(stamp,rec.removedAt+1);else rec.removedAt=Math.max(stamp,rec.addedAt+1);
    out.members[listId][key]=rec; return out;
  }
  function clearList(store,listId,now){
    var out=ensurePresets(store);
    Object.keys(out.members[listId]||{}).forEach(function(k){
      if(isActive(out.members[listId][k]))out=setMember(out,listId,k,false,now);});
    return out;
  }
  function activeKeys(store,listId){
    var m=(ensurePresets(store).members[listId])||{};
    return Object.keys(m).filter(function(k){return isActive(m[k]);});
  }
  function mergeStores(local,incoming){
    var out=ensurePresets(local); var inc=validStore(incoming)?incoming:emptyStore();
    Object.keys(inc.lists||{}).forEach(function(id){
      var r=inc.lists[id]; if(!r||typeof r!=='object')return;
      var cur=out.lists[id];
      var tIn=Math.max(r.updatedAt||0,r.deletedAt||0);
      var tCur=cur?Math.max(cur.updatedAt||0,cur.deletedAt||0):-1;
      if(tIn>tCur)out.lists[id]=clone(r);
    });
    Object.keys(inc.members||{}).forEach(function(id){
      if(!out.members[id])out.members[id]={};
      Object.keys(inc.members[id]||{}).forEach(function(k){
        var r=inc.members[id][k]; if(!r||typeof r!=='object')return;
        var cur=out.members[id][k];
        var tIn=Math.max(r.addedAt||0,r.removedAt||0);
        var tCur=cur?Math.max(cur.addedAt||0,cur.removedAt||0):-1;
        if(tIn>tCur)out.members[id][k]=clone(r);
      });
    });
    return ensurePresets(out);
  }
  var api={STORAGE_KEY:STORAGE_KEY,COLORS:COLORS,PRESETS:PRESETS,keyFor:keyFor,isActive:isActive,
    emptyStore:emptyStore,validStore:validStore,ensurePresets:ensurePresets,visibleLists:visibleLists,
    createList:createList,renameList:renameList,deleteList:deleteList,setMember:setMember,
    clearList:clearList,activeKeys:activeKeys,mergeStores:mergeStores};
  global.DD_LISTS_CORE=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  if(typeof document==='undefined'||typeof localStorage==='undefined')return;

  var esc=function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){
    return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});};
  function load(){
    try{var p=JSON.parse(localStorage.getItem(STORAGE_KEY)||'null');
      if(validStore(p))return ensurePresets(p);}catch(e){}
    return ensurePresets(emptyStore());
  }
  function save(store){
    var s=ensurePresets(store);
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(s));}catch(e){}
    document.dispatchEvent(new CustomEvent('dd-lists-changed',{detail:{store:s}}));
    refreshButtons(s);
    return s;
  }
  /* Membership incl. Difficult (backed by difficult-core storage). */
  function memberMap(store,id){
    if(id==='difficult'&&global.DD_DIFFICULT)return global.DD_DIFFICULT.load();
    return store.members[id]||{};
  }
  function has(store,id,key){return isActive(memberMap(store,id)[key]);}
  function count(store,id){
    var m=memberMap(store,id);
    return Object.keys(m).filter(function(k){return isActive(m[k]);}).length;
  }
  function setMembership(id,key,on){
    if(id==='difficult'&&global.DD_DIFFICULT&&global.DD_DIFFICULT_CORE){
      global.DD_DIFFICULT.save(global.DD_DIFFICULT_CORE.setDifficult(global.DD_DIFFICULT.load(),key,on));
      document.dispatchEvent(new CustomEvent('dd-lists-changed',{detail:{store:load()}}));
      return;
    }
    save(setMember(load(),id,key,on));
  }
  var LIST_SVG='<svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" focusable="false"><path d="M8 6h13M8 12h13M8 18h13" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><circle cx="4" cy="6" r="1.6" fill="currentColor"/><circle cx="4" cy="12" r="1.6" fill="currentColor"/><circle cx="4" cy="18" r="1.6" fill="currentColor"/></svg>';
  function buttonHtml(entry,extraClass){
    var key=keyFor(entry); var store=load();
    var n=visibleLists(store).filter(function(l){return has(store,l.id,key);}).length;
    return '<button class="lists-btn'+(extraClass?' '+extraClass:'')+(n?' is-in-list':'')+
      '" type="button" data-lists-open="'+esc(key)+'" data-lists-german="'+esc(entry.german)+
      '" aria-label="Add '+esc(entry.german)+' to a list" title="Add to list'+(n?' ('+n+' list'+(n>1?'s':'')+')':'')+'">'+
      LIST_SVG+(n?'<span class="lists-btn-count">'+n+'</span>':'')+'</button>';
  }
  function refreshButtons(store){
    var s=store||load();
    document.querySelectorAll('[data-lists-open]').forEach(function(b){
      var key=b.dataset.listsOpen;
      var n=visibleLists(s).filter(function(l){return has(s,l.id,key);}).length;
      b.classList.toggle('is-in-list',n>0);
      var badge=b.querySelector('.lists-btn-count');
      if(n&&!badge){badge=document.createElement('span');badge.className='lists-btn-count';b.appendChild(badge);}
      if(badge){badge.textContent=n;badge.hidden=!n;}
    });
  }
  /* ---- Picker popover ---- */
  var picker=null,pickerKey=null,pickerGerman='';
  function closePicker(){if(picker){picker.remove();picker=null;pickerKey=null;}}
  function renderPicker(){
    if(!picker)return;
    var store=load();
    var rows=visibleLists(store).map(function(l){
      var on=has(store,l.id,pickerKey);
      return '<label class="lists-picker-row"><input type="checkbox" data-lists-check="'+esc(l.id)+'"'+(on?' checked':'')+'>'+
        '<span class="lists-dot" style="background:'+esc(l.color)+'"></span><span>'+esc(l.name)+'</span>'+
        '<span class="muted small">'+count(store,l.id)+'</span></label>';
    }).join('');
    picker.innerHTML='<div class="lists-picker-head"><strong lang="de" translate="no">'+esc(pickerGerman)+'</strong>'+
      '<button type="button" class="lists-picker-close" aria-label="Close">✕</button></div>'+
      '<p class="muted small">Add to lists — a word can be in many.</p>'+rows+
      '<form class="lists-picker-new"><input type="text" maxlength="60" placeholder="New list name" aria-label="New list name">'+
      '<button class="btn" type="submit">Create + add</button></form>';
    picker.querySelector('.lists-picker-close').addEventListener('click',closePicker);
    picker.querySelectorAll('[data-lists-check]').forEach(function(box){
      box.addEventListener('change',function(){setMembership(box.dataset.listsCheck,pickerKey,box.checked);renderPicker();});
    });
    picker.querySelector('.lists-picker-new').addEventListener('submit',function(ev){
      ev.preventDefault();
      var name=picker.querySelector('input[type=text]').value.trim(); if(!name)return;
      var made=createList(load(),name,COLORS[Math.floor(Math.random()*COLORS.length)]);
      if(made.id){save(made.store);setMembership(made.id,pickerKey,true);}
      renderPicker();
    });
  }
  function openPicker(key,german,anchor){
    closePicker(); pickerKey=key; pickerGerman=german||key;
    picker=document.createElement('div'); picker.className='lists-picker'; picker.setAttribute('role','dialog');
    picker.setAttribute('aria-label','Add word to lists');
    document.body.appendChild(picker); renderPicker();
    var r=anchor.getBoundingClientRect();
    picker.style.top=Math.min(window.scrollY+r.bottom+8,window.scrollY+window.innerHeight-picker.offsetHeight-12)+'px';
    picker.style.left=Math.max(8,Math.min(window.scrollX+r.left,window.scrollX+window.innerWidth-picker.offsetWidth-8))+'px';
    var first=picker.querySelector('input'); if(first)first.focus();
  }
  document.addEventListener('click',function(ev){
    var btn=ev.target.closest&&ev.target.closest('[data-lists-open]');
    if(btn){ev.preventDefault();openPicker(btn.dataset.listsOpen,btn.dataset.listsGerman,btn);return;}
    if(picker&&!picker.contains(ev.target))closePicker();
  });
  document.addEventListener('keydown',function(ev){if(ev.key==='Escape')closePicker();});
  document.addEventListener('dd-difficult-changed',function(){refreshButtons();if(picker)renderPicker();});
  global.DD_LISTS={load:load,save:save,has:function(id,key){return has(load(),id,key);},
    count:function(id){return count(load(),id);},buttonHtml:buttonHtml,
    visibleLists:function(){return visibleLists(load());},
    activeKeys:function(id){var m=memberMap(load(),id);
      return Object.keys(m).filter(function(k){return isActive(m[k]);});},
    memberMap:function(id){return memberMap(load(),id);},
    setMembership:setMembership,refreshButtons:refreshButtons,closePicker:closePicker};
})(typeof window!=='undefined'?window:globalThis);
