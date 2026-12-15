/* ---------- events ---------- */
for(const [W,side] of [['Bank','bank'],['Pay','pay'],['Led','led']]){const d=$('#d'+W),inp=$('#f'+W);
  inp.addEventListener('change',e=>{const fs=[...e.target.files];e.target.value='';if(fs.length)addFiles(side,fs);});
  d.addEventListener('dragover',e=>{e.preventDefault();d.classList.add('on');});
  d.addEventListener('dragleave',()=>d.classList.remove('on'));
  d.addEventListener('drop',e=>{e.preventDefault();d.classList.remove('on');const fs=[...e.dataTransfer.files];if(fs.length)addFiles(side,fs);});}
$('#files').addEventListener('click',e=>{const b=e.target.closest('[data-rm]');if(!b)return;const [side,id]=b.dataset.rm.split('|');S.files[side]=S.files[side].filter(F=>F.id!==id);
  renderFiles();renderMap();if(S.files.bank.length&&S.files.pay.length&&!allMissing().length)run();else clearResults();toast('File removed');});
$('#bSample').addEventListener('click',()=>{loadSample();go('review');});
$('#bClear').addEventListener('click',()=>{resetAll();for(const k in MEM)delete MEM[k];$('#srcNote').textContent='Cleared. No file or result remains in this tab.';});
$('#bTpl').addEventListener('click',()=>saveFile('paymatch-payout-template.csv',toCsv([['Payout ID','Beneficiary Name','Beneficiary Account','IFSC','Amount','Mode','Status','UTR','Payout Date','Batch ID'],['PO-1001','Example Traders','50100234567812','HDFC0001234','25000.00','NEFT','SUCCESS','HDFCN52026120101','2026-12-01','']]),'Template downloaded'));
$('#pwBox').addEventListener('submit',e=>{e.preventDefault();if(!S.pend)return;const pw=$('#pw').value;$('#pw').value='';if(!pw)return;drain(pw);});
$('#pwSkip').addEventListener('click',()=>{S.queue.shift();S.pend=null;$('#pwBox').hidden=true;drain();});
$('#mapG').addEventListener('change',e=>{const t=e.target;if(t.tagName!=='SELECT')return;const F=S.files[t.dataset.side].find(F=>F.id===t.dataset.fid);if(!F)return;
  if(t.value)F.map[t.dataset.k]=t.value;else delete F.map[t.dataset.k];renderMap();});
$('#mapG').addEventListener('click',e=>{const b=e.target.closest('[data-use]');if(!b)return;e.preventDefault();const [side,id,k,...h]=b.dataset.use.split('|');const F=S.files[side].find(F=>F.id===id);if(!F)return;F.map[k]=h.join('|');renderMap();
  if(!allMissing().length&&S.files.bank.length&&S.files.pay.length){run();toast('All columns found. Results updated on Review.');}});
$('#bRun').addEventListener('click',()=>{run();if(S.res){go('review');toast('Reconciliation updated');}});
document.querySelectorAll('.tabs button').forEach(b=>b.addEventListener('click',()=>go(b.dataset.view)));
document.addEventListener('click',e=>{const g=e.target.closest('[data-goto]');if(g){go(g.dataset.goto);return;}if(e.target.closest('[data-sample]')){loadSample();return;}if(e.target.closest('#bGloss'))openGloss();});
$('#rail').addEventListener('click',e=>{const b=e.target.closest('.ri');if(!b)return;S.filter=b.dataset.cat;S.page=0;closeDrawer();render();});
$('#fCat').addEventListener('change',e=>{S.filter=e.target.value;S.page=0;closeDrawer();render();});
$('#fSt').addEventListener('change',e=>{S.st=e.target.value;S.page=0;renderTable();});
$('#q').addEventListener('input',e=>{S.q=e.target.value;S.page=0;renderTable();});
$('#tb').addEventListener('click',e=>{if(e.target.closest('select,input,button,label'))return;const tr=e.target.closest('tr[data-key]');if(!tr)return;const k=+tr.dataset.key;
  if(S.open===k&&!$('#drawer').hidden)closeDrawer();else openDrawer(k);});
