// Buku jaga 6.3. Data simulasi mengikuti slot Pixel Clinic.
{
 const P=PixelClinicGame.prototype,U=pc6;
 U.page.journey=['Buku jaga','book-open'];
 U.j63=g=>U.start(g).journey63??={zoom:0,roster:{},archive:[],badges:{},tracks:{},stress:0,owned:{},trips:{},audio:0};
 const fields=['Penyakit dalam','Bedah','Anak','Obstetri','Neurologi','Kardiologi','Radiologi','Anestesi','Dermatologi','Ortopedi'];
 const match=(c,i)=>[ ['endokrin','ginjal','gi','hemato'].includes(caseSys(c)),/hernia|apendis|trauma|luka/i.test(c.name),c.pt?.age?.[1]<18,caseSys(c)==='reproduksi',caseSys(c)==='saraf',caseSys(c)==='kardio',Object.keys(c.tests||{}).some(k=>MED_TESTS[k]?.room==='rad'),c.unit==='igd',caseSys(c)==='kulit',caseSys(c)==='muskulo'][i];
 const islands=[['Sulawesi Selatan','Pelayanan kepulauan',8],['Papua','Pustu terpencil',4],['Kalimantan','Kabut asap',7],['Jawa','Rujukan kota',5],['Bali','Pos wisata',10],['NTT','Kesehatan keluarga',0],['Maluku','Rujukan laut',11],['Sumatra','Pos bencana',2]];
 const shifts=['Bebas','Pagi','Sore','Malam','Cuti'];
 const inShift=(slot,h)=>slot===1?h>=360&&h<840:slot===2?h>=840&&h<1320:slot===3?h>=1320||h<360:false;
 U.shift63=inShift;
 const finish=U.finished62;
 U.finished62=(g,pt,c,res)=>{
  finish(g,pt,c,res);
  const j=U.j63(g),day=g.st.day;
  if(!U.state62(g).rest)j.stress=Math.min(100,j.stress+(c.unit==='igd'?12:7));
  if(inShift(j.roster[day],g.st.time)&&U.reward(g,'sif63-'+day,20,'Sif selesai'))U.record(g,'Jasa sif',10);
  if(pt.track63!=null&&res.score>=70){
    const k=pt.track63;j.tracks[k]=(j.tracks[k]||0)+1;
    if(j.tracks[k]===3)U.reward(g,'jalur63-'+k,45,'Lencana '+fields[k]);
  }
  if(pt.island63!=null&&res.score>=60){
    const k=pt.island63;j.trips[k]=true;U.reward(g,'pulau63-'+k,35,'Tugas '+islands[k][0]);
  }
  g.requestSave(true);
 };
 const next=P.newDay;
 P.newDay=function(...args){
  const j=U.j63(this),day=this.st.day;
  const result=next.apply(this,args);
  if(day!==this.st.day){
   j.stress=Math.max(0,j.stress-(j.roster[day]===4?70:25));
   if(j.owned.clinic)U.record(this,'Pendapatan praktik',6);
   if(j.owned.flat)this.st.energy=Math.min(maxEnergy(this.st),this.st.energy+10);
   for(const d of Object.keys(j.roster))if(+d<day-14)delete j.roster[d];
   this.requestSave(true);
  }
  return result;
 };
 U.stat63=logs=>{
  let by={},sys={},count=0;
  for(const l of logs){
   const c=PCL_CASE_BY_ID[l.caseId];if(!c||!Number.isFinite(l.score))continue;
   count++;const k=caseSys(c),b=sys[k]??={pts:0,n:0};b.pts+=l.score;b.n++;
   for(const q of l.secs||[]){if(!q.w||!Number.isFinite(q.pts))continue;
    const z=by[q.name]??={pts:0,w:0};z.pts+=q.pts;z.w+=q.w;
   }
  }
  return {count,by,sys};
 };
 const chart=(b,arr)=>{
   const cv=U.el(b,'j63-chart',null,'canvas');cv.width=560;cv.height=300;
   const c=cv.getContext('2d');c.font='bold 15px sans-serif';c.textAlign='center';
   function loop(f,fill){
    c.beginPath();
    arr.forEach(([key,val],i)=>{
     const a=Math.PI*2*i/arr.length-Math.PI/2,rad=f==null?val:f;
     c.lineTo(280+Math.cos(a)*rad,150+Math.sin(a)*rad);
    });
    c.closePath();c.strokeStyle=fill?'#006d67':'#b1ced1';c.lineWidth=fill?3:1;c.stroke();
    if(fill){c.fillStyle='#10bfa34a';c.fill()}
   }
   for(const r of [25,50,75,100])loop(r,false);loop(null,true);
   arr.forEach(([k,v],i)=>{let a=Math.PI*2*i/arr.length-Math.PI/2;c.fillStyle='#15324b';c.fillText(k+' '+v+'%',280+Math.cos(a)*161,155+Math.sin(a)*126,210)});
   cv.setAttribute('aria-label',arr.map(([k,v])=>k+' '+v+'%').join(', '));
 };
 const sounds=[['normal','Jantung normal'],['murmur_s','Murmur sistolik'],['murmur_d','Murmur diastolik'],['wheeze','Wheezing'],['crackles','Ronki'],['stridor','Stridor'],['usus_normal','Bising usus'],['gallop','Gallop']];
 U.journey=(g,b,s,R,a)=>{
  const j=U.j63(g),day=g.st.day,section=a.section||'hari',v=U.state62(g);
  const go=k=>g.screen61('journey',{section:k});
  const grid=U.el(b,'j63-grid');
  const card=(name,desc='',cls='')=>U.card(grid,name,desc,'j63-card '+cls);
  const bt=(parent,label,fn,icon,cls='')=>U.btn(parent,label,fn,cls,icon);
  const page=(parent,label,k,ic)=>bt(parent,label,()=>g.screen61(k),ic);
  if(section==='hari'){
    const task=card('Sif tujuh hari','Satu kali bonus per hari untuk konsultasi saat sif aktif.');
    const slots=U.el(task,'j63-slots');
    a.d??=day;
    for(let i=day;i<day+7;i++)bt(slots,'H'+i+' · '+shifts[j.roster[i]||0],()=>{a.d=i;R()},null,a.d===i?'active':'');
    U.select(task,'Hari '+a.d,shifts.map((k,i)=>[i,k+['',' 06–14',' 14–22',' 22–06',' • pemulihan'][i]]),j.roster[a.d]||0,k=>{j.roster[a.d]=+k;R()});
    U.text(task,'Beban kerja '+j.stress+'% · '+(j.stress>=70?'Jadwalkan istirahat':'Beban terkendali'));
    U.meter(task,j.stress);
  }
  if(section==='handover'){
    const c=card('Serah terima',g.st.ward.length+' rawat inap · '+s.book.length+' konsultasi tersimpan');
    bt(c,'Lobi dan antrean',()=>{g.closePanel(true);g.goScene('lobby',[6.5,8.5,'up'])},'users');
    if(g.st.fac.igd)bt(c,'Jaga IGD',()=>{g.closePanel(true);g.goScene('igd',[1.5,6.5,'up'])},'hospital');
    const e=U.event62(g);
    bt(c,e.event[1]+' · '+e.q.status,()=>g.screen61('phone',{app:0}),'siren','j63-sos');
    bt(c,'Visite · '+g.st.ward.filter(w=>!w.visited).length+' menunggu',()=>go('ward'),'bed');
    bt(c,'Triase massal',()=>g.startMG('triase'),'ambulance');
    page(c,'Pasien & konsultasi','clinic','stethoscope');
  }
  if(section==='garage'){
    const travel=card('Garasi Sentosa','Kendarai kendaraan di pusat kota dengan arah, joystick atau ketuk tujuan. Turun otomatis saat memasuki gedung.','j63-wide');
    U.workshop65(g,travel,j,R);
    const row=U.row(travel);
    for(const [k,label,icon] of [['motor','Motor','bike'],['sedan','Mobil','car'],['ambulans','Ambulans','ambulance'],['','Jalan kaki','footprints']])
      bt(row,label,()=>g.ride63(k),icon,g.mount63===k?'active':'');
    U.choose(travel,[[-1,'Zoom −'],[0,'Normal'],[1,'Zoom +']],j.zoom,k=>{j.zoom=k;g.resize(true);R()});
  }
  if(section==='ward'){
   const c=card('Daftar bangsal',g.st.ward.length+' pasien aktif · '+g.st.stats.discharged+' pernah pulang');
   for(const w of g.st.ward)bt(c,w.name+' · '+wardBedLabel(w.bed)+' · '+(w.visited?'Sudah visite':'Visite'),()=>g.openVisite(w),'bed');
   if(g.st.fac.inap)bt(c,'Visite di bangsal',()=>{g.closePanel(true);g.goScene('inap',[1.5,6.5,'up'])},'door-open');
   if(!g.st.ward.length)U.text(c,'Pasien dengan disposisi rawat inap dari pelayanan dunia akan muncul di sini.');
   bt(c,'Fasilitas klinik',()=>g.openFacility(),'hospital');
   bt(c,'Antrean dan lift',()=>g.screen61('phone',{app:7}),'list-ordered');
   const h=card('Arsip kepulangan','Hingga 30 resume simulasi terakhir.');
   for(const x of j.archive){
     const d=U.el(h,'j63-detail',null,'details');U.el(d,'',x.name+' · H'+x.day,'summary');
     U.text(d,x.diagnosis);for(const n of x.notes)U.text(d,'H'+n.day+' · '+n.values.filter(Boolean).join(' / '));
   }
   if(!j.archive.length)U.text(h,'Resume akan tersimpan setelah pasien dipulangkan.');
  }
  if(section==='skill'){
   const c=card('Studio auskultasi','Suara sintetis untuk latihan. Aktifkan audio game terlebih dahulu.');
   const play=k=>{g.audio.unlock();g.audio.ausc(k);if(g.audio.muted)g.toast('Aktifkan suara di Pengaturan.')};
   a.sound??=Math.floor(Math.random()*sounds.length);
   bt(c,'Dengarkan soal',()=>play(sounds[a.sound][0]),'volume-2','active');
   U.select(c,'Identifikasi suara',[['','Pilih jawaban'],...sounds.map(([k,l],i)=>[i,l])],a.answer??'',k=>{if(k==='')return;a.answer=+k;R()});
   if(a.answer!=null){
     const ok=a.answer===a.sound;
     U.text(c,(ok?'Tepat. ':'Coba bandingkan. ')+sounds[a.sound][1]);
     if(ok&&!a.saved){j.audio++;a.saved=true;g.requestSave(true)}
     bt(c,'Putar pilihan saya',()=>play(sounds[a.answer][0]),'volume-1');
     bt(c,'Soal berikutnya',()=>{a.sound=(a.sound+1+Math.floor(Math.random()*7))%8;delete a.answer;delete a.saved;R()},'arrow-right');
   }
   const t=card('Perpustakaan','Buka alat latihan yang sesuai.');
   page(t,'Radiologi dan interpretasi','xray','scan-line');page(t,'Prosedur dan alat','proc','scissors');
   page(t,'Ujian OSCE','exam','timer');page(t,'Kartu kesalahan','replay','layers');
   bt(t,'Atlas 3D',()=>U.med(g,'page','medanat'),'box');
   const track=card('Rotasi spesialisasi','Skor ≥ 70 sebanyak tiga kali untuk memperoleh lencana. Jalur ini adalah latihan simulasi.','j63-wide');
   const r=U.el(track,'j63-options');
   fields.forEach((name,i)=>{
    const pool=PCL_CASES.filter(c=>match(c,i));
    bt(r,name+' · '+(j.tracks[i]||0),()=>{if(pool.length&&g.drillCase(U.pick(null,pool).id)){g.drillPt.track63=i;g.requestSave(true)}},'stethoscope').disabled=!pool.length;
   });
  }
  if(section==='trip'){
   const c=card('Penugasan Indonesia','Delapan tema fiktif. Gunakan lokasi Sentosa sebagai latar latihan. Selesaikan dengan skor ≥ 60 untuk stempel.','j63-wide');
   const r=U.el(c,'j63-options');
   islands.forEach(([name,topic,i],k)=>bt(r,(j.trips[k]?'✓ ':'')+name+' · '+topic,()=>{a.pick=k;R()},'map-pin',k===a.pick?'active':''));
   if(a.pick!=null){
    let k=a.pick,[name,topic,i]=islands[k];
    const box=card(name,topic+' · '+U.regions[i][0]);
    bt(box,'Lihat lokasi',()=>g.screen61('city',{idx:i}),'map');
    bt(box,'Mulai kasus',()=>{
      const sys=['hemato','kulit','respirasi','kardio','muskulo','reproduksi','respirasi','muskulo'][k];
      const pool=PCL_CASES.filter(x=>caseSys(x)===sys);
      if(!pool.length)return U.warn(g,'Kasus tidak tersedia.');
      if(g.drillCase(U.pick(null,pool).id)){g.drillPt.island63=k;g.requestSave(true)}
    },'play','active');
   }
   const l=card('Latihan insiden','Pilih koordinasi satu tim atau triase beberapa korban.');
   page(l,'Koordinasi tim','codeteam','siren');bt(l,'Triase START',()=>g.startMG('triase'),'ambulance');
  }
  if(section==='life'){
   const c=card('Rumah dan komunitas','Beban kerja '+j.stress+'% · '+(v.rest?'Mode santai':'Mode reguler'));
   page(c,'Pakaian & karakter','profile','shirt');
   bt(c,'Kucing peliharaan',()=>g.openCatPanel(),'cat');
   bt(c,'Belanja furnitur',()=>g.openShop(),'shopping-bag');
   bt(c,'Kontak wilayah',()=>g.screen61('phone',{app:2}),'messages-square');
   bt(c,'Istirahat 30 menit',()=>{
     if(g.st.time+30>=1440)return;
     g.st.time+=30;g.phase=phaseOf(g.st.time);j.stress=Math.max(0,j.stress-25);g.updateHUD(true);R()
   },'coffee').disabled=!j.stress||g.st.time+30>=1440;
   const prop=card('Properti','Saldo '+g.st.coins+' koin · Pembelian satu kali.');
   for(const [key,name,price,effect] of [['flat','Apartemen',90,'Tambahan hingga 10 energi setelah tidur'],['clinic','Praktik pribadi',140,'Pemasukan 6 koin setiap pergantian hari'],['villa','Vila pesisir',115,'Bebas biaya liburan']]){
    U.text(prop,effect);
    bt(prop,(j.owned[key]?'Masuk · ':'Beli · ')+name+(j.owned[key]?'':' · '+price),()=>{
     if(!j.owned[key]){
      if(!U.record(g,'Properti · '+name,-price))return;
      j.owned[key]=true;R();return;
     }
     g.st.started=true;g.closePanel(true);g.goScene('home63_'+key,[5.5,7,'up'])
    },'house');
   }
   const h=card('Cuti dan liburan','Pilih cuti untuk hari ini dari jadwal. Liburan memerlukan 2 jam dalam game.','j63-wide');
   for(const i of [2,8,11])bt(h,U.regions[i][0]+' · '+(j.owned.villa?'Gratis':'8 koin'),()=>{
    if(g.st.time+120>=1440||j.roster[day]!==4)return;
    if(!j.owned.villa&&!U.record(g,'Liburan',-8))return;
    g.st.time+=120;g.phase=phaseOf(g.st.time);j.stress=0;v.needs.fill(100);s.loc=i;s.visits[i]=true;
    g.st.started=true;g.closePanel(true);g.goScene('reg61_'+i,[5.5,7,'up']);g.requestSave(true)
   },'sun').disabled=j.roster[day]!==4||g.st.time+120>=1440;
  }
  if(section==='stats'){
   const logs=s.log.filter(x=>!a.week||x.day>=day-6),z=U.stat63(logs);
   const c=card('Kemampuan per tahap',z.count+' sesi · Rasio poin yang diperoleh terhadap bobot soal. Hingga 60 sesi terakhir.');
   U.choose(c,['Semua sesi','7 hari'],a.week||0,k=>{a.week=k;R()});
   const arr=Object.entries(z.by).map(([k,o])=>[k,Math.round(100*o.pts/o.w)]);
   if(arr.length>=3)chart(c,arr);
   if(!arr.length){U.text(c,'Selesaikan satu konsultasi untuk melihat grafik.');page(c,'Pilih kasus','clinic','stethoscope')}
   for(const [k,n] of arr){U.text(c,k+' · '+n+'%');U.meter(c,n)}
   const r=card('Skor per sistem','Rerata skor simulasi dari terendah. Ketuk sistem untuk latihan.');
   for(const [k,d] of Object.entries(z.sys).sort(([,x],[,y])=>x.pts/x.n-y.pts/y.n)){
    bt(r,(MED_SYS[k]||k)+' · '+Math.round(d.pts/d.n)+' / 100 · '+d.n+' sesi',()=>g.drillCase(U.pick(k).id),'play');
   }
   const h=card('Aktivitas 28 hari','Setiap kotak berisi jumlah sesi tersimpan pada hari permainan.','j63-wide');
   const heat=U.el(h,'j63-heat');
   for(let i=day-27;i<=day;i++){
     const n=s.log.filter(x=>x.day===i).length;
     const cell=U.el(heat,'',i<1?'':String(n));cell.title=i>0?'Hari '+i:'';
     cell.style.background=i<1?'#f1f4f6':['#e5edf1','#a7e5d5','#69ceae','#2a997f','#156b61'][Math.min(n,4)];
     cell.style.color=n>2?'#fff':'#174853';
   }
   const finance=card('Arus kas 7 hari','Transaksi tercatat di Rekening, maksimum 200 entri.','j63-wide');
   for(let i=Math.max(1,day-6);i<=day;i++){
    const tx=s.ledger.filter(o=>o.day===i),credit=tx.reduce((n,x)=>n+Math.max(0,x.n),0),debit=tx.reduce((n,x)=>n+Math.max(0,-x.n),0);
    U.text(finance,'Hari '+i+'   ·   masuk '+credit+'   ·   keluar '+debit+'   ·   neto '+(credit-debit));
   }
   page(finance,'Buka rekening','money','wallet');
  }
  if(section==='museum'){
   const m=card('Galeri pencapaian','Koleksi simulasi milik '+s.name,'j63-wide');
   const r=U.el(m,'j63-options');
   for(const [name,n,goal,img] of [['Pendengar teliti',j.audio,8,'radio_lobi'],['Dokter keliling',Object.keys(j.trips).length,8,'motor_parked'],['Sahabat warga',Object.values(v.friends).filter(x=>x.points>=50).length,4,'gift_flowers'],['Rotasi lengkap',Object.values(j.tracks).filter(x=>x>=3).length,10,'trophy_gold'],['Visite',g.st.stats.discharged,5,'ward_bed'],['Penjelajah',Object.keys(s.visits).length,12,'trophy_case']]){
     const f=U.card(r,(n>=goal?'✓ ':'')+name,n+' / '+goal,n>=goal?'minty':'');U.img(f,img);U.meter(f,100*n/goal);
   }
   bt(m,'Semua pencapaian',()=>g.openAchievements(),'trophy');page(m,'Riwayat kasus','records','history');
  }
 };
}
