// Modos de estudo para o material da professora. Sem IA: usa só frases do próprio material.
(()=>{
const original=renderStudy;
let modo='resumo',atual=null;
const STOP=new Set('sobre entre quando porque também podem pode sendo muito mais como esta este essa esse estes essas pelos pelas outros outras outro outra assim ainda cada onde qual quais seus suas deste desta desse dessa através apenas mesmo mesma forma sempre então todos todas página slide'.split(' '));
const palavras=t=>(t.toLowerCase().match(/[a-zà-ÿ]{5,}/g)||[]).filter(w=>!STOP.has(w));
const mistura=a=>a.map(x=>[Math.random(),x]).sort((a,b)=>a[0]-b[0]).map(x=>x[1]);

function analisar(texto,fora){
  const limpo=texto.replace(/=====.*?=====|\[(Página|Slide) \d+\]/g,'\n\n');
  const frases=[...new Set(limpo.split(/(?<=[.!?])\s+|\n+|\s*[•▪●➢]\s*/).map(f=>f.replace(/\s+/g,' ').trim()).filter(f=>f.length>=40&&f.length<=320))];
  const freq={};palavras(limpo).forEach(w=>freq[w]=(freq[w]||0)+1);
  const nota=f=>{const p=palavras(f);return p.reduce((s,w)=>s+freq[w],0)/Math.sqrt(p.length||1)};
  const melhores=[...frases].sort((a,b)=>nota(b)-nota(a));
  const termos=Object.keys(freq).sort((a,b)=>freq[b]-freq[a]).slice(0,40);
  const resumo=melhores.slice(0,10).sort((a,b)=>frases.indexOf(a)-frases.indexOf(b));
  const cards=[];
  frases.forEach(f=>{
    const m=f.match(/^(.{3,60}?)(?:\s+(é|são|consiste em|refere-se a|corresponde a)\s+|\s*:\s+)(.{20,})$/i);
    if(m&&m[1].split(' ').length<=6)cards.push({q:m[2]?`Complete a definição: ${m[1]} ${m[2]}...`:`Explique: ${m[1]}`,a:f});
  });
  const questoes=[];
  for(const f of melhores){
    const certa=termos.find(t=>new RegExp('(^|[^a-zà-ÿ])'+t+'($|[^a-zà-ÿ])','i').test(f));
    if(!certa||fora.has(f))continue;
    const erradas=mistura(termos.filter(t=>t!==certa&&!f.toLowerCase().includes(t))).slice(0,3);
    if(erradas.length<3)continue;
    questoes.push({frase:f,lacuna:f.replace(new RegExp(certa,'i'),'_____'),certa,opcoes:mistura([certa,...erradas])});
    if(questoes.length===10)break;
  }
  if(!cards.length)questoes.slice(0,8).forEach(q=>cards.push({q:q.lacuna,a:q.certa}));
  return{resumo,cards:cards.slice(0,20),questoes,termos:termos.slice(0,12)};
}

renderStudy=m=>{
  if(document.body.classList.contains('orientadora')){
    document.getElementById('studyCard').innerHTML=`<h3>${esc(m.topic)}</h3><p class="small muted">${esc(m.subject||'Sem matéria')} · ${esc(m.kind||'')}</p><div class="studybox">${esc(m.content)}</div><h3>Flashcards criados</h3>${(m.cards||[]).map(c=>`<div class="q"><b>${esc(c.q)}</b><p>${esc(c.a)}</p></div>`).join('')||'<div class="empty">Nenhum flashcard criado.</div>'}`;
    return;
  }
  if(atual!==m.id){atual=m.id;modo='resumo'}
  const el=document.getElementById('studyCard'),fora=new Set(m.ocultas||[]),d=analisar(m.content,fora);
  const apagar=async k=>{m.ocultas=[...fora.add(k)];await putMaterial(m)};
  const nav=[['resumo','🧠 Resumo'],['cards','🃏 Flashcards'],['quiz','📝 Testar'],['ler','📄 Ler e criar cards']]
    .map(([k,n])=>`<button class="btn ${k===modo?'':'ghost'}" data-m="${k}">${n}</button>`).join('');
  const barra=`<div class="actions" id="modos" style="margin-bottom:12px">${nav}</div>`;
  if(modo==='ler'){original(m);el.insertAdjacentHTML('afterbegin',barra)}
  else el.innerHTML=barra+`<h3>${esc(m.topic)}</h3><div id="area"></div>`;
  el.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{modo=b.dataset.m;renderStudy(m)});
  const area=el.querySelector('#area'),vazio='<div class="empty">Não há texto suficiente neste material. Use "Ler e criar cards".</div>';
  if(modo==='resumo')area.innerHTML=d.resumo.length?`<p class="small muted">Palavras que mais aparecem:</p><p>${d.termos.map(t=>`<span class="pill">${esc(t)}</span>`).join(' ')}</p><p class="small muted">Frases principais do material:</p><ul>${d.resumo.map(f=>`<li>${esc(f)}</li>`).join('')}</ul>`:vazio;
  if(modo==='cards'){
    let fila=mistura([...(m.cards||[]),...d.cards].filter(c=>!fora.has(c.q+c.a))),certas=0,total=fila.length;
    const mostrar=()=>{
      if(!fila.length){area.innerHTML=total?`<div class="empty">Você revisou todos os ${total} cards. 🎉</div>`:vazio;return}
      const c=fila[0];
      area.innerHTML=`<p class="small muted">Dominados: ${certas} de ${total}</p><div class="q"><b>${esc(c.q)}</b><p id="resp" class="hidden">${esc(c.a)}</p></div><div class="actions"><button class="btn" id="ver">Mostrar resposta</button><button class="btn ghost hidden" id="errei">Rever depois</button><button class="btn secondary hidden" id="sei">Já sei</button><button class="btn danger" id="apagar">🗑 Apagar questão</button></div>`;
      area.querySelector('#apagar').onclick=async()=>{fila.shift();total--;await apagar(c.q+c.a);mostrar()};
      area.querySelector('#ver').onclick=e=>{e.target.classList.add('hidden');['#resp','#errei','#sei'].forEach(s=>area.querySelector(s).classList.remove('hidden'))};
      area.querySelector('#errei').onclick=()=>{fila.push(fila.shift());mostrar()};
      area.querySelector('#sei').onclick=()=>{fila.shift();certas++;mostrar()};
    };
    mostrar();
  }
  if(modo==='quiz'){
    let feitas=0,acertos=0;
    area.innerHTML=d.questoes.length?d.questoes.map((q,i)=>`<div class="q"><b>${i+1}. ${esc(q.lacuna)}</b>${q.opcoes.map(o=>`<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}<button class="btn danger small" data-x="${i}">🗑 Apagar questão</button></div>`).join('')+'<p id="placar"><b></b></p>':vazio;
    area.querySelectorAll('[data-x]').forEach(b=>b.onclick=async()=>{b.parentElement.remove();await apagar(d.questoes[b.dataset.x].frase)});
    area.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
      const q=d.questoes[b.dataset.i],box=b.parentElement;if(box.dataset.feita)return;box.dataset.feita=1;
      const ok=b.textContent===q.certa;feitas++;if(ok)acertos++;else b.classList.add('no');
      box.querySelectorAll('.opt').forEach(x=>{if(x.textContent===q.certa)x.classList.add('ok')});
      area.querySelector('#placar b').textContent=`Acertos: ${acertos} de ${feitas} respondidas`;
      window.AM?.sb?.from('attempts').insert({subject:m.subject||m.topic,correct:ok}).then(()=>{});
    });
  }
};
})();