$('#tb').addEventListener('change',e=>{const t=e.target;
  if(t.classList.contains('fs')){const r=S.res.rows[+t.dataset.key];trk(r).st=t.value;render();toast(t.value==='Resolved'?'Marked resolved':'Status: '+t.value);return;}
  if(t.dataset.sel!=null){const k=+t.dataset.sel;if(t.checked)S.sel.add(k);else S.sel.delete(k);renderTable();}});
$('#dwBody').addEventListener('click',e=>{const s=e.target.closest('[data-dst]');
  if(s&&S.open!=null){const r=S.res.rows[S.open];trk(r).st=s.dataset.dst;render();toast(s.dataset.dst==='Resolved'?'Marked resolved':'Status: '+s.dataset.dst);return;}
  const u=e.target.closest('[data-unmatch]');if(u){const r=S.res.rows[+u.dataset.unmatch];S.block.add(r.p.uid+'|'+r.b.uid);S.force.delete(r.p.uid);const pid=r.p.uid;run();reopenByPayout(pid);toast('Unmatched. Both sides are back in the list.');}});
$('#dwBody').addEventListener('change',e=>{const t=e.target;
  if(t.dataset.mpay&&t.value){const pid=t.dataset.mpay;S.force.set(pid,t.value);S.block.delete(pid+'|'+t.value);run();reopenByPayout(pid);toast('Matched by hand');}
  else if(t.dataset.mbank&&t.value){S.force.set(t.value,t.dataset.mbank);S.block.delete(t.value+'|'+t.dataset.mbank);const pid=t.value;run();reopenByPayout(pid);toast('Matched by hand');}});
function reopenByPayout(pid){const r=S.res&&S.res.rows.find(x=>x.p&&x.p.uid===pid);if(!r)return;S.filter='all';render();const i=filtered().findIndex(x=>x.key===r.key);if(i>=0){S.page=Math.floor(i/PG);renderTable();}openDrawer(r.key);}
$('#dwBody').addEventListener('input',e=>{const t=e.target;if(!t.classList.contains('fui'))return;const r=S.res.rows[+t.dataset.key];trk(r)[t.dataset.f]=t.value.trim();
  if(t.dataset.f==='owner'){const tr=document.querySelector('#tb tr[data-key="'+r.key+'"] .own');if(tr)tr.textContent=t.value.trim();}});
$('#dwX').addEventListener('click',closeDrawer);
$('#scrim').addEventListener('click',closeDrawer);
$('#dwPrev').addEventListener('click',()=>moveCur(-1));
$('#dwNext').addEventListener('click',()=>moveCur(1));
const KPI_GO={risk:['action','all'],watch:['watch','all'],match:['ok','all'],res:['action','Resolved']};
function openKpi(k){const m=KPI_GO[k];if(!m||!S.res)return;go('review');S.filter=m[0];S.st=m[1];S.q='';$('#q').value='';$('#fSt').value=m[1];S.page=0;closeDrawer();render();
  const card=$('#tb').closest('.card');if(card)card.scrollIntoView({behavior:'smooth',block:'start'});}
document.querySelectorAll('[data-kpi]').forEach(el=>{el.addEventListener('click',()=>openKpi(el.dataset.kpi));el.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();openKpi(el.dataset.kpi);}});});
$('#ckAll').addEventListener('change',e=>{for(const r of VIS.filter(isFlag)){if(e.target.checked)S.sel.add(r.key);else S.sel.delete(r.key);}renderTable();});
$('#bulkGo').addEventListener('click',()=>{const st=$('#bulkSt').value,ow=$('#bulkOw').value.trim();if(!st&&!ow){toast('Pick a status or type an owner first');return;}
  for(const k of S.sel){const t=trk(S.res.rows[k]);if(st)t.st=st;if(ow)t.owner=ow;}
  const n=S.sel.size;S.sel.clear();$('#bulkSt').value='';$('#bulkOw').value='';render();toast('Updated '+plural(n,'row'));});
