(()=>{const A=window.AM;if(!A||!A.sb)return;const sb=A.sb,$=s=>document.querySelector(s);
let T=null,S='',P='',cards=[],ci=0;
const msg=t=>$('#stMsg').textContent=t,norm=s=>s.trim().replace(/\s+/g,' ');
const md=t=>esc(t||'').split('\n').map(l=>l.startsWith('## ')?`<h3>${l.slice(3)}</h3>`:l.startsWith('- ')?`<p>• ${l.slice(2)}</p>`:l.trim()?`<p>${l}</p>`:'').join('');
A.addTab('estudar','📖 Estudar tema',`<div class="hero"><h2>Estudar um tema</h2><p>O site pesquisa na internet e monta o texto, os flashcards e as questões.</p></div><div class="card"><label class="field"><span>Matéria</span><input id="stM" placeholder="Ex.: Farmacologia"></label><label class="field"><span>Tema</span><input id="stT" placeholder="Ex.: Mecanismo dos AINEs"></label><button class="btn" id="stGo">Buscar na internet</button><div id="stMsg" class="small muted" style="margin-top:8px"></div></div><div id="stOut"></div><div id="admBox"></div>`,adminBox);
const WIKI=l=>`https://${l}.wikipedia.org/w/api.php?format=json&origin=*&`,SKIP=/^(refer[eê]ncias|liga[cç][õo]es externas|ver tamb[eé]m|notas|bibliografia|references|external links|see also|further reading|notes|sources)$/i;
async function wiki(l,q){try{let r=await(await fetch(WIKI(l)+'action=query&list=search&srlimit=1&srsearch='+encodeURIComponent(q))).json();const h=r.query?.search?.[0];if(!h)return null;
r=await(await fetch(WIKI(l)+'action=query&redirects=1&prop=extracts|info&inprop=url&explaintext=1&exsectionformat=wiki&titles='+encodeURIComponent(h.title))).json();const p=Object.values(r.query.pages)[0];return p.extract?{title:p.title,url:p.fullurl,text:p.extract,lang:l}:null}catch(e){return null}}
function parse(x){const p=x.split(/\n==+\s*(.*?)\s*==+\n/),s=[{h:'Visão geral',b:p[0].trim()}];for(let i=1;i<p.length;i+=2){const h=p[i].trim(),b=(p[i+1]||'').trim();if(!SKIP.test(h)&&b.length>40)s.push({h,b})}return s.filter(z=>z.b)}
const sents=x=>(x.replace(/\n+/g,' ').match(/[^.!?]+[.!?]/g)||[]).map(s=>s.trim());
const mkCards=(ti,secs)=>secs.slice(0,12).map((s,i)=>({q:i?`${ti}: o que se diz sobre "${s.h}"?`:`O que é ${ti}?`,a:sents(s.b).slice(0,2).join(' ').slice(0,350)})).filter(c=>c.a);
function mkQs(secs){const all=secs.map(s=>s.b).join(' '),R=/[A-Za-zÀ-ÿ]{7,14}/g,words=[...new Set((all.match(R)||[]).map(w=>w.toLowerCase()))],ss=sents(all).filter(s=>s.length>60&&s.length<220&&!/[\d()\[\]]/.test(s)),step=Math.max(1,Math.floor(ss.length/8)),qs=[];
for(let i=0;i<ss.length&&qs.length<8;i+=step){const s=ss[i],c=(s.match(R)||[]).sort((a,b)=>b.length-a.length)[0];if(!c)continue;const lc=c.toLowerCase(),sl=s.toLowerCase();
const d=words.filter(w=>w!==lc&&!sl.includes(w)&&Math.abs(w.length-c.length)<=3).sort(()=>Math.random()-.5).slice(0,3);if(d.length<3)continue;
const o=[lc,...d].sort(()=>Math.random()-.5);qs.push({q:'Complete a frase: '+s.replace(c,'_____'),options:o,answer:o.indexOf(lc),explanation:'Frase original: '+s})}return qs}
async function build(s,t){const a=await wiki('pt',t)||await wiki('pt',t+' '+s)||await wiki('en',t);if(!a)return null;const secs=parse(a.text).slice(0,14);let pm=[];
try{const r=await(await fetch('https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=5&resultType=lite&query='+encodeURIComponent(t))).json();pm=(r.resultList?.result||[]).map(x=>({titulo:`${x.title} (${x.journalTitle||''} ${x.pubYear||''})`,url:`https://europepmc.org/article/${x.source}/${x.id}`}))}catch(e){}
return{texto:`Artigo usado: ${a.title} (Wikipédia${a.lang==='en'?' em inglês':''}).\n`+secs.map(x=>`## ${x.h}\n${x.b.slice(0,1800)}`).join('\n'),fontes:[{titulo:a.title+' — Wikipédia',url:a.url},...pm],flashcards:mkCards(a.title,secs),questoes:mkQs(secs)}}
$('#stGo').onclick=async()=>{S=norm($('#stM').value);P=norm($('#stT').value);if(!S||!P)return msg('Preencha a matéria e o tema.');msg('Pesquisando na Wikipédia e em artigos científicos...');
T=await build(S,P);if(!T)return msg('Não encontrei esse tema. Tente o nome mais comum do assunto.');msg('');show('texto')};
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
if(f!=='adm')qs=qs.concat((T.questoes||[]).map(x=>({...x,tag:'da internet · automática'})));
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
