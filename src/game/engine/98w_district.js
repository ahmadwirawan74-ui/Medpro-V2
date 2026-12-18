// Koridor timur berada di peta yard yang sama. Lokasi lama tetap pada koordinat semula.
{
 const U=pc6, P=PixelClinicGame.prototype;
 const row=[7,6,1,0,2,4,9,3,10,8,11,12];
 const signs=['POSYANDU','KAMPUS','POS SAR','INDUSTRI','PUSTU','','DINKES','BANDARA','KARANG','PASAR','SPORT','PELABUHAN','MUSEUM'];
 const colors=['#ad547a','#4a68ad','#a33139','#9c6424','#21877e','','#11736a','#265597','#157d93','#cd6240','#6054ae','#206388','#865526'];
 TOWN_ROOMS.museum63=ROOM_STYLE.museum63={...TOWN_ROOMS.reg61_0,name:'Museum Kedokteran',sign:['MUSEUM','#78512c'],wa:'#ab7443',waL:'#956237'};
 SCENE_DEFS.museum63={...SCENE_DEFS.reg61_0,id:'museum63',name:'Museum Kedokteran',exits:[{...SCENE_DEFS.reg61_0.exits[0]}]};
 U.museum63=()=>['trophy_case','skeleton','bookshelf_big','trophy_gold','desk_pc','study_desk','lab_bench','microscope','plant','palm_pot','radio_lobi'].map((type,i)=>{
    const [a,b]=[[1,0],[3,0],[8,0],[9,2],[1,3],[7,3],[1,5],[4,5],[0,7],[10,7],[9,5]][i];
    return {type,a,b,rot:0,museum63:true}
 });
 const act=P.objAction;
 P.objAction=function(o){
  if(!o?.museum63)return act.apply(this,arguments);
  if(['plant','palm_pot'].includes(o.type))return null;
  const k={radio_lobi:'skill',lab_bench:'skill',skeleton:'skill',study_desk:'skill',desk_pc:'stats',microscope:'stats'}[o.type]||'museum';
  return {label:ITEMS[o.type].name+' · '+({skill:'Latihan',stats:'Statistik',museum:'Koleksi'})[k],fn:()=>this.screen61('journey',{section:k})}
 };
 U.east63=[];
 for(const [j,i] of row.entries()){
   const col=colors[i],label=i===12?'Museum Kedokteran':U.regions[i][0];
   const type='district63_'+i;
   if(i===6||i===7)defItem(type,{...ITEMS[U.regions[i][1]],name:label});
   else defItem(type,{name:label,w:8,d:6,h:104,pad:16,buyable:false,building:true,phased:true,cat:'kota',
     draw(p,v){
       const ph=varPhase(v),b=facade(p,8,6),tall=[1,3,10,12].includes(i),h=tall?66:42;
       bldWalls(p,8,6,h,i===12?'#f9e6bc':'#f4f3e4','#bbd0cf');b.band(0,5,col);
       for(let z=10;z<h-12;z+=30){
         for(const x of [.5,1.9,5.1,6.5])b.win('F',x,x+1.1,z,z+15,ph,{seed:i+x});
         for(const x of [.6,2.3,4])b.win('S',x,x+1.4,z,z+15,ph,{seed:i+x});
       }
       b.door('F',3.35,4.65,27,'kaca',ph);
       if([0,2,8,9,12].includes(i))b.roofGable(h,23,col,shade(col,-.18),.28,'#e4dac3');
       else {p.box(-.12,-.12,8.12,6.12,h,h+5,col);p.box(1,1,2.7,2.5,h+5,h+12,'#8798a3')}
       if(i===9||i===11)for(let n=0;n<8;n++)p.box(n,6,n+1,6.85,25,29,n%2?'#fff7da':col);
       if([2,4,8].includes(i)){p.box(3.4,1.7,4.2,2,h+6,h+24,'#f9f6e9');p.box(3,1.7,4.6,2,h+11,h+18,'#f9f6e9')}
       b.sign('F',signs[i],4,tall?57:35,col,'#ffffff',8)
     }
   });
   const a=54+(j%6)*11,b=j<6?8:28,id='east63_'+i,to=i===12?'museum63':'reg61_'+i;
   const entry={id,a,b,to,type,w:8,d:6,label:'Masuk '+label,door:[3.35,4.65],pa:a+4,pb:b+6.3,front:[a+4,b+6],spawn:[a+4,b+6.8,'down']};
   CITY_BLD.push(entry);CITY_BY[id]=entry;U.east63.push(entry);
   SCENE_DEFS.yard.exits.push({a0:a+3.35,a1:a+4.65,b0:b+5.6,b1:b+6.34,to,bld:id,spawn:[5.5,7,'up'],label:entry.label,pa:entry.pa,pb:entry.pb,door:entry.front});
   SCENE_DEFS[to].exits[0].spawn=entry.spawn;
 }
 const change=P.switchScene;
 P.switchScene=function(id,...args){
   const result=change.call(this,id,...args);
   if(/^reg61_/.test(id)||id==='lobby'){
     const s=U.start(this),n=id==='lobby'?5:+id.split('_')[1];s.loc=n;s.visits[n]=true;
   }
   return result;
 };
 const prevLight=P.light61;
 P.light61=function(c){
   prevLight.call(this,c);
   if(this.scene.id!=='yard'||this.settings.calm||this.settings.eco61)return;
   c.save();
   const t=this.anim;
   for(let i=0;i<8;i++){
     const x=Math.floor(((i*41+t*12)%(this.vw+15))-9),y=Math.floor(10+i%4*9+Math.sin(t+i)*2);
     c.fillStyle='#284768';c.fillRect(x,y,2,1);c.fillRect(x+2,y+1,2,1);c.fillRect(x+4,y,2,1)
   }
   c.restore()
 };
}
