{
 const U=pc6;
 U.ward63=(g,parent,w)=>{
   const daily=w.notes63??=[];
   const day=g.st.day;
   let n=daily.find(x=>x.day===day);
   if(!n){n={day,values:Array(12).fill('')};daily.unshift(n);if(daily.length>30)daily.pop()}
   const d=U.el(parent,'j63-detail',null,'details');
   U.el(d,'','Catatan visite · SOAP, pemantauan dan resume','summary');
   U.text(d,'Khusus pasien fiktif. Isi pengamatan latihan, lalu simpan sebelum mengambil keputusan visite.');
   const grid=U.el(d,'j63-inputs');
   const labels=['S · Keluhan','O · Temuan','A · Penilaian','P · Rencana','Nadi per menit','Suhu °C','Cairan masuk (mL)','Cairan keluar (mL)','Diet','Konsultasi','Edukasi','Resume pulang'];
   const cue=U.text(d,'');
   const balance=()=>{
     cue.textContent=n.values[6]!==''&&n.values[7]!==''?'Selisih cairan · '+Math.round((+n.values[6]-n.values[7])*100)/100+' mL':'';
   };
   labels.forEach((label,i)=>{
     const input=U.field(grid,label,n.values[i],val=>{n.values[i]=val.slice(0,220);balance();g.requestSave()},i>=4&&i<8?'number':'text');
     if(i>=4&&i<8)input.step='any';
   });
   balance();
   U.btn(d,'Simpan catatan',()=>{g.requestSave(true);g.toast('Catatan hari '+day+' tersimpan.','good')},'active','save');
   const prev=daily.filter(x=>x.day!==day);
   if(prev.length){
     U.head(d,'Riwayat observasi');
     for(const x of prev)U.text(d,'H'+x.day+' · '+x.values.map((v,i)=>v?labels[i]+' '+v:'').filter(Boolean).join(' / '));
   }
 };
 const hand=U.handover;
 U.handover=(g,v,s,R,pt,c,e,d)=>{
  hand(g,v,s,R,pt,c,e,d);
  const l=U.card(v,'Simulasi konsultasi spesialis','Umpan balik hanya menilai kelengkapan laporan.');
  U.select(l,'Tujuan',['Sp.PD','Sp.B','Sp.A','Sp.OG','Sp.N','Sp.JP','Sp.Rad','Sp.An'].map(x=>[x,x]),d.spec63||'Sp.PD',x=>{d.spec63=x;d.reply63='';R()});
  U.btn(l,'Tinjau SBAR',()=>{
   const missing=['S · Situasi','B · Latar belakang','A · Penilaian','R · Rekomendasi'].filter(k=>!d.notes[k]?.trim());
   d.reply63=(d.spec63||'Sp.PD')+' · '+(missing.length?'Lengkapi '+missing.join(', '):'Empat bagian tersedia. '+(!e.dx?'Diagnosis kerja belum tercatat. ':'' )+(!Object.keys(e.pf).length?'Temuan pemeriksaan belum tercatat. ':'')+'Periksa kembali kesesuaian isi dengan kasus.');
   R();
  },'','message-square');
  if(d.reply63)U.text(l,d.reply63);
 };
 const rx=U.rx;
 U.rx=(g,v,s,R,pt,c,e,d,k)=>{
   rx(g,v,s,R,pt,c,e,d,k);
   if(!e.rx.length)return;
   const box=U.card(v,'Pratinjau resep latihan','Simulasi • Tidak berlaku untuk pelayanan pasien');
   const preview=U.el(box,'j63-paper','', 'pre');
   const update=()=>{preview.textContent=e.rx.map(x=>{
    const q=d.rx[x]||{};return 'R/ '+medDrugName(x)+'  '+(q.form||'…')+'   No. '+(q.qty63||'…')+'\n    S. '+(q.sig||'…');
   }).join('\n\n')};
   for(const id of e.rx)U.field(box,'Jumlah • '+medDrugName(id),d.rx[id]?.qty63||'',x=>{(d.rx[id]??={}).qty63=x;update()});
   U.field(box,'Catatan konseling',d.counsel63||'',x=>d.counsel63=x);
   v.oninput=update;v.onchange=update;update();
 };
 const board=U.board;
 U.board=(g,v,s,R,pt,c,e,d,k)=>{
   const notes=U.card(v,'Daftar masalah','Satu masalah per baris. Catatan menyertai sesi pasien.');
   const tx=U.el(notes,'p6-area',null,'textarea');tx.value=d.problems63||'';tx.maxLength=900;
   tx.oninput=()=>{d.problems63=tx.value;g.requestSave()};
   board(g,v,s,R,pt,c,e,d,k);
 };
}
