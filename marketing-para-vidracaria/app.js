const $ = s => document.querySelector(s);
const termos = ['box para banheiro','espelho sob medida','fechamento de sacada','vidraçaria perto de mim','esquadria de alumínio','guarda-corpo de vidro'];
$('#faixa').textContent = (termos.join('   ✦   ') + '   ✦   ').repeat(4);
$('#categorias').innerHTML = [
  ['Vidraçaria e vidraceiro','Vidro','vidraçaria perto de mim · vidraceiro · vidro temperado'],['Box de banheiro','Box','box até o teto · troca de box · box de vidro'],
  ['Espelho sob medida','Espelho','espelho com led · espelho para sala'],['Sacada e varanda','Sacada','fechamento de sacada · cortina de vidro'],
  ['Esquadrias e portas','Janela','esquadria de alumínio · porta de correr'],['Outros serviços','Obra','guarda-corpo · cobertura · tampo de mesa']
].map(([r,t,d]) => `<article><small>${r}</small><strong>${t}</strong><hr><p>${d}</p></article>`).join('');
$('#termos').innerHTML = termos.concat('conserto de box').map(t => `<span><i class="lupa"></i>${t}</span>`).join('');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;
const digita = document.querySelectorAll('.digita');
let t = 0, c = calmo ? termos[0].length : 0;
const cenas = [['box','box'],['espelho','espelho'],['sacada','sacada'],['vidracaria','fachada'],['esquadria','esquadria'],['guarda','guarda']]
  .map(([f, d]) => `url(img/foto-${f}.jpg), url(img/cena-${d}.svg)`);
