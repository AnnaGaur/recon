/* ---------- workspace UI ---------- */
const SHORT={nostat:'Bank paid, status pending',failed:'Bank paid, system failed',rev:'Reversed by bank',nodebit:'Not debited by bank',dup:'Duplicate',amt:'Amount differs',pend:'Not on statement yet',noled:'Not in ledger',chg:'Charges and GST',bank:'Bank only',ok:'Matched'};
const inrC=n=>{n=n||0;if(n>=1e7)return '₹'+(n/1e7).toFixed(2)+' Cr';if(n>=1e5)return '₹'+(n/1e5).toFixed(2)+' L';return inr(n);};
const SIDE_LBL={bank:'Statement',pay:'Payout file',led:'Ledger'};
const DEF_META={bank:'One or more. Add every account and day you pay from.',pay:'Exports from your payout tool or ERP (SAP, Tally, Zoho).',led:'Vendor payments from your books. Confirms missing statuses and finds payments not booked.'};
let VIEW='review';
function go(v){VIEW=v;for(const [id,k] of [['vReview','review'],['vFiles','files'],['vCols','cols']])$('#'+id).hidden=k!==v;
  document.querySelectorAll('.tabs button').forEach(b=>b.setAttribute('aria-selected',String(b.dataset.view===v)));
  if(v!=='review')closeDrawer();sizeKpi();}
function sizeKpi(){const k=document.querySelector('.kpis');document.documentElement.style.setProperty('--kh',(k?k.offsetHeight:62)+'px');}
function steps(){const n=[].concat(...Object.values(S.files)).length;$('#bdFiles').textContent=n?String(n):'';
  const m=allMissing().length;const bc=$('#bdCols');bc.textContent=m?String(m):(n?'✓':'');bc.classList.toggle('bad',m>0);bc.classList.toggle('ok',!m&&n>0);}
