// Sentosa 6.2. Semua progres dunia berada di save.six. Tidak memuat data pasien nyata.
{
 const U=pc6,P=PixelClinicGame.prototype;
 U.page.phone=['Ponsel','smartphone'];
 const contacts=['Bu Rara','dr. Taufik','Dani','Nisa','Bu Ani','Ners Rio','Ibu Sari','Ners Indah','Pak Jaya','Pak Amir','Fajar','Ners Mila'];
 const jobs=['Kader','Tutor OSCE','Relawan SAR','Petugas K3','Bidan','Perawat','Epidemiolog','Perawat terminal','Analis','Ketua pasar','Pelatih','Perawat pelabuhan'];
 const events=[
 [7,'Penumpang sesak','respirasi','Tim terminal menunggu di dekat konter.'],
 [9,'Keluhan setelah festival kuliner','gi','Temui koordinator di pasar.'],
 [2,'Pendaki cedera','muskulo','Relawan melapor dari pos bukit.'],
 [10,'Keluhan jantung di stadion','kardio','Pelatih menunggu di gelanggang.'],
 [11,'Evakuasi dermaga','respirasi','Bantu tim di pos pelabuhan.'],
 [3,'Kecelakaan kerja','muskulo','Kunjungi ruang kesehatan kerja.'],
 [8,'Kunjungan tim pulau','hemato','Temui petugas laboratorium pulau.'],
 [4,'Keluhan kulit di desa','kulit','Petugas pustu memerlukan bantuan.']
 ];
 U.state62=g=>{
  const s=U.start(g),d=g.st.day;
  const v=s.world62??={friends:{},skills:{},career:0,fav:[],rest:false,done:0};
  if(v.day!==d){
    v.day=d; v.today={cases:0,good:0,talk:0,places:{},activities:{}};
    v.needs=[78,84,88,76,80,75];
  }
  let week=Math.floor((d-1)/7);
  if(v.week!==week){v.week=week;v.weekly={cases:0,help:0}}
  return v;
 };
 U.event62=g=>{
  const v=U.state62(g),day=g.st.day;
  if(!v.call||v.call.status==='selesai'&&v.call.day!==day){
   const idx=(day-1+v.week)%events.length;
   v.call={day,idx,status:'baru'};
  }
  const q=v.call;
  return {q,event:events[q.idx]};
 };
 const trained=['respirasi','muskulo','kardio','gi','kulit','hemato','saraf','ginjal','endokrin','reproduksi'];
 const fields=['Respirasi','Muskuloskeletal','Kardiologi','Pencernaan','Kulit','Hematologi','Neurologi','Ginjal','Endokrin','Reproduksi'];
 const careers=['Klinisi','Akademisi','Peneliti','Manajer'];
 const daily=(g,v,k,desc,xp)=>{
  if(g.st.six.marks[k]) return;
  U.reward(g,k,xp,desc);
 };
 U.finished62=(g,pt,c,res)=>{
  const v=U.state62(g),s=U.start(g),t=v.today;
  t.cases++;v.weekly.cases++;v.done++;
  if(v.weekly.cases===5)U.record(g,'Honor pekanan · '+careers[v.career],20+Math.floor(g.st.level/5));
  if(pt.e61?.exam&&res.score>=70)daily(g,v,'osce62'+g.st.day,'OSCE harian',75);
  if(c.unit==='igd'&&res.dxOk)daily(g,v,'igd62'+g.st.day,'Kasus IGD harian',50);
  if(t.cases===1&&!v.rest&&v.needs.reduce((a,b)=>a+b,0)>=390)g.gainXP(5);
  if(res.dxOk)t.good++;
  if(!v.rest)v.needs=v.needs.map((n,i)=>Math.max(0,n-[8,5,7,5,2,3][i]));
  const {q}=U.event62(g);
  if(q.status==='pasien'&&pt.call62===q.day){
    q.status='lapor';q.score=res.score;q.caseId=c.id;
    g.toast('Buka Ponsel → Darurat untuk melapor ke RS.');
  }
  const spec=v.skills[caseSys(c)]||0;
  if(spec&&res.dxOk)g.gainXP(2*spec);
  if([res.dxOk,!!pt.e61?.exam,!!Object.keys(pt.emr.tests).length,!!pt.e61?.report][v.career])
    daily(g,v,'jalur62-'+g.st.day,'Bonus jalur '+careers[v.career],15);
  if(t.cases===3) U.record(g,'Insentif sif',12);
  g.requestSave(true);
 };
 const trip=(g,i)=>g.screen61('city',{idx:i});
 U.dispatch62=(g,b,s,R)=>{
  const v=U.state62(g),{q,event:[i,title,sys,hint]}=U.event62(g);
  const place=U.regions[i][0],here=g.scene.id==='reg61_'+i||q.drive65==='igd'&&g.scene.id==='igd';
  const c=U.card(b,title,place+' · '+hint,'coral');
  U.head(c,'Panggilan hari '+q.day+' · '+q.status);
  U.text(c,'Latihan '+fields[trained.indexOf(sys)]+'. Profil pasien diambil dari bank kasus sesuai sistem.');
  if(q.status==='baru') U.btn(c,'Terima panggilan',()=>{q.status='jalan';s.ride=2;R()},'active','phone-call');
  else if(q.status==='jalan'){
    if(q.drive65==='igd'&&g.scene.id!=='igd')U.btn(c,'Masuk IGD',()=>{g.closePanel(true);g.goScene('igd',[9.5,2.5,'down'])},'active');
    else if(q.drive65!=='igd')U.btn(c,q.drive65==='angkut'?'Lanjut antar ke IGD':'Jemput dengan ambulans',()=>U.evacuate65(g,q,i),'active','ambulance');
    if(here) U.btn(c,q.drive65==='igd'?'Mulai konsultasi IGD':'Mulai konsultasi lapangan',()=>{
      const matching=[/asma|sesak|pneumonia|pneumotoraks/i,/diare|gastroenter|intoksikasi/i,/fraktur|dislokasi|sprain|trauma/i,/infark|angina|koroner|aritmia/i,/aspirasi|pneumonia|asma/i,/fraktur|dislokasi|sprain|trauma/i,/anemia|dengue/i,/dermatitis|skabies|tinea/i][q.idx];
      const systems=PCL_CASES.filter(x=>caseSys(x)===sys&&!x.dead);
      const focus=systems.filter(x=>matching.test(x.name));
      const list=focus.length?focus:systems;
      if(!list.length)return U.warn(g,'Kasus belum tersedia.');
      const urgent=list.filter(x=>x.unit==='igd'),pool=urgent.length?urgent:list;
      if(g.drillCase(pool[q.day%pool.length].id)){
        const pt=g.drillPt;
        pt.call62=q.day;U.enc(pt).running=true;q.status='pasien';g.panel.refresh();g.requestSave(true);
      }
    },'active','stethoscope');
    else if(!q.drive65) U.btn(c,'Tuju '+place,()=>trip(g,i),'active','navigation');
  }else if(q.status==='pasien'){
    const pt=s.book.find(x=>x.call62===q.day);
    if(pt) U.btn(c,'Lanjutkan konsultasi',()=>g.resume61(pt),'active');
    else U.btn(c,'Kembali ke lokasi',()=>{q.status='jalan';R()});
  }else if(q.status==='lapor'){
    U.text(c,'Skor konsultasi '+q.score+' · Laporkan hasil simulasi kepada tim rumah sakit.');
    U.btn(c,'Laporkan ke RS',()=>{
      if(q.status!=='lapor')return;
      q.status='selesai';v.weekly.help++;
      if(U.reward(g,'call62-'+q.day,60,'Misi wilayah'))U.record(g,'Tugas lapangan',18);
      g.st.started=true;g.closePanel(true);s.loc=5;g.goScene('lobby',[6.5,9,'up']);g.requestSave(true);
    },'mint','hospital');
  }else U.text(c,'Laporan diterima. Panggilan berikutnya tersedia besok.');
 };
 const apps=[
 ['Darurat','siren','#c63c4b'],['GPS','navigation','#1768ce'],['Kontak','messages-square','#087965'],['Jurnal','notebook-pen','#8a53be'],
 ['Keseharian','coffee','#ac5a23'],['Karier','award','#354eaf'],['Belajar','graduation-cap','#047e95'],['Antrean','list-ordered','#956230'],
 ['Rekening','wallet','#008576','money'],['Kalender','calendar-days','#c13e6f','records'],['Tim jaga','users','#496194','staff'],['Progres','save','#536573','save']
 ];
 U.phone=(g,b,s,R,a)=>{
  const v=U.state62(g),t=v.today,day=g.st.day,week=v.week;
  const {q,event:[i,title]}=U.event62(g);
  const nav=k=>g.screen61('phone',{app:k});
  if(a.app==null){
   const home=U.el(b,'pc62-home');
   const hero=U.el(home,'pc62-hero');
   const copy=U.el(hero,'');
   U.head(copy,'SENTOSA   /   HARI '+day+'   •   '+U.weather(g,s));
   U.el(copy,'pc62-title',s.name);
   U.text(copy,U.role(g.st.level)+' · '+t.cases+' konsultasi hari ini');
   U.char(hero,g.st.look);
   const alert=U.btn(home,(q.status==='selesai'?'Selesai':U.regions[i][0])+'  ·  '+title,()=>nav(0),'pc62-alert','siren');
   alert.title='Lihat panggilan';
   const grid=U.el(home,'pc62-apps');
   apps.forEach(([txt,ic,col,dest],k)=>{
    let btn=U.btn(grid,txt,()=>dest?g.screen61(dest):nav(k),'pc62-app',ic);
    btn.style.setProperty('--app62',col);
   });
   U.text(home,'Pekan '+(week+1)+'  ·  '+v.weekly.help+' misi wilayah selesai  ·  '+s.team.length+' anggota tim');
   return;
  }
  U.btn(b,'Semua aplikasi',()=>nav(null),'','arrow-left');
  const grid=U.el(b,'p6-grid');
  const card=(name,desc,style)=>U.card(grid,name,desc,style);
  if(a.app===0){
   U.dispatch62(g,grid,s,R);
   const forecast=card('Agenda kota','Pekan '+(week+1)+' · Jadwal simulasi');
   for(let j=1;j<=3;j++){let d=day+j,x=events[(d-1+Math.floor((d-1)/7))%events.length];U.text(forecast,'Hari '+d+' · '+U.regions[x[0]][0]+' — '+x[1])}
   U.btn(forecast,'Peta surveilans',()=>g.screen61('outbreak'),'','radar');
  }
  if(a.app===1){
   const city=card('Jalan otomatis','Pilih pintu tujuan di pusat kota.','minty');
   for(const h of CITY_BLD){
    const label=ITEMS[h.type].name;
    U.btn(city,label,()=>{
      v.goal=h.id;g.st.started=true;g.closePanel(true);
      if(g.scene.id!=='yard'){g.goScene('yard',CITY_BY.klinik.spawn);g.routePending62=true}
      else g.navigate62();
      g.requestSave(true);
    },'','map-pin');
   }
   const map=card('Wilayah','Bintang menyimpan tujuan favorit.');
   U.regions.map((r,j)=>j).sort((x,y)=>Number(v.fav.includes(y))-Number(v.fav.includes(x))).forEach(j=>{
    let row=U.row(map),on=v.fav.includes(j);
    U.btn(row,on?'★':'☆',()=>{v.fav=on?v.fav.filter(x=>x!==j):[...v.fav,j];R()},on?'active':'').title='Favorit';
    U.btn(row,U.regions[j][0]+(i===j&&q.status!=='selesai'?' • SOS':''),()=>trip(g,j));
   });
   U.btn(city,'Kembali ke rumah',()=>{g.closePanel(true);g.st.started=true;g.goScene('house',[1.5,7.15,'up']);v.goal=null;g.requestSave(true)},'','house');
   U.btn(city,v.hide?'Tampilkan radar':'Sembunyikan radar',()=>{v.hide=!v.hide;g.miniMap61.hidden=v.hide;R()});
  }
  if(a.app===2){
   contacts.forEach((name,j)=>{
    const f=v.friends[j]??={points:0,last:0};
    const c=card(name,jobs[j]+' · '+U.regions[j][0],f.points?'minty':'');
    U.meter(c,f.points);
    U.text(c,(f.points>=50?'Mitra':f.points?'Kenalan':'Kontak baru')+' · '+f.points+'/100'+(f.last?' · Terakhir hari '+f.last:''));
    const local=g.scene.id===(j===5?'lobby':'reg61_'+j);
    U.btn(c,local?'Sapa langsung':'Kirim pesan',()=>{
     if(f.last===day)return;
     f.last=day;f.points=Math.min(100,f.points+(local?25:10));t.talk++;
     if(f.points>=50)daily(g,v,'friend62-'+j,'Mitra '+name,30);
     R();
    },'','message-circle').disabled=f.last===day;
    if(f.last===day&&!f.choice63?.[day]){
      const row=U.row(c);
      for(const [label,points] of [['Tawarkan bantuan',5],['Tanya jadwal',2]])U.btn(row,label,()=>{
       if(f.choice63?.[day])return;
       f.choice63={[day]:label};f.points=Math.min(100,f.points+points);R();
      });
    }
    if(f.choice63?.[day])U.text(c,f.choice63[day]==='Tawarkan bantuan'?'“Terima kasih, Dok. Misi kami ada di lokasi.”':'“Agenda kunjungan ada di Ponsel, bagian Darurat.”');
    if(f.last===day)U.text(c,'“'+(f.points>25?'Senang bertemu lagi, Dok. ':'Halo, Dok. ')+U.briefs[j]+'”');
    U.btn(c,'Lokasi',()=>trip(g,j));
   });
  }
  if(a.app===3||a.app===6){
    const real=PCL_BRIDGE?.study62?.();
    const quest=(text,n,goal,key,xp)=>{
      const done=!!s.marks[key],c=card(text,Math.min(goal,n)+' / '+goal+'   ·   '+xp+' XP',done?'minty':'');
      U.meter(c,Math.min(100,n*100/goal));
      U.btn(c,done?'✓ Diterima':'Ambil hadiah',()=>{daily(g,v,key,text,xp);R()},'active').disabled=done||n<goal;
    };
    if(a.app===3){
      quest('Konsultasi harian',t.cases,5,'d62c'+day,100);
      quest('Diagnosis tepat',t.good,3,'d62g'+day,150);
      quest('Hubungi petugas',t.talk,3,'d62t'+day,20);
      quest('Jelajahi wilayah',Object.keys(t.places).length,3,'d62p'+day,30);
      quest('Sif mingguan',v.weekly.cases,15,'w62c'+week,200);
      quest('Tugas lapangan mingguan',v.weekly.help,3,'w62h'+week,300);
      quest('Dokter Sentosa',v.done,50,'life62',500);
    }else{
      if(real){
       quest('Sesi fokus • '+real.key,real.focus,2,'focus62'+real.key,75);
       quest('Ulasan Flashcard dan Pomodoro • '+real.key,real.reviews,20,'cards62'+real.key,50);
      }
      const l=card('Tinjau kembali','Riwayat kasus simulasi dan materi MedPro.');
      U.btn(l,'Kartu kesalahan',()=>g.screen61('replay'),'','layers');
      for(const x of s.log.filter(x=>x.score<80).slice(0,4)){
        const cs=PCL_CASE_BY_ID[x.caseId];if(!cs)continue;
        U.btn(l,cs.name+' · '+x.score,()=>g.drillCase(cs.id));
        if(cs.mp)U.btn(l,'Flashcard · '+cs.name,()=>U.med(g,'cards',cs.mp));
      }
      const learned=PCL_CASES.filter(c=>c.mp&&PCL_BRIDGE?.learned?.(c.mp));
      if(learned.length)U.btn(l,'Latihan materi yang dipelajari',()=>g.drillCase(U.pick(null,learned).id),'mint');
      U.btn(l,'Akademi',()=>g.screen61('learn'),'active');
    }
  }
  if(a.app===4){
   const l=card('Kondisi dokter',v.rest?'Mode santai • kebutuhan dibekukan':'Setiap konsultasi mengurangi kebutuhan. Aktivitas sekali per hari.','minty');
   ['Kenyang','Kebersihan','Ketenangan','Istirahat','Kebugaran','Motivasi'].forEach((n,j)=>{
    U.text(l,n+' · '+v.needs[j]+'%');U.meter(l,v.needs[j]);
   });
   U.btn(l,v.rest?'Aktifkan kebutuhan':'Mode santai',()=>{v.rest=!v.rest;R()});
   const h=card('Waktu pribadi','Energi '+Math.floor(g.st.energy)+' / '+maxEnergy(g.st));
   [['Makan',4,15],['Mandi',0,10],['Jalan sore',0,20],['Tidur siang',0,30],['Olahraga',0,20],['Baca buku',0,15]].forEach(([name,cost,min],j)=>{
    U.btn(h,name+' · '+min+' mnt'+(cost?' · '+cost+' koin':''),()=>{
     if(t.activities[j]||g.st.time+min>=1440||cost&&!U.record(g,name,-cost))return;
     t.activities[j]=1;v.needs[j]=100;g.st.time+=min;g.phase=phaseOf(g.st.time);
     g.st.energy=Math.min(maxEnergy(g.st),g.st.energy+(j===3?22:5));
     if(j===5)g.gainXP(5);
     g.updateHUD(true);R();
    }).disabled=!!t.activities[j]||g.st.time+min>=1440;
   });
   U.text(h,'Kebutuhan rata-rata ≥ 65% memberi bonus 5 XP pada konsultasi pertama hari itu.');
  }
  if(a.app===5){
   const path=card('Jalur karier',U.role(g.st.level)+' · Bonus harian 15 XP','minty');
   careers.forEach((n,j)=>U.btn(path,n+' · '+['Diagnosis tepat','Ikuti OSCE','Gunakan penunjang','Selesaikan SBAR'][j],()=>{v.career=j;R()},v.career===j?'active':''));
   U.btn(path,'Buka jenjang & keahlian dasar',()=>g.screen61('career'),'','award');
   const points=Math.floor(v.done/3)-Object.values(v.skills).reduce((x,y)=>x+y,0);
   const tree=card('Peminatan • '+points+' poin','Setiap tiga konsultasi memberi satu poin. Diagnosis tepat memberi +2 XP per tingkat.');
   trained.forEach((id,j)=>{
    const n=v.skills[id]||0;
    U.btn(tree,fields[j]+' · '+n+'/3',()=>{if(points>0&&n<3){v.skills[id]=n+1;R()}}).disabled=points<1||n>=3;
   });
  }
  if(a.app===7){
   const list=card('Alur pasien','Status saat ponsel dibuka. Tutup ponsel untuk melanjutkan waktu.');
   const states={toSeat:'Menuju kursi',wait:'Menunggu',toRoom:'Menuju dokter',inRoom:'Diperiksa',toPharm:'Menuju farmasi',waitPharm:'Antre obat',toWard:'Rawat inap',leave:'Pulang'};
   let patients=g.patients.filter(pt=>!pt.gone);
   if(!patients.length)U.text(list,'Belum ada pasien di fasilitas.');
   patients.forEach(pt=>{
     const row=U.card(list,pt.name,states[pt.state]||'Dalam pelayanan');
     U.text(row,g.scenes[pt.scene]?.def.name||'Dalam perjalanan');
   });
   const lift=card('Lift rumah sakit','Pilih lantai yang sudah dibangun.','minty');
   U.btn(lift,'Lobi utama',()=>{g.st.started=true;g.closePanel(true);g.goScene('lobby',[6.5,9,'up'])},'','hospital');
   s.floors.forEach((f,j)=>{
     const id='ward61_'+j;
     U.btn(lift,g.scenes[id].def.name,()=>{g.st.started=true;g.closePanel(true);g.goScene(id,[f.door+.5,7.1,'up'])},'','arrow-up-down');
   });
   U.btn(lift,'Kelola lantai',()=>g.screen61('build'),'','hammer');
   const lab=card('Laboratorium & radiologi',g.jobs.length+' permintaan fasilitas');
   for(const j of g.jobs)U.text(lab,(patients.find(pt=>pt.id===j.pid)?.name||'Pasien')+' · '+(MED_TESTS[j.test]?.name||j.test)+' · '+j.room);
   for(const pt of s.book)for(const x of pt.e61?.samples||[])if(!x.received)U.text(lab,pt.name+' · '+(MED_TESTS[x.t]?.name||x.t)+' · '+(x.end<=Date.now()?'Siap dibaca':'Diproses'));
   U.btn(lab,'Buka pasien',()=>g.screen61('clinic'),'active');
  }
 };
 const boot=P.boot61;
 P.boot61=function(){
  boot.call(this);
  this.miniMap61.hidden=!!U.state62(this).hide;
  const b=U.btn(this.root,'',()=>this.screen61('phone'),'pc62-fab','smartphone');
  this.lift62=U.btn(this.root,'Lift',()=>this.screen61('phone',{app:7}),'pc62-lift','arrow-up-down');
  this.lift62.hidden=!this.scene.id.startsWith('ward61_');
  b.setAttribute('aria-label','Buka ponsel');b.title='Ponsel';
 };
 P.navigate62=function(){
  const v=U.state62(this),h=CITY_BY[v.goal];if(!h)return;
  if(this.player.seat)this.standUp();
  if(!this.walkToTiles([h.front],()=>{v.goal=null;this.toast('Tiba · '+ITEMS[h.type].name)}))v.goal=null;
 };
 const update=P.update;
 P.update=function(dt){
  update.call(this,dt);
  if(this.routePending62&&!this.fadeDir&&this.scene.id==='yard'){this.routePending62=false;this.navigate62()}
 };
 const hud=P.updateHUD;
 P.updateHUD=function(force){
  hud.call(this,force);
  if(this.lift62&&this.scene)this.lift62.hidden=!this.scene.id.startsWith('ward61_');
  if(!this.miniMap61||this.panel||!this.scene||this.scene.id!=='yard')return;
  const c=this.miniMap61.getContext('2d'),v=U.state62(this),h=CITY_BY[v.goal];
  if(!h)return;
  const x=n=>5+n*50/this.scene.W,y=n=>5+n*50/this.scene.H;
  c.strokeStyle='#ffe294';c.lineWidth=1.5;c.beginPath();c.moveTo(x(this.player.a),y(this.player.b));
  for(let [a,b] of this.player.path||[])c.lineTo(x(a),y(b));
  c.stroke();c.fillStyle='#ff765d';c.fillRect(x(h.pa)-2,y(h.pb)-2,5,5);
 };
 const switcher=P.switchScene;
 P.switchScene=function(id,...args){
  const r=switcher.call(this,id,...args);
  if(this.st&&this.scene){
   const v=U.state62(this);
   if(id!=='yard'&&!this.routePending62)v.goal=null;
   if(/^reg61_/.test(id)||id==='lobby'){
    const idx=id==='lobby'?5:+id.split('_')[1];v.today.places[idx]=true;
    if(v.friends[idx]?.points>=50)this.toast(contacts[idx]+' · Selamat datang kembali, Dok!');
   }
  }
  return r;
 };
 const tripPage=U.trip;
 U.trip=function(g,b,s,R,a){
  const n=a.region??s.loc,{q,event}=U.event62(g);
  if(event[0]===n&&q.status!=='selesai')U.dispatch62(g,b,s,R);
  const f=U.state62(g).friends[n];
  const row=U.row(b);
  U.btn(row,contacts[n]+' · '+jobs[n]+' · '+(f?.points||0)+'/100',()=>g.screen61('phone',{app:2}),'','messages-square');
  tripPage(g,b,s,R,a);
 };
}