$('#bulkCsv').addEventListener('click',()=>saveFile('paymatch-selected.csv',csvRows([...S.sel].map(k=>S.res.rows[k])),'Selected rows downloaded'));
$('#bulkX').addEventListener('click',()=>{S.sel.clear();renderTable();});
$('#pPrev').addEventListener('click',()=>{S.page--;renderTable();});
$('#pNext').addEventListener('click',()=>{S.page++;renderTable();});
$('#bFix').addEventListener('click',()=>{if(S.res)saveFile('paymatch-fix-file.csv',fixCsv(),'Fix file downloaded');});
$('#bCsv').addEventListener('click',()=>{if(!S.res)return;saveFile('paymatch-'+(S.filter==='all'?'all-rows':S.filter==='action'?'needs-action':S.filter)+'.csv',csvRows(filtered()),'CSV downloaded');});
$('#bRep').addEventListener('click',()=>{if(!S.res){toast('Add files first to build a report');return;}openReport();});
$('#repX').addEventListener('click',closeReport);
$('#rep').addEventListener('click',e=>{if(e.target===$('#rep'))closeReport();});
$('#repPdf').addEventListener('click',async()=>{const b=$('#repPdf');b.disabled=true;$('#repMsg').textContent='Preparing PDF…';
  try{const buf=await buildPdf();$('#repMsg').textContent='';await saveFile('paymatch-manager-report.pdf',buf,'Report PDF downloaded');}
  catch(e){$('#repMsg').textContent='Could not build the PDF. Use Copy as text instead.';}
  b.disabled=false;});
$('#repCopy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(summaryText());$('#repMsg').textContent='Copied. Paste it into email or chat.';}catch(e){$('#repMsg').textContent='Copy was blocked in this view.';}});
$('#fRestore').addEventListener('change',async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(!S.res){toast('Add your files first, then load saved progress');return;}
  try{const rows=parseCSV((await f.text()).replace(/^﻿/,''));const h=rows[0]||[];const ix=n=>h.indexOf(n);const iR=ix('PayMatch ref'),iS=ix('Follow-up status'),iO=ix('Owner'),iN=ix('Note');
    if(iR<0||iS<0)throw new Error('This is not a CSV downloaded from PayMatch.');
    const refs=new Set(S.res.rows.map(r=>r.ref));let n=0,miss=0;
    for(const r of rows.slice(1)){const ref=r[iR];if(!ref)continue;const st=STS.includes(r[iS])?r[iS]:'';if(!st)continue;
      if(!refs.has(ref)){miss++;continue;}TRK[ref]={st,owner:iO>=0?r[iO]||'':'',note:iN>=0?r[iN]||'':''};n++;}
    render();toast('Restored follow-up for '+plural(n,'payout')+(miss?'; '+miss+' saved rows are not in these files':''));
  }catch(err){toast(err.message||'Could not read that CSV');}});
$('#bInstall').addEventListener('click',async()=>{try{if($('#bInstall').dataset.s==='installed')await desk?.install?.open?.();else await desk?.install?.request?.();}catch(e){toast('Could not start the install here');}});
document.addEventListener('keydown',e=>{
  if(!$('#rep').hidden){if(e.key==='Escape')closeReport();return;}
  const typing=e.target.closest('input,textarea,select');
  if(e.key==='Escape'){if(typing&&e.target.id==='q'){e.target.blur();return;}if(!$('#drawer').hidden){closeDrawer();return;}}
  if(typing||VIEW!=='review'||!S.res)return;
  if(e.key==='/'){e.preventDefault();$('#q').focus();return;}
  if(e.key==='ArrowDown'||e.key==='j'){e.preventDefault();moveCur(1);}
  else if(e.key==='ArrowUp'||e.key==='k'){e.preventDefault();moveCur(-1);}
  else if(e.key==='Enter'&&S.open!=null){e.preventDefault();openDrawer(S.open);}
  else if(e.key==='x'&&S.open!=null){const r=S.res.rows[S.open];if(isFlag(r)){if(S.sel.has(r.key))S.sel.delete(r.key);else S.sel.add(r.key);const k=S.open;renderTable();const tr=document.querySelector('#tb tr[data-key="'+k+'"]');if(tr)tr.classList.add('cur');}}
});
window.addEventListener('resize',sizeKpi);
go('review');clearResults();renderFiles();renderMap();loadSample();