function renderFiles(){
  const rows=[].concat(...['bank','pay','led'].map(side=>S.files[side].map(F=>({side,F}))));
  $('#files').innerHTML=rows.length?'<div class="card fwrap"><table class="fl"><thead><tr><th>Type</th><th>File</th><th>Recognised as</th><th class="n">Rows</th><th></th></tr></thead><tbody>'+rows.map(({side,F})=>'<tr><td>'+SIDE_LBL[side]+'</td><td class="mono">'+esc(F.name)+'</td><td>'+esc(side==='bank'?bankLabel(F.det):'—')+'</td><td class="n">'+F.t.recs.length.toLocaleString('en-IN')+'</td><td class="n">'+(S.sample?'':'<button class="ghost" data-rm="'+side+'|'+F.id+'" aria-label="Remove '+esc(F.name)+'">Remove</button>')+'</td></tr>').join('')+'</tbody></table></div>':'';
  for(const [side,W] of [['bank','Bank'],['pay','Pay'],['led','Led']]){const fs=S.files[side];$('#d'+W).classList.toggle('has',fs.length>0);
    $('#m'+W).textContent=fs.length?plural(fs.length,'file')+' · '+fs.reduce((a,F)=>a+F.t.recs.length,0).toLocaleString('en-IN')+' rows. Add more anytime.':DEF_META[side];}
  $('#srcFlag').textContent=S.sample?'Sample data':'';
  steps();
}
function allMissing(){const out=[];for(const side of ['bank','pay','led'])for(const F of S.files[side])for(const k of missingFor(side,F.map))out.push({side,F,k});return out;}
function renderMap(){
  const blocks=[];
  for(const side of ['bank','pay','led'])for(const F of S.files[side]){
    const miss=missingFor(side,F.map);
    const opts=v=>'<option value="">Not in file</option>'+F.t.headers.map(h=>'<option'+(h===v?' selected':'')+' value="'+esc(h)+'">'+esc(h)+'</option>').join('');
    const ex=k=>{const h=F.map[k];if(!h)return '';const v=F.t.recs.find(r=>r[h]!==''&&r[h]!=null)?.[h];if(v==null)return '';const sv=v instanceof Date?fmtD(parseDate(v)):String(v);return '<span class="sm">e.g. '+esc(sv.length>40?sv.slice(0,40)+'…':sv)+'</span>';};
    blocks.push('<div class="mcard'+(miss.length?' bad':'')+'"><h3 class="mono">'+esc(F.name)+'</h3><p class="sm">'+SIDE_LBL[side]+(side==='bank'?' · '+esc(bankLabel(F.det)):'')+'</p>'+SHOW[side].map(k=>{const f=fieldOf(side,k);const isM=miss.includes(k);
      let sg='';if(isM){const h=suggest(side,F,k);sg='<div class="sug">'+(side==='bank'&&k==='debit'?'Pick the debit (withdrawal) column, or one amount column.':'Needed.')+(h?' <button data-use="'+side+'|'+F.id+'|'+k+'|'+esc(h)+'">Use “'+esc(h)+'”</button>':'')+'</div>';}
      return '<label class="fld'+(isM?' miss':'')+'"><span>'+esc(f.l)+(f.req?' <span class="req" aria-label="required">*</span>':'')+'</span><span><select data-side="'+side+'" data-fid="'+F.id+'" data-k="'+k+'">'+opts(F.map[k])+'</select>'+ex(k)+sg+'</span></label>';}).join('')+'</div>');}
  $('#mapG').innerHTML=blocks.join('')||'<p class="sm">Add files on the Files screen to see their columns.</p>';
  const miss=allMissing();
  $('#mapMsg').textContent=miss.length?plural(miss.length,'column')+' still needed':'';
  $('#bRun').disabled=!S.files.bank.length||!S.files.pay.length||miss.length>0;
  $('#mapSum').textContent='Columns'+(blocks.length?(miss.length?'':' · all found'):'');
  steps();
}
function render(){
  const R=S.res;if(!R)return;const s=sum(R.rows);
  const risk=HIGH.reduce((a,k)=>a+s[k].v,0),nAct=HIGH.reduce((a,k)=>a+s[k].n,0),payRows=payCount(R);
  const nFlag=R.rows.filter(isFlag).length;const fl=R.rows.filter(isHigh),res=fl.filter(r=>trk(r).st==='Resolved').length;
  $('#kRisk').textContent=inr(risk);$('#kAct').textContent=String(nAct);$('#kFlag').textContent=String(nFlag);
  $('#kRes').textContent=res+' of '+fl.length;
  $('#kMatch').textContent=Math.round(s.ok.n/Math.max(1,payRows)*100)+'%';$('#kMatchS').textContent=s.ok.n+' of '+payRows+' payouts agree with the bank';
  $('#kWatch').textContent=String(s.pend.n+s.noled.n);
  $('#kPeriod').textContent=fmtD(R.bankMin)+' to '+fmtD(R.bankMax);
  const item=(k,label,n,sev)=>'<button class="ri'+(S.filter===k?' sel':'')+'" data-cat="'+k+'" aria-pressed="'+(S.filter===k)+'" title="'+esc(CAT[k]?CAT[k].why:'')+'"><span class="dot d-'+sev+'"></span>'+esc(label)+'<span class="rn">'+n+'</span></button>';
  let rail=item('errors','All errors',nFlag,'high')+ORDER.filter(k=>s[k].n).map(k=>item(k,SHORT[k],s[k].n,CAT[k].sev)).join('')+item('all','All rows',R.rows.length,'all');
  const wk=d=>{const dow=(new Date(d*864e5).getUTCDay()+6)%7;return d-dow;};
  const weeks=new Map();for(const r of fl){const d=r.b?.date??r.p?.date;if(d==null)continue;const w=wk(d);weeks.set(w,(weeks.get(w)||0)+r.risk);}
  const tw=$('#trend');
  if(R.bankMax-R.bankMin>=7&&weeks.size>=2){const ws=[...weeks].sort((a,b)=>a[0]-b[0]),m=Math.max(...ws.map(x=>x[1]));
    tw.hidden=false;tw.innerHTML='<b>Money at risk by week</b>'+ws.map(([w,v])=>'<div class="tr"><span>Week of '+esc(fmtD(w).slice(0,6))+'</span><span class="tb2"><i style="width:'+(100*v/m).toFixed(1)+'%"></i></span><span>'+esc(inrC(v))+'</span></div>').join('');}
  else tw.hidden=true;
  $('#rail').innerHTML=rail;
  const fx=fixRows();$('#fixBar').hidden=!fx.length;
  if(fx.length){const toS=fx.filter(f=>f.to==='SUCCESS').length,toF=fx.length-toS;
    $('#fixN').textContent=plural(fx.length,'payout status','payout statuses')+' are wrong in your payout system.';
    $('#fixD').textContent=[toS?toS+' paid but not marked success':'',toF?toF+' returned but still marked success':''].filter(Boolean).join(', ')+'. The fix file has each payout ID, its correct status and the bank UTR.';}
  const fo=[['errors','All errors ('+nFlag+')'],['watch','To watch ('+(s.pend.n+s.noled.n)+')'],['all','All rows ('+R.rows.length+')']].concat(ORDER.filter(k=>s[k].n).map(k=>[k,SHORT[k]+' ('+s[k].n+')']));
  $('#fCat').innerHTML=fo.map(([v,l])=>'<option value="'+v+'"'+(v===S.filter?' selected':'')+'>'+esc(l)+'</option>').join('');
  renderTable();steps();sizeKpi();
  if(S.open!=null&&!$('#drawer').hidden)openDrawer(S.open,true);
}
const PG=100;
let VIS=[];
function renderTable(){
  const rows=filtered(),pages=Math.max(1,Math.ceil(rows.length/PG));S.page=Math.min(S.page,pages-1);
  VIS=rows.slice(S.page*PG,S.page*PG+PG);
  $('#tb').innerHTML=VIS.length?VIS.map((r,i)=>{const c=CAT[r.cat],p=r.p,b=r.b,date=p&&p.date!=null?p.date:b?.date;const t=isFlag(r)?trk(r):null;
    return '<tr class="'+(t&&t.st==='Resolved'?'done':'')+(S.open===r.key?' cur':'')+'" data-key="'+r.key+'" title="'+esc(r.why)+'">'
      +'<td class="k">'+(t?'<input type="checkbox" class="ck" data-sel="'+r.key+'" aria-label="Select row"'+(S.sel.has(r.key)?' checked':'')+'>':'')+'</td>'
      +'<td class="c-iss"><span class="pill p-'+c.sev+'"><span class="dot d-'+c.sev+'"></span>'+esc(SHORT[r.cat])+'</span></td>'
      +'<td class="c-ben"><div class="nm">'+(p?esc(p.name):'<span class="blank">'+esc(b.narr.slice(0,34))+'</span>')+'</div></td>'
      +'<td class="c-id id2">'+esc(p?(p.id||'—'):'—')+'</td>'
      +'<td class="c-utr id2">'+esc(p?(p.utrRaw||(r.bulk?'bulk debit':'—')):(b.ref||'—'))+'</td>'
      +'<td class="c-date">'+esc(fmtD(date).slice(0,6))+'</td>'
      +'<td class="n c-sys">'+(p?esc(inr(p.amount))+'<div class="sst2">'+(p.raw?esc(p.raw):'<i>Blank</i>')+'</div>':'—')+'</td>'
      +'<td class="n c-bank">'+(b?esc(inr(r.bulk?p.amount:b.dr)):'—')+'</td>'
      +'<td class="n c-risk">'+(isHigh(r)?'<span class="rk">'+esc(inr(r.risk))+'</span>':'<span class="sm">—</span>')+'</td>'
      +'<td class="k c-fu">'+(t?'<select class="fs s-'+t.st.split(' ')[0]+'" data-key="'+r.key+'" aria-label="Follow-up status">'+STS.map(x=>'<option'+(x===t.st?' selected':'')+'>'+x+'</option>').join('')+'</select>':'<span class="sm">—</span>')+'</td>'
      +'<td class="c-own"><div class="own">'+esc(TRK[r.ref]?.owner||'')+'</div></td></tr>';}).join('')
   :'<tr><td colspan="12"><div class="empty"><b>No rows here</b>'+(S.res?'Try another category, or clear the search.':'')+'</div></td></tr>';
  const fl=rows.filter(isFlag),done=fl.filter(r=>trk(r).st==='Resolved').length;
  $('#pgInfo').textContent=rows.length?(S.page*PG+1)+'–'+(S.page*PG+VIS.length)+' of '+rows.length+' rows'+(fl.length?' · '+done+' of '+fl.length+' resolved':''):'';
  $('#pPrev').disabled=S.page===0;$('#pNext').disabled=S.page>=pages-1;$('#pgBtns').hidden=pages<=1;
  const fv=VIS.filter(isFlag);$('#ckAll').checked=fv.length>0&&fv.every(r=>S.sel.has(r.key));
  $('#bulk').hidden=!S.sel.size;$('#bulkN').textContent=S.sel.size+' selected';
}
function openDrawer(key,keepScroll){const r=S.res&&S.res.rows[key];if(!r)return;S.open=key;
  const c=CAT[r.cat],p=r.p,b=r.b,t=isFlag(r)?trk(r):null;
  const d=(k,v)=>'<dt>'+k+'</dt><dd>'+(v===''||v==null?'<span class="blank">not in file</span>':esc(v))+'</dd>';
  $('#dwT').innerHTML='<span class="pill p-'+c.sev+'"><span class="dot d-'+c.sev+'"></span>'+esc(c.l)+'</span>';
  const body=$('#dwBody'),st=keepScroll?body.scrollTop:0;
  body.innerHTML='<div class="dwrisk"><span class="sm">'+(isHigh(r)?'Money at risk':'Amount')+'</span><b class="'+(isHigh(r)?'':'z')+'">'+esc(inr(isHigh(r)?r.risk:(p?p.amount:b?b.dr:0)))+'</b></div>'
    +'<div class="mean">'+esc(c.why)+'</div>'
    +'<div class="why">'+esc(r.why)+(r.cat==='ok'?'':'<b>Next: '+esc(c.act)+'</b>')+'</div>'
    +(t?'<div><h4>Follow-up</h4><div class="seg" role="group" aria-label="Follow-up status">'+STS.map(x=>'<button class="s-'+x.split(' ')[0]+'" data-dst="'+x+'" aria-pressed="'+(t.st===x)+'">'+x+'</button>').join('')+'</div></div>'
      +'<div class="fuf"><label>Owner<input class="fui" data-key="'+r.key+'" data-f="owner" maxlength="60" placeholder="Who is fixing this?" value="'+esc(t.owner)+'"></label><label>Note<textarea class="fui" data-key="'+r.key+'" data-f="note" maxlength="500" placeholder="What was done, or what is pending">'+esc(t.note)+'</textarea></label></div>':'')
    +'<div class="cmp"><section><h4>Payout file</h4>'+(p?'<dl>'+d('Payout ID',p.id)+d('Name',p.name)+d('Account',p.acct)+d('Amount',inr(p.amount))+d('Date',fmtD(p.date))+d('Status',p.raw||'blank')+d('UTR',p.utrRaw)+(p.batch?d('Batch',p.batch):'')+d('File',p.src)+'</dl>':'<p class="sm">No payout record for this debit.</p>')+'</section>'
    +'<section><h4>Bank statement</h4>'+(b?'<dl>'+d('Date',fmtD(b.date))+d('Narration',b.narr)+d('Reference',b.ref)+d('Debit',inr(b.dr))+d('Matched by',r.how||'Not matched')+(r.bulk?d('Bulk',r.bulk.n+' payouts, '+inr(r.bulk.tot)):'')+(r.rev?d('Returned',fmtD(r.rev.date)+', '+inr(r.rev.cr)):'')+d('File',b.src)+'</dl>':'<p class="sm">No bank debit found for this payout.</p>')+'</section></div>'
    +(S.res.ledger&&p?'<div><h4>Ledger</h4>'+(r.led?'<div class="cmp" style="grid-template-columns:1fr"><section><dl>'+d('Date',fmtD(r.led.date))+d('Amount',inr(r.led.amt))+d('Reference',r.led.ref)+d('Text',r.led.narr)+'</dl></section></div>':'<p class="sm">No ledger entry found for this payout.</p>')+'</div>':'')
    +(matchControls(r)?'<div><h4>Matching</h4>'+matchControls(r)+'</div>':'')
    +'<p class="sm">Ref '+esc(r.ref)+'</p>';
  body.scrollTop=st;
  $('#drawer').hidden=false;$('#scrim').hidden=false;
  const i=VIS.findIndex(x=>x.key===key);$('#dwPos').textContent=i>=0?(S.page*PG+i+1)+' of '+filtered().length:'';
  $('#dwPrev').disabled=i<=0;$('#dwNext').disabled=i<0||i>=VIS.length-1;
  document.querySelectorAll('#tb tr.cur').forEach(e=>e.classList.remove('cur'));
  const tr=document.querySelector('#tb tr[data-key="'+key+'"]');if(tr){tr.classList.add('cur');if(!keepScroll)tr.scrollIntoView({block:'nearest'});}
}
function openGloss(){S.open=null;document.querySelectorAll('#tb tr.cur').forEach(e=>e.classList.remove('cur'));
  $('#dwT').textContent='What the categories mean';
  $('#dwBody').innerHTML='<div class="gl"><dl>'+ORDER.map(k=>'<div><dt><span class="dot d-'+CAT[k].sev+'"></span>'+esc(CAT[k].l)+'</dt><dd>'+esc(CAT[k].why)+(CAT[k].sev==='high'?' Counted as money at risk.':'')+'</dd></div>').join('')+'</dl></div>';
  $('#dwPos').textContent='';$('#dwPrev').disabled=true;$('#dwNext').disabled=true;$('#drawer').hidden=false;$('#scrim').hidden=false;}
