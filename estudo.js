(()=>{const A=window.AM;if(!A||!A.sb)return;const sb=A.sb,$=s=>document.querySelector(s);
let T=null,S='',P='',cards=[],ci=0;
const msg=t=>$('#stMsg').textContent=t,norm=s=>s.trim().replace(/\s+/g,' ');
const md=t=>esc(t||'').split('\n').map(l=>l.startsWith('## ')?`<h3>${l.slice(3)}</h3>`:l.startsWith('- ')?`<p>• ${l.slice(2)}</p>`:l.trim()?`<p>${l}</p>`:'').join('');
A.addTab('estudar','📖 Estudar tema',`<div class="hero"><h2>Estudar um tema</h2><p>O site pesquisa na internet e monta o texto, os flashcards e as questões.</p></div><div class="card"><label class="field"><span>Matéria</span><input id="stM" placeholder="Ex.: Farmacologia"></label><label class="field"><span>Tema</span><input id="stT" placeholder="Ex.: Mecanismo dos AINEs"></label><button class="btn" id="stGo">Buscar na internet</button><div id="stMsg" class="small muted" style="margin-top:8px"></div></div><div id="stOut"></div><div id="admBox"></div>`,adminBox);
$('#stGo').onclick=async()=>{S=norm($('#stM').value);P=norm($('#stT').value);if(!S||!P)return msg('Preencha a matéria e o tema.');msg('Pesquisando na internet... pode levar até 1 minuto.');
const{data,error}=await sb.functions.invoke('pesquisar-tema',{body:{subject:S,topic:P}});
if(error||data?.error){let t=data?.error;if(!t&&error?.context?.json){try{t=(await error.context.json()).error}catch(e){}}return msg(t||'Falha na pesquisa.')}msg('');T=data.content;show('texto')};
function show(v){if(!T)return;const nav=['texto','cards','sim'].map((k,i)=>`<button class="btn ${k===v?'':'ghost'}" data-v="${k}">${['📄 Texto','🃏 Flashcards','📝 Simulado'][i]}</button>`).join(' ');let b='';
if(v==='texto')b=`<div>${md(T.texto)}</div><h3>Fontes</h3>${(T.fontes||[]).filter(f=>/^https?:/.test(f.url)).map(f=>`<p><a href="${esc(f.url)}" target="_blank" rel="noopener">${esc(f.titulo)}</a></p>`).join('')}<p class="small muted">Resumo montado a partir de pesquisa na internet. Confirme com o material da professora.</p>`;
if(v==='cards'){cards=T.flashcards||[];ci=0;b='<div id="fc"></div>'}
if(v==='sim')b='<label class="field"><span>Perguntas</span><select id="src"><option value="all">Da adm + da internet</option><option value="adm">Só da adm</option><option value="net">Só da internet</option></select></label><button class="btn" id="sgo">Começar simulado</button><div id="quiz2"></div>';
$('#stOut').innerHTML=`<div class="card"><div class="actions">${nav}</div><div style="margin-top:12px">${b}</div></div>`;
document.querySelectorAll('#stOut [data-v]').forEach(x=>x.onclick=()=>show(x.dataset.v));if(v==='cards')card();if(v==='sim')$('#sgo').onclick=sim}
function card(){const c=cards[ci];if(!c)return $('#fc').innerHTML='<div class="empty">Sem flashcards.</div>';
$('#fc').innerHTML=`<div class="q"><div class="small muted">${ci+1}/${cards.length}</div><b>${esc(c.q)}</b><div id="fa" class="small" style="margin:10px 0"></div><button class="btn secondary" id="fs">Mostrar resposta</button> <button class="btn ghost" id="fn">Próximo ›</button></div>`;
$('#fs').onclick=()=>$('#fa').textContent=c.a;$('#fn').onclick=()=>{ci=(ci+1)%cards.length;card()}}
async function sim(){const f=$('#src').value;let qs=[];
if(f!=='net'){const{data}=await sb.from('admin_questions').select('q,options,answer,explanation').ilike('subject',S).ilike('topic',P);qs=(data||[]).map(x=>({...x,tag:'pergunta da adm'}))}
if(f!=='adm')qs=qs.concat((T.questoes||[]).map(x=>({...x,tag:'da internet'})));
qs.sort(()=>Math.random()-.5);if(!qs.length)return $('#quiz2').innerHTML='<div class="empty">Nenhuma pergunta ainda.</div>';
$('#quiz2').innerHTML=qs.map((q,i)=>`<div class="q"><span class="pill">${q.tag}</span> <b>${i+1}. ${esc(q.q)}</b>${q.options.map((o,j)=>`<button class="opt" data-i="${i}" data-j="${j}">${esc(o)}</button>`).join('')}<div class="small muted"></div></div>`).join('');
document.querySelectorAll('#quiz2 .opt').forEach(b=>b.onclick=()=>{const q=qs[+b.dataset.i],j=+b.dataset.j,box=b.parentElement;if(box.dataset.done)return;box.dataset.done=1;
box.querySelectorAll('.opt').forEach((x,k)=>{if(k===q.answer)x.classList.add('ok');else if(k===j)x.classList.add('no')});box.lastChild.textContent=q.explanation||'';sb.from('attempts').insert({subject:S,correct:j===q.answer}).then(()=>{})})}
function adminBox(){const b=$('#admBox');if(A.profile?.role!=='admin'){b.innerHTML='';return}
b.innerHTML=`<div class="card"><h3>Criar pergunta (admin)</h3><p class="small muted">Vale para a matéria e o tema preenchidos acima.</p><label class="field"><span>Pergunta</span><input id="aq"></label>${[0,1,2,3].map(i=>`<label class="field"><span>Alternativa ${'ABCD'[i]}</span><input class="ao"></label>`).join('')}<label class="field"><span>Correta</span><select id="ac"><option value="0">A</option><option value="1">B</option><option value="2">C</option><option value="3">D</option></select></label><label class="field"><span>Explicação (opcional)</span><input id="ae"></label><button class="btn" id="asv">Salvar pergunta</button><div id="alist" style="margin-top:10px"></div></div>`;
$('#stT').onchange=listAdm;listAdm();
$('#asv').onclick=async()=>{const q=$('#aq').value.trim(),o=[...document.querySelectorAll('.ao')].map(x=>x.value.trim()),s=norm($('#stM').value),t=norm($('#stT').value);
if(!q||o.some(x=>!x)||!s||!t)return msg('Preencha matéria, tema, pergunta e as 4 alternativas.');
const{error}=await sb.from('admin_questions').insert({subject:s,topic:t,q,options:o,answer:+$('#ac').value,explanation:$('#ae').value.trim()});
if(error)return msg('Erro ao salvar: '+error.message);msg('Pergunta salva.');$('#aq').value='';$('#ae').value='';document.querySelectorAll('.ao').forEach(x=>x.value='');listAdm()}}
async function listAdm(){const l=$('#alist'),s=norm($('#stM').value),t=norm($('#stT').value);if(!l||!s||!t)return;
const{data}=await sb.from('admin_questions').select('id,q').ilike('subject',s).ilike('topic',t);
l.innerHTML=(data||[]).map(r=>`<p class="small">${esc(r.q)} <button class="btn ghost" data-d="${r.id}">✕</button></p>`).join('');
l.querySelectorAll('[data-d]').forEach(b=>b.onclick=async()=>{await sb.from('admin_questions').delete().eq('id',b.dataset.d);listAdm()})}
})();
