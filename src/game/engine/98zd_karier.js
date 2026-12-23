/* ===================================================================
 * 98zd — MedPro 9: KARIER DOKTER, RUANG BARU, DAN PERBAIKAN DUNIA
 *   Tujuh jenjang dengan tempat kerja, sif, tugas, kejadian, dan operan.
 *   Semua data berada di save.six.karier9 (data gim, bukan data klinis).
 * =================================================================== */
{
 const U=pc6,P=PixelClinicGame.prototype;
 const TUGAS={
  mg:['Selesaikan satu latihan keterampilan',1,'Pusat latihan',g=>g.openTraining()],
  study:['Baca satu jurnal atau buku',1,'Perpustakaan',g=>pergi(g,'ruang9_pustaka',[5.5,7,'up'])],
  cases:['Selesaikan dua konsultasi',2,'Pilih pasien',g=>g.screen61('clinic')],
  dx:['Tegakkan satu diagnosis tepat',1,'Pilih pasien',g=>g.screen61('clinic')],
  exam:['Ikuti satu stasiun OSCE',1,'Buka OSCE',g=>g.screen61('exam')],
  posyandu:['Bantu Posyandu Mawar',1,'Ke balai warga',g=>pergi(g,'balai',[5,7,'up'])],
  uks:['Bantu UKS di SD Sentosa 1',1,'Ke sekolah',g=>pergi(g,'sekolah',[5.5,7,'up'])],
  hv:['Lakukan kunjungan rumah',1,'Ke rumah Bu Ani',g=>pergi(g,'rumahwarga',[4,5,'up'])],
  edu:['Adakan penyuluhan ruang tunggu',1,'Papan penyuluhan',g=>g.openPenyuluhan()],
  warga:['Tolong satu warga di jalan',1,'Ke kota',g=>pergi(g,'yard',CITY_BY.klinik.spawn)],
  triase:['Main triase massal START',1,'Mulai triase',g=>g.startMG('triase')],
  pupil:['Periksa refleks pupil',1,'Ambil senter',g=>g.startMG('pupil')],
  lasa:['Siapkan lima obat bernama mirip',1,'Ke rak obat',g=>g.startMG('lasa')],
  rjp:['Latih RJP dan AED',1,'Mulai RJP',g=>g.startMG('rjp')],
  ekg:['Baca satu set EKG',1,'Buka monitor',g=>g.startMG('ekg')],
  jahit:['Jahit luka di ruang operasi simulasi',1,'Ke ruang operasi',g=>pergi(g,'ruang9_ok',[5.5,7,'up'])],
  steril:['Sterilkan satu set alat',1,'Mulai sterilisasi',g=>g.startMG('steril')],
  code:['Pimpin satu Code Blue',1,'Buka Code Blue',g=>g.screen61('codeteam')],
  visite:['Visite satu pasien rawat inap',1,'Buka bangsal',g=>g.screen61('journey',{section:'ward'})],
 };
 // [nama, tempat, id ruang, spawn, jam mulai, jam selesai, tugas, honor, syarat naik {kunci:[jumlah,teks]}]
 const J=[
  ['Mahasiswa kedokteran','Kampus Medika','reg61_1',[5.5,7,'up'],8,16,['study','mg','exam','pupil'],8,{sif:[3,'sif belajar'],mg:[4,'latihan keterampilan'],cases:[2,'konsultasi']}],
  ['Koas','RS Pendidikan','reg61_5',[5.5,7,'up'],7,15,['cases','ekg','pupil','study','jahit'],12,{sif:[4,'sif jaga'],cases:[8,'konsultasi'],dx:[4,'diagnosis tepat'],operan:[3,'operan baik']}],
  ['Dokter internship','Lobi klinik Sentosa','lobby',[6.5,9,'up'],8,20,['cases','dx','lasa','rjp','edu'],16,{sif:[5,'sif jaga'],dx:[8,'diagnosis tepat'],operan:[4,'operan baik'],rjp:[1,'latihan RJP']}],
  ['Dokter Puskesmas','Pustu Melati','reg61_4',[5.5,7,'up'],7,15,['posyandu','uks','hv','edu','cases'],20,{sif:[6,'sif jaga'],luar:[5,'kegiatan luar gedung'],cases:[10,'konsultasi'],rep:[25,'reputasi']}],
  ['Dokter klinik','Poliklinik umum','poli',[4.5,6,'up'],8,20,['cases','dx','lasa','edu','steril'],24,{sif:[6,'sif jaga'],dx:[12,'diagnosis tepat'],edu:[4,'penyuluhan'],rep:[40,'reputasi']}],
  ['Dokter IGD','Pos jaga IGD','duty64',[5.5,4,'down'],0,24,['triase','code','rjp','cases','pupil','ekg'],30,{sif:[8,'sif jaga'],triase:[4,'triase'],code:[3,'Code Blue'],operan:[6,'operan baik']}],
  ['Dokter rumah sakit','RS Pendidikan','reg61_5',[5.5,7,'up'],7,21,['cases','jahit','visite','code','steril','exam'],36,null],
 ];
 const KJ=[
  ['Keluarga pasien marah karena menunggu lama.',[['Dengarkan, jelaskan urutan kegawatan, beri perkiraan waktu',3,-3,'Keluarga tenang setelah mengerti alasannya.'],['Minta mereka menunggu di luar',-3,0,'Suara di ruang tunggu makin keras.'],['Dahulukan pasiennya supaya cepat selesai',-2,-2,'Pasien lain yang lebih gawat jadi tertunda.']]],
  ['Teman jaga lupa menulis alergi obat di rekam medis.',[['Beri tahu langsung, lalu lengkapi bersama',3,-2,'Catatan lengkap sebelum resep ditulis.'],['Diamkan supaya tidak menyinggung',-3,0,'Perawat menemukannya saat hendak memberi obat.'],['Tegur di depan pasien',-2,0,'Pasien jadi ragu pada tim.']]],
  ['Listrik padam saat penyimpanan vaksin penuh.',[['Jangan buka pintu, catat suhu, siapkan kotak dingin',3,-3,'Suhu tetap terjaga sampai genset menyala.'],['Buka pintu untuk memeriksa satu per satu',-2,-2,'Suhu naik lebih cepat.'],['Tunggu listrik menyala',-1,0,'Tidak ada catatan suhu untuk dinilai.']]],
  ['Pasien lansia datang sendiri dan bingung membaca aturan minum obat.',[['Beri tanda waktu dengan gambar, minta ia mengulang',4,-4,'Ia dapat mengulang jadwalnya dengan benar.'],['Bacakan etiket sekali lagi',0,-1,'Ia mengangguk, tetapi masih ragu.'],['Minta ia bertanya kepada tetangga',-3,0,'Obatnya bisa salah diminum.']]],
  ['Wartawan meminta nama pasien kecelakaan.',[['Tolak menyebut identitas, arahkan ke humas',4,-1,'Kerahasiaan pasien terjaga.'],['Beri inisial dan alamat',-5,0,'Keluarga pasien mengenalinya dari berita.'],['Abaikan tanpa menjawab',0,0,'Wartawan bertanya kepada petugas lain.']]],
  ['Perawat baru gugup memasang infus.',[['Dampingi dan pandu langkahnya',4,-3,'Infus terpasang dan ia lebih percaya diri.'],['Ambil alih semuanya',0,-3,'Infus terpasang, ia belum belajar.'],['Suruh coba sampai berhasil',-3,0,'Pasien kesakitan karena tusukan berulang.']]],
  ['Pasien menawarkan amplop berisi uang.',[['Tolak dengan sopan dan ucapkan terima kasih',4,0,'Pasien menghargai kejujuran Anda.'],['Terima lalu beri antrean lebih cepat',-6,0,'Pasien lain melihatnya.'],['Terima dan simpan diam-diam',-5,0,'Perasaan tidak enak terbawa sampai pulang.']]],
  ['Hujan deras, ambulans sulit masuk gang.',[['Jemput dengan tandu bersama warga',4,-6,'Pasien tiba di ambulans dengan aman.'],['Minta keluarga menggendong',-2,0,'Pasien kesakitan sepanjang gang.'],['Tunggu hujan reda',-3,0,'Waktu penting terbuang.']]],
 ];
 const awal=lv=>lv>=71?6:lv>=56?5:lv>=41?4:lv>=26?3:lv>=16?2:lv>=6?1:0;
 U.kr9=g=>{const s=U.start(g);return s.karier9??={v:1,j:awal(g.st.level),hit:{},total:0,sif:null,log:[]}};
 U.J9=J;U.T9=TUGAS;
 const pergi=(g,id,sp)=>{g.st.started=true;g.closePanel(true);if(g.scene.id===id)g.toast('Anda sudah berada di sini.');else g.goScene(id,sp)};
 const jam=g=>g.st.time/60;
 const buka=(g,k)=>{const x=J[k.j],t=jam(g);return t>=x[4]&&t<x[5]};
 const jt=n=>String(n%24).padStart(2,'0')+'.00';
 const hitung=(g,k,key)=>key==='rep'?g.st.rep:k.hit[key]||0;
 U.catat9=(g,key,n=1)=>{
  if(!g?.st||n<=0)return;
  const k=U.kr9(g);k.hit[key]=(k.hit[key]||0)+n;
  if(['posyandu','uks','hv','warga'].includes(key))k.hit.luar=(k.hit.luar||0)+n;
  const S=k.sif;if(!S||S.day!==g.st.day)return;
  for(const t of S.t)if(t.k===key&&t.n<TUGAS[key][1]){t.n=Math.min(TUGAS[key][1],t.n+n);if(t.n>=TUGAS[key][1])g.toast('Tugas sif selesai: '+TUGAS[key][0],'good')}
 };
 U.mulai9=g=>{
  const k=U.kr9(g),x=J[k.j],r=mulberry32(g.st.day*97+k.j*13+k.total),pool=x[6].filter(t=>!(t==='hv'&&!g.hvPending?.())&&!(t==='visite'&&!g.st.ward.some(w=>!w.visited))&&!(t==='posyandu'&&![2,5].includes(g.st.day%7))&&!(t==='uks'&&g.st.day%7===0));
  const L=[];while(L.length<Math.min(3,pool.length)){const t=pool[Math.floor(r()*pool.length)];if(!L.includes(t))L.push(t)}
  k.sif={day:g.st.day,j:k.j,jam:jam(g),t:L.map(q=>({k:q,n:0})),kj:Math.floor(r()*KJ.length),jw:null,op:null};
  g.audio.play('quest');g.toast('Sif dimulai: '+x[0],'good');g.requestSave(true);
 };
 U.selesai9=g=>{
  const k=U.kr9(g),S=k.sif;if(!S)return;const x=J[S.j],n=S.t.filter(t=>t.n>=TUGAS[t.k][1]).length,ok=n===S.t.length,op=S.op??0;
  const upah=Math.round(x[7]*(0.4+0.4*n/S.t.length+0.2*op)),rep=(S.jw==null?0:KJ[S.kj][1][S.jw][1])+(ok?2:0);
  k.total++;k.sif=null;if(n>0)k.hit.sif=(k.hit.sif||0)+1;if(op>=.7)k.hit.operan=(k.hit.operan||0)+1;
  g.st.rep=Math.max(0,g.st.rep+rep);U.record(g,'Honor sif '+x[0],upah);g.gainXP(10+8*n);k.log.unshift({d:g.st.day,j:S.j,n,m:S.t.length,op,upah,rep});k.log=k.log.slice(0,30);
  if(g.achEvent)g.achEvent('sif9',{n});g.updateHUD(true);g.requestSave(true);g.toast('Sif selesai. Honor '+upah+' koin'+(rep?', reputasi '+(rep>0?'+':'')+rep:''),'good');
 };
 const syarat=(g,k)=>Object.entries(J[k.j][8]||{}).map(([key,[n,t]])=>({t,n,ada:hitung(g,k,key)}));
 U.naik9=g=>{const k=U.kr9(g);if(!J[k.j][8]||syarat(g,k).some(s=>s.ada<s.n))return false;k.j++;k.hit={};k.sif=null;U.record(g,'Naik jenjang: '+J[k.j][0],40+k.j*20);g.audio.play('quest');g.requestSave(true);return true};
 U.karier9=(g,b,R)=>{
  const k=U.kr9(g),x=J[k.j],st=g.st,S=k.sif;if(S&&S.day!==st.day)k.sif=null;
  const a=U.card(b,x[0],x[1]+'   ·   sif '+(x[5]-x[4]===24?'24 jam':jt(x[4])+' sampai '+jt(x[5])),'p6-focus');U.char(a,st.look);
  if(!k.sif){const di=g.scene.id===x[2],bk=buka(g,k);U.text(a,bk?(di?'Tempat kerja sudah buka.':'Datangi tempat kerja untuk memulai sif.'):'Sif berikutnya mulai pukul '+jt(x[4])+'. Sekarang '+U.time(st.time)+'.');if(!di)U.btn(a,'Ke '+x[1],()=>pergi(g,x[2],x[3]),'active','map-pin');else U.btn(a,'Mulai sif',()=>{U.mulai9(g);R()},'active','play').disabled=!bk||k.log[0]?.d===st.day&&k.log.filter(q=>q.d===st.day).length>=2;if(di&&k.log.filter(q=>q.d===st.day).length>=2)U.text(a,'Dua sif hari ini sudah selesai. Istirahat dulu.')}
  else{
   const s=k.sif;U.head(a,'Tugas sif');
   for(const t of s.t){const T=TUGAS[t.k],ok=t.n>=T[1],r=U.el(a,'p6-between k9-tugas'+(ok?' is-ok':''));U.text(r,(ok?'✓ ':'')+T[0]+(T[1]>1?'  '+t.n+' / '+T[1]:''));if(!ok)U.btn(r,T[2],()=>T[3](g),'')}
   const q=KJ[s.kj],c=U.card(b,'Kejadian saat sif',q[0]);
   if(s.jw==null)q[1].forEach((o,i)=>U.btn(c,o[0],()=>{s.jw=i;if(o[2])g.useEnergy?.(-o[2]);R()},''));else{U.text(c,'Pilihan Anda: '+q[1][s.jw][0]);U.text(c,q[1][s.jw][3]+(q[1][s.jw][1]?' Reputasi '+(q[1][s.jw][1]>0?'+':'')+q[1][s.jw][1]+' saat sif ditutup.':''))}
   const o=U.card(b,'Akhir sif',s.op==null?'Oper satu pasien ke petugas berikutnya sebelum pulang.':'Operan '+Math.round(s.op*100)+'% tepat.');
   if(s.op==null)U.btn(o,'Mulai operan SBAR',()=>g.startMG('operan',{selesai:v=>{s.op=v;g.requestSave(true)}}),'active','clipboard-list');
   U.btn(o,s.op==null?'Pulang tanpa operan':'Tutup sif',()=>{U.selesai9(g);R()},s.op==null?'':'active','door-open');
  }
  const d=U.card(b,x[8]?'Syarat menjadi '+J[k.j+1][0]:'Jenjang tertinggi',x[8]?'Dihitung sejak jenjang ini dimulai.':'Teruskan sif untuk menambah reputasi dan honor.');
  if(x[8]){const L=syarat(g,k);for(const q of L){U.text(d,(q.ada>=q.n?'✓ ':'')+Math.min(q.ada,q.n)+' / '+q.n+' '+q.t);U.meter(d,100*q.ada/q.n)}U.btn(d,'Naik jenjang',()=>{if(U.naik9(g))R()},'active','award').disabled=L.some(q=>q.ada<q.n)}
  const e=U.card(b,'Perjalanan karier');J.forEach((q,i)=>{const r=U.el(e,'p6-step '+(i<=k.j?'passed':''));U.icon(r,i<k.j?'check-circle':i===k.j?'star':'lock');U.el(r,'p6-h',q[0]);U.text(r,q[1])});
  if(k.log.length){const f=U.card(b,'Riwayat sif',k.total+' sif selesai');k.log.slice(0,8).forEach(q=>U.text(f,'Hari '+q.d+'   ·   '+J[q.j][0]+'   ·   '+q.n+' dari '+q.m+' tugas   ·   '+q.upah+' koin'))}
  U.text(b,'Jenjang, honor, dan syarat ini hanya untuk permainan. Bukan aturan pendidikan atau kepegawaian yang sebenarnya.');
 };
 const phone=U.phone;
 U.phone=function(g,b,s,R,a){
  if(a.app!==5||a.lama)return phone.apply(this,arguments);
  U.btn(b,'Semua aplikasi',()=>g.screen61('phone',{app:null}),'','arrow-left');const w=U.el(b,'p6-grid');U.karier9(g,w,R);
  U.btn(b,'Peminatan dan bonus harian',()=>g.screen61('phone',{app:5,lama:true}),'','sparkles');
 };
 const career=U.career;
 U.career=function(g,b,s,R){const k=U.kr9(g),x=J[k.j],c=U.card(b,'Jenjang sekarang: '+x[0],x[1]+(k.sif?'   ·   sif sedang berjalan':''),'minty');U.btn(c,'Sif dan syarat naik jenjang',()=>g.screen61('phone',{app:5}),'active','award');career.apply(this,arguments)};
 // Penghitung kemajuan memakai kejadian gim yang sudah ada.
 const quest=P.questEvent;P.questEvent=function(t,n){quest.apply(this,arguments);if(TUGAS[t]&&!['cases','dx','triase','edu'].includes(t)||t==='mg')U.catat9(this,t,n)};
 const fin=P.mgFinish;P.mgFinish=function(kind,score){const r=fin.apply(this,arguments);if(score>=.35&&['triase','pupil','lasa','rjp','ekg','steril','jahit'].includes(kind))U.catat9(this,kind);return r};
 const f62=U.finished62;U.finished62=(g,pt,c,res)=>{f62(g,pt,c,res);U.catat9(g,'cases');if(res.dxOk)U.catat9(g,'dx');if(pt.e61?.team)U.catat9(g,'code');else if(pt.e61?.exam)U.catat9(g,'exam')};
 const wb=P.weekBump;P.weekBump=function(k,n){const r=wb.apply(this,arguments);if(k==='edu')U.catat9(this,'edu',n||1);return r};
 const hari=P.newDay;P.newDay=function(...x){const d=this.st.day,k=U.kr9(this),r=hari.apply(this,x);if(d!==this.st.day&&k.sif)k.sif=null;return r};

 /* ---------- ruang baru dengan fungsi ---------- */
 const RG={
  pustaka:['Perpustakaan Medika','PUSTAKA','#7a4d8f',1,[['bookshelf_big',0,0,'baca'],['bookshelf_big',3,0,'baca'],['bookshelf_big',7,0,'cari'],['study_desk',1,3,'fokus'],['study_desk',7,5,'fokus'],['desk_pc',4,4,'kasus'],['papan_tulis',8,2,'kuis'],['plant',0,7],['palm_pot',10,7],['skeleton',10,4,'tulang']]],
  kantin:['Kantin RS Pendidikan','KANTIN','#c06a2b',5,[['kitchen',0,0,'masak'],['market_stall',4,0,'jajan'],['water_disp',8,0,'minum'],['dining',1,3,'makan'],['dining',6,3,'makan'],['radio_lobi',10,2,'ngobrol'],['plant',0,7],['palm_pot',10,7],['health_board',8,6,'gizi']]],
  ok:['Ruang operasi simulasi','OPERASI','#147d74',5,[['lamp_exam',3,1,'lampu'],['exam_bed',4,3,'jahit'],['sink',0,0,'cuci'],['cabinet_med',7,0,'alat'],['monitor_cart',8,3,'ekg'],['crash_cart',1,4,'rjp'],['whiteboard',9,0,'ceklis'],['sanitizer',10,5,'cuci'],['iv_pole',2,2,'infus']]],
 };
 const sudah=(g,k)=>{const s=U.start(g);s.pakai9??={};const h=s.pakai9[k]===g.st.day;return h};
 const pakai=(g,k)=>{U.start(g).pakai9[k]=g.st.day};
 const waktu=(g,m)=>{if(g.st.time+m>=1440){g.toast('Sudah terlalu larut.');return false}g.st.time+=m;g.phase=phaseOf(g.st.time);return true};
 const makan=(g,nm,harga,en)=>{if(sudah(g,nm))return g.toast('Hari ini Anda sudah '+nm.toLowerCase()+'.');if(!waktu(g,15)||!U.record(g,nm,-harga))return;pakai(g,nm);g.addEnergy(en);const v=U.state62(g);v.needs[0]=100;g.questEvent('homecare',1);g.updateHUD(true);g.toast('Energi +'+en,'good')};
 const CEK=[['Sebelum induksi',['Identitas, lokasi, prosedur, dan persetujuan','Tanda lokasi operasi','Mesin anestesi dan obat','Alergi','Risiko jalan napas dan perdarahan']],['Sebelum insisi',['Tim menyebut nama dan peran','Konfirmasi pasien, prosedur, dan lokasi','Antibiotik profilaksis','Antisipasi kejadian kritis','Foto penunjang tampil']],['Sebelum keluar ruangan',['Nama tindakan dicatat','Hitung alat, kasa, dan jarum','Label spesimen','Masalah peralatan','Rencana pemulihan']]];
 const ceklis=g=>{const S={},all=shuffleArr(CEK.flatMap(([,L],i)=>L.map(t=>({t,i}))));let salah=0,done=false;g.openPanel('ceklis9','Ceklis keselamatan bedah','clipboard-list',(b,p)=>{if(done){U.el(b,'p6-h',salah?'Ceklis lengkap dengan '+salah+' koreksi':'Ceklis lengkap tanpa koreksi');U.text(b,'Tiga tahap mengikuti WHO Surgical Safety Checklist.');U.btn(b,'Mulai menjahit',()=>g.startMG('jahit'),'active');return}const n=all.find(x=>!S[x.t]);U.text(b,'Kapan butir ini diperiksa?');U.el(b,'p6-big',n.t);CEK.forEach(([k],i)=>U.btn(b,k,()=>{if(i===n.i)S[n.t]=1;else{salah++;g.audio.play('error');g.toast('Belum tepat. Coba tahap lain.')}if(Object.keys(S).length===all.length){done=true;if(!sudah(g,'ceklis')){pakai(g,'ceklis');g.gainXP(20)}g.requestSave(true)}p.refresh()},''));U.meter(b,100*Object.keys(S).length/all.length)},{cls:'station64'})};
 const AK={
  baca:['Baca jurnal 30 menit',g=>{if(!waktu(g,30))return;g.questEvent('study',1);if(!sudah(g,'baca9')){pakai(g,'baca9');g.gainXP(12)}g.updateHUD(true);const L=PCL_CASES.filter(c=>c.mp),c=U.pick(null,L);g.openPanel('baca9','Meja baca','book-open',b=>{U.el(b,'p6-h',c.name);U.text(b,(c.edu||c.teach||'').toString().slice(0,420)||'Buka materi lengkapnya di MedPro.');U.btn(b,'Baca materi '+c.name,()=>U.med(g,'disease',c.mp),'active','book-open');U.btn(b,'Latih kasusnya',()=>g.drillCase(c.id),'','stethoscope')},{cls:'station64'})}],
  cari:['Cari materi',g=>U.med(g,'page','mdz')],fokus:['Belajar tenang 45 menit',g=>{if(!waktu(g,45))return;U.j63(g).stress=Math.max(0,U.j63(g).stress-10);g.questEvent('study',1);if(!sudah(g,'fokus9')){pakai(g,'fokus9');g.gainXP(18)}g.useEnergy?.(4);g.updateHUD(true);g.toast('Sesi belajar selesai.','good')}],
  kasus:['Buku kasus',g=>g.screen61('records')],kuis:['Kuis kilat diagnosis',g=>g.startMG('kuis')],tulang:['Tunjuk nama tulang',g=>g.startMG('tulang')],
  masak:['Susun Isi Piringku',g=>g.startMG('piring')],jajan:['Beli camilan, 3 koin',g=>makan(g,'Jajan',3,8)],minum:['Minum air',g=>makan(g,'Minum',0,3)],makan:['Makan siang, 6 koin',g=>makan(g,'Makan siang',6,22)],ngobrol:['Hubungi rekan',g=>g.screen61('phone',{app:2})],gizi:['Ukur IMT',g=>g.startMG('imt')],
  lampu:['Nyalakan lampu operasi',g=>{g.lampu9=!g.lampu9;g.audio.play('click')}],jahit:['Jahit luka simulasi',g=>g.startMG('jahit')],cuci:['Cuci tangan bedah',g=>g.startMG('cuci')],alat:['Sterilkan alat',g=>g.startMG('steril')],ekg:['Baca monitor',g=>g.startMG('ekg')],rjp:['Latih RJP',g=>g.startMG('rjp')],ceklis:['Ceklis keselamatan bedah',ceklis],infus:['Hitung tetesan infus',g=>g.startMG('infus')],
 };
 U.ruang9=RG;
 for(const [k,[name,sign,col,reg]] of Object.entries(RG)){const id='ruang9_'+k,from='reg61_'+reg;TOWN_ROOMS[id]=ROOM_STYLE[id]={...TOWN_ROOMS[from],name,sign:[sign,col],wa:col,waL:shade(col,-.16),trim:col,f1:k==='kantin'?'#f6e6cd':k==='pustaka'?'#eadcc7':'#e4f1f0',f2:k==='kantin'?'#ecd5b1':k==='pustaka'?'#dcc7a8':'#d3e6e4'};SCENE_DEFS[id]={...SCENE_DEFS[from],id,name,exits:[{...SCENE_DEFS[from].exits[0],to:from,spawn:null,label:'Kembali · '+U.regions[reg][0]}]}}
 const kosong=(L,W,H,x,y)=>{if(x<0||y<0||x>=W||y>=H)return false;return !L.some(o=>{const d=ITEMS[o.type];if(!d||d.solid===false||d.flat)return false;const w=o.rot?d.d:d.w,q=o.rot?d.w:d.d;return x>=o.a&&x<o.a+w&&y>=o.b&&y<o.b+q})};
 const lay=U.layout;
 U.layout=(id,st)=>{
  if(id.startsWith('ruang9_'))return RG[id.slice(7)][4].map(([type,a,b,key])=>({type,a,b,rot:0,key9:key||null,ruang9:true}));
  const L=lay(id,st).slice();const m=/^reg61_(\d+)$/.exec(id);
  if(m)for(const [k,q] of Object.entries(RG))if(q[3]===+m[1]){ // pintu di dinding kiri, pada petak yang bebas sampai ke lorong
   for(const y of [2,3,5,6,1,7]){if(!kosong(L,11,8,0,y)||!kosong(L,11,8,1,y)||L.some(o=>o.pintu9&&Math.abs(o.b-y)<1))continue;L.push({type:'pass62',a:0,b:y,rot:1,region:+m[1],six:'trip',pintu9:k});if(!U.valid61({door:5,floor:0,items:L})){L.pop();continue}SCENE_DEFS['ruang9_'+k].exits[0].spawn=[1.5,y+.5,'right'];break}
  }
  // Petak datang dari ruang belakang tidak boleh tertutup perabot.
  if(m&&SCENE_DEFS['annex62_'+m[1]]){const ex=SCENE_DEFS['annex62_'+m[1]].exits[0];for(const [x,y] of [[2,5],[1,4],[1,5],[2,4],[3,5],[2,6],[3,6]])if(kosong(L,11,8,x,y)){ex.spawn=[x+.5,y+.5,'up'];break}}
  return L;
 };
 for(const q of ['reg61_1','reg61_5'])U.layout(q,{});
 const act=P.objAction;
 P.objAction=function(o){
  if(o?.pintu9)return {label:RG[o.pintu9][0],fn:()=>this.goScene('ruang9_'+o.pintu9,[5.5,7,'up'])};
  if(o?.ruang9)return o.key9?{label:AK[o.key9][0],fn:()=>AK[o.key9][1](this)}:null;
  return act.apply(this,arguments);
 };
 const tr=U.trip;
 U.trip=function(g,b,s,R,a){const i=a.region??s.loc;for(const [k,q] of Object.entries(RG))if(q[3]===i&&g.scene.id==='reg61_'+i)U.btn(b,'Masuk · '+q[0],()=>{g.closePanel(true);g.goScene('ruang9_'+k,[5.5,7,'up'])},'active','door-open');const k=U.kr9(g);if(J[k.j][2]==='reg61_'+i)U.btn(b,k.sif?'Lanjutkan sif':'Mulai sif '+J[k.j][0],()=>g.screen61('phone',{app:5}),'mint','award');tr.apply(this,arguments)};

 /* ---------- perbaikan dunia ---------- */
 // Sofa pos jaga dahulu menutup pintu dari lobi.
 const r64=U.room64;U.room64=id=>r64(id).map(o=>id==='duty64'&&o.type==='sofa'?{...o,a:2,b:4}:o);
 // Kendaraan memakai panjang badannya sendiri saat menabrak bangunan, pohon, dan pagar.
 const gerak=P.movePlayer;
 P.movePlayer=function(da,db){
  const kd=this.mount63;if(!kd||this.scene.id!=='yard')return gerak.apply(this,arguments);
  const p=this.player,L=Math.max(.45,VEH_KINDS[kd].L/2-.12),dekat=this.scene.def.exits.some(e=>p.a>e.a0-.7&&p.a<e.a1+.7&&Math.abs(p.b-(e.b0+e.b1)/2)<L+1);
  const datar=Math.abs(da)>=Math.abs(db),s=Math.sign(datar?da:db);
  if(!dekat&&s){const x=p.a+(datar?s*L+da:0),y=p.b+(datar?0:s*L+db);if(this.blocked(x,y,.2)&&!this.blocked(p.a+(datar?s*.3:0),p.b+(datar?0:s*.3),.2)){datar?da=0:db=0;this.tabrak9=(this.tabrak9||0)+1}else this.tabrak9=0}
  gerak.call(this,da,db);
 };
 // Benda di balik benda lain tetap dapat dipakai dari jarak dua petak.
 const dekat=P.adjacentTiles;
 P.adjacentTiles=function(o){const L=dekat.apply(this,arguments);if(L.length||!o?.def)return L;const sc=this.scene,R=[];for(let a=o.a-2;a<=o.a+o.w+1;a++)for(let b=o.b-2;b<=o.b+o.d+1;b++)if(a>=0&&b>=0&&a<sc.W&&b<sc.H&&!sc.solid[b*sc.W+a])R.push([a,b]);return R};
 const lt=P.light61;P.light61=function(c){lt.call(this,c);if(this.scene.id==='ruang9_ok'&&this.lampu9){c.save();const o=this.scene.objects.find(q=>q.type==='exam_bed');if(o){const x=this.offX+isoX(o.a+o.w/2,o.b+o.d/2),y=this.offY+isoY(o.a+o.w/2,o.b+o.d/2),q=c.createRadialGradient(x,y-8,4,x,y-8,58);q.addColorStop(0,'rgba(255,250,214,.55)');q.addColorStop(1,'rgba(255,250,214,0)');c.fillStyle=q;c.fillRect(x-60,y-68,120,120)}c.restore()}};
 // Setiap warga bernama satu orang. Nama yang sudah dipakai diganti dengan nama lain yang masih bebas.
 TOWN_NAMES_L.push('Pak Hendra','Mas Galang','Pak Ujang','Bang Rahmat','Mas Yoga','Pak Komang','Mas Anwar','Pak Lukman','Bang Ucok','Mas Seno','Pak Burhan','Mas Taufan','Pak Wira','Mas Irfan','Pak Nyoman','Bang Jefri','Mas Rendi','Pak Sutrisno','Kang Dadang','Pak Hasan','Mas Fikri','Pak Alex');
 TOWN_NAMES_P.push('Bu Ratna','Mbak Ayu','Bu Halimah','Mbak Intan','Bu Kartini','Teh Neneng','Mbak Tika','Bu Lestari','Bu Marni','Mbak Wulan','Bu Yanti','Mbak Sekar','Bu Rosa','Mbak Nurul');
 const lain=(nm,pakai)=>{for(const P9 of [TOWN_NAMES_K,TOWN_NAMES_P,TOWN_NAMES_L])if(P9.includes(nm)){const q=P9.find(x=>!pakai.has(x));if(q)return q}return nm};
 U.unik9=(L,pakai)=>{for(const w of L){if(!w.name)continue;if(pakai.has(w.name))w.name=lain(w.name,pakai);pakai.add(w.name)}return L};
 const is=P.initStaff;P.initStaff=function(){const r=is.apply(this,arguments),tetap=new Set(this.staff.filter(w=>!w.npc).map(w=>w.name));U.unik9(this.staff.filter(w=>w.npc),tetap);return r};
 const sp=P.spawnPed;P.spawnPed=function(){const q=sp.apply(this,arguments);if(q&&q.name){const L=(this.city?.peds||[]).filter(w=>w!==q),pakai=new Set([...L.map(w=>w.name),...this.staff.map(w=>w.name)]);if(pakai.has(q.name)){const n=lain(q.name,pakai);q.name=n!==q.name?n:lain(q.name,new Set(L.map(w=>w.name)))}}return q};
}