function closeDrawer(){$('#drawer').hidden=true;$('#scrim').hidden=true;S.open=null;document.querySelectorAll('#tb tr.cur').forEach(e=>e.classList.remove('cur'));}
function moveCur(step){if(!VIS.length)return;let i=VIS.findIndex(x=>x.key===S.open);i=i<0?0:Math.max(0,Math.min(VIS.length-1,i+step));
  const key=VIS[i].key;if($('#drawer').hidden){S.open=key;document.querySelectorAll('#tb tr.cur').forEach(e=>e.classList.remove('cur'));const tr=document.querySelector('#tb tr[data-key="'+key+'"]');if(tr){tr.classList.add('cur');tr.scrollIntoView({block:'nearest'});}}else openDrawer(key);}
function clearResults(){S.res=null;$('#fixBar').hidden=true;$('#trend').hidden=true;['#kRisk','#kAct','#kFlag','#kRes','#kMatch','#kWatch','#kPeriod'].forEach(k=>$(k).textContent='–');$('#kMatchS').innerHTML='&nbsp;';
  $('#rail').innerHTML='';$('#fCat').innerHTML='';closeDrawer();
  $('#tb').innerHTML='<tr><td colspan="12"><div class="empty"><b>No results yet</b>Add bank statements and payout files, or try the sample data.<div><button class="pri" data-goto="files">Add files</button><button data-sample="1">Try sample data</button></div></div></td></tr>';
  $('#pgInfo').textContent='';$('#bulk').hidden=true;steps();}
