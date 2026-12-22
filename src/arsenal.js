/* Arsenal: alle våpen og fri ammo (innstilling på tittelskjermen) */
(function(){
 const IDS=['pistol','mp','hagle','gevar','rakett','flamme','granat','molotov'];let t=0,first=true;
 function fill(){if(!W.wep||!W.wep.give)return;for(const id of IDS){if(W.wep.total(id)<9999)W.wep.give(id,9999,true)}}
 W.mods.push({name:'arsenal',order:29,
  init(){t=0;first=true},
  update(dt){if(!W.settings.arsenal)return;t-=dt;if(t>0)return;t=.5;const had=W.wep&&W.wep.total('rakett')>0;fill();
   if(first&&E.mode==='play'){first=false;if(W.wep)W.wep.cur='gevar';W.toast('Alle våpen – fri ammo (Q / VÅPEN bytter)','#ff8a6a')}else if(!had&&!first&&W.wep&&W.wep.cur==='neve'){W.wep.cur='gevar'}}});
})();