cenas.forEach(u => u.match(/img\/[^)]+/g).forEach(s => new Image().src = s));
(function escreve() {
  document.querySelectorAll('.troca').forEach(e => e.style.backgroundImage = cenas[t]);
  digita.forEach(e => e.textContent = termos[t].slice(0, c));
  $('#rotativo').textContent = termos[t];
  if (calmo) return;
  if (c++ > termos[t].length + 15) { c = 0; t = (t + 1) % termos.length; }
  setTimeout(escreve, 90);
})();
const Q = [
  {id:'servicos', p:'Quais serviços você mais quer vender?', multi:1, o:['Box','Espelhos','Sacadas','Esquadrias','Guarda-corpo','Outros']},
  {id:'origem', p:'De onde vêm seus clientes hoje?', o:['Indicação','Google','Instagram ou Facebook','Loja na rua']},
  {id:'perfil', p:'Sua vidraçaria aparece no Google?', o:['Sim, com fotos e avaliações','Tem perfil, mas parado','Não aparece','Não sei']},
  {id:'anuncio', p:'Já investiu em anúncios?', o:['Invisto hoje','Já investi e parei','Nunca']},
  {id:'atendimento', p:'Quanto tempo leva para responder um orçamento no WhatsApp?', o:['Minutos','Algumas horas','No dia seguinte ou mais']},
  {id:'verba', p:'Quanto pensa em investir em anúncios por mês?', o:['Até R$ 500','R$ 500 a R$ 1.000','R$ 1.000 a R$ 3.000','Mais de R$ 3.000','Ainda não sei']},
  {id:'contato', p:'Para onde mando o diagnóstico?', campos:[['nome','Seu nome','text'],['vidracaria','Nome da vidraçaria','text'],['cidade','Cidade e bairro','text'],['whatsapp','WhatsApp com DDD','tel']]}
];
const R = {}; let n = -1, enviando = false;
const form = $('#quiz'), area = $('#pergunta'), btn = form.querySelector('.btn'), erro = $('.erro');
// dl.* são lidos pelo GTM; o gtag direto continua alimentando o GA4 antigo do site.
const evento = e => { (window.dataLayer = window.dataLayer || []).push({event: 'dl.' + e}); window.gtag && gtag('event', e, {send_to: CONFIG.ga4}); };
function mostra() {
  const q = Q[n];
  erro.textContent = '';
  $('.voltar').hidden = n < 0;
  $('.barra i').style.width = (n + 1) / Q.length * 100 + '%';
  $('.conta').textContent = q ? `Pergunta ${n + 1} de ${Q.length}` : '7 perguntas sobre a sua vidraçaria';
  btn.textContent = !q ? 'Começar →' : n === Q.length - 1 ? 'Enviar e abrir o WhatsApp' : 'Continuar →';
  if (!q) { area.innerHTML = ''; return; }
  area.innerHTML = `<fieldset><legend>${q.p}</legend>` + (q.o
    ? q.o.map(o => `<label class="op"><input type="${q.multi ? 'checkbox' : 'radio'}" name="${q.id}" value="${o}" ${[].concat(R[q.id] || []).includes(o) ? 'checked' : ''}> ${o}</label>`).join('')
    : q.campos.map(([id, l, t]) => `<label>${l}<input type="${t}" name="${id}" maxlength="80"></label>`).join('') +
      '<label><input type="checkbox" name="aceite"> Aceito ser chamado no WhatsApp e li a <a href="privacidade.html" target="_blank" style="color:inherit">política de privacidade</a>.</label>') + '</fieldset>';
  if (q.campos) q.campos.forEach(([id]) => form.elements[id].value = R[id] || '');
}
function guarda() {
  const q = Q[n];
  if (q.o) { const v = [...area.querySelectorAll('input:checked')].map(i => i.value); R[q.id] = q.multi ? v.join(', ') : v[0] || ''; return R[q.id] ? '' : 'Escolha uma opção.'; }
  q.campos.forEach(([id]) => R[id] = form.elements[id].value.trim().slice(0, 80));
  if (q.campos.some(([id]) => !R[id])) return 'Preencha todos os campos.';
  const d = R.whatsapp.replace(/\D/g, '');
  if (d.length < 10 || d.length > 13) return 'Confira o número com DDD.';
  return form.elements.aceite.checked ? '' : 'Marque o aceite para continuar.';
}
async function salva() {
  if (!CONFIG.projeto) return console.warn('Banco não configurado: resposta não foi salva.');
  const fields = {};
  for (const [k, v] of Object.entries(R)) fields[k] = {stringValue: v};
  const u = new URLSearchParams(location.search);
  fields.origem_url = {stringValue: ['utm_source','utm_medium','utm_campaign','utm_content','gclid'].filter(k => u.get(k)).map(k => k + '=' + u.get(k)).join('&').slice(0, 300)};
  const id = crypto.randomUUID(), base = `projects/${CONFIG.projeto}/databases/(default)/documents`;
  // commit com REQUEST_TIME: a data é do servidor, não do aparelho de quem responde
  await fetch(`https://firestore.googleapis.com/v1/${base}:commit?key=${CONFIG.chave}`, {
    method: 'POST', headers: {'Content-Type': 'application/json'}, signal: AbortSignal.timeout(6000),
    body: JSON.stringify({writes: [{update: {name: `${base}/leads_vidraceiros/${id}`, fields}, currentDocument: {exists: false},
      updateTransforms: [{fieldPath: 'criado', setToServerValue: 'REQUEST_TIME'}]}]})
  }).then(r => { if (!r.ok) throw new Error(r.status); }).catch(e => console.error('Falha ao salvar', e));
}
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (enviando) return;
  if (n >= 0) { const msg = guarda(); if (msg) return erro.textContent = msg; }
  if (n < Q.length - 1) { if (n < 0) evento('quiz_inicio'); n++; return mostra(); }
  enviando = true; btn.textContent = 'Enviando…';
  await salva(); evento('quiz_completo'); evento('clique_whatsapp');
  const texto = `Oi André! Fiz o diagnóstico. Sou ${R.nome}, da ${R.vidracaria} (${R.cidade}). Quero vender mais: ${R.servicos}.`;
  // pequena espera para os eventos saírem antes de trocar de página
  setTimeout(() => { enviando = false; location.href = `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(texto)}`; }, 800);
});
$('.voltar').addEventListener('click', () => { if (Q[n].campos) guarda(); n--; mostra(); });
mostra();
if (CONFIG.ga4 && !['localhost','127.0.0.1'].includes(location.hostname)) {
  const s = document.createElement('script'); s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CONFIG.ga4; document.head.append(s);
  window.dataLayer = window.dataLayer || []; window.gtag = function () { dataLayer.push(arguments); };
  gtag('js', new Date()); gtag('config', CONFIG.ga4);
}
