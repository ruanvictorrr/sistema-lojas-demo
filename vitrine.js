let sacola = [], escolha = {}, aberta = false, busca = '';
let passo = 'sacola', pedido = null;
const ck = { nome: '', fone: '', modo: 'retirar', endereco: '', pag: null, parcelas: 1, res: null };
const soltar = () => { if (ck.res) liberar(ck.res); ck.res = null; };
const MEIOS = { pix: 'Pix', cartao: 'Cartão', loja: 'Pagar na loja' };
const meios = () => { const m = Object.keys(MEIOS).filter(k => loja().aceita[k]); return m.length ? m : ['loja']; };
const nomeMeio = m => m === 'loja' && ck.modo === 'entregar' ? 'Pagar na entrega' : MEIOS[m];
const frete = () => loja().entrega && ck.modo === 'entregar' ? loja().taxa : 0;
const totalFinal = c => c.total + frete();
// Segura as peças desta sacola durante o pagamento.
function segurar() {
  ck.res ||= novoId();
  const f = semEstoque(sacola, ck.res);
  if (f) { soltar(); passo = 'sacola'; avisar(`Acabou: ${acharProd(f.pid).nome} ${f.cor} ${f.tam}. Ajuste a sacola.`); return false; }
  reservar(ck.res, sacola, MIN_PAGAMENTO);
  return true;
}

function qr(texto) {
  if (typeof qrcode !== 'function') return '<p class="vazio">Sem internet para desenhar o QR Code. Use o copia e cola.</p>';
  const q = qrcode(0, 'M'); q.addData(texto); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 8, scalable: true });
}
function textoPedido(p) {
  const pagamento = p.pago ? `Pago pelo site com ${p.forma} (simulação)` : p.forma;
  return `Olá! Sou ${p.cliente} e fiz o pedido ${p.numero} na ${loja().nome}:\n\n${p.itens.map(x => `• ${x.qtd}x ${x.nome}, ${x.cor} ${x.tam} (${reais(x.unit)})`).join('\n')}\n\n${p.frete ? `Entrega: ${reais(p.frete)}\n` : ''}Total: ${reais(p.total)}${p.atacado ? ' (atacado)' : ''}\nPagamento: ${pagamento}\n${p.endereco ? `Entregar em: ${p.endereco}` : 'Vou retirar na loja'}`;
}
// Pago: vira venda na hora. Pagar na loja: segue reservado até o lojista confirmar.
function fazerPedido(pago, atrasado) {
  const c = precificar(sacola), id = ck.res || novoId(), forma = nomeMeio(ck.pag);
  const p = { id, numero: id.slice(-5).toUpperCase(), em: new Date().toISOString(), cliente: ck.nome.trim(), fone: formatarFone(ck.fone), endereco: ck.modo === 'entregar' ? ck.endereco.trim() : '', frete: frete(), forma, pago, ...c, total: totalFinal(c) };
  if (!pago || !atrasado) {
    const f = semEstoque(p.itens, id);
    if (f) { soltar(); passo = 'sacola'; avisar(`Acabou: ${acharProd(f.pid).nome} ${f.cor} ${f.tam}. Ajuste a sacola.`); return; }
  }
  if (pago) p.problema = !!vender(p.itens, forma, 'vitrine', p, id);
  else reservar(id, p.itens, loja().horasReserva * 60);
  loja().pedidos.push(p); salvar();
  pedido = p; sacola = []; ck.res = null; passo = 'pronto';
}

const GAVETA = {
  sacola: c => !c.qtd ? ['Sua sacola', '<p class="dica">Ainda não tem peça aqui. Escolha uma na vitrine e ela aparece nesta lista.</p><button class="bt cheio" data-a="fechar">Ver as peças</button>'] : [`Sua sacola`, `<div class="meta"><span>${c.atacado ? `Preço de atacado aplicado. Você economiza <strong>${reais(c.itens.reduce((a, i) => a + (acharProd(i.pid).varejo - i.unit) * i.qtd, 0))}</strong>.` : `${loja().minAtacado - c.qtd === 1 ? 'Falta' : 'Faltam'} ${pecas(loja().minAtacado - c.qtd)} para o preço de atacado.`}</span><div><i style="transform:scaleX(${Math.min(1, c.qtd / loja().minAtacado)})"></i></div></div>
    <ul class="linhas">${c.itens.map((i, n) => `<li><span class="mini">${desenho(acharProd(i.pid).tipo, i.cor)}</span><div><strong>${esc(i.nome)}</strong><span>${esc(i.cor)}, ${esc(i.tam)} · ${reais(i.unit)}</span></div><div class="qtd"><button data-a="menos" data-i="${n}" aria-label="Tirar uma">−</button><b>${i.qtd}</b><button data-a="mais" data-i="${n}" aria-label="Pôr mais uma">+</button></div></li>`).join('')}</ul>
    <div class="total"><span>Total</span><strong>${reais(c.total)}</strong></div><button class="bt cheio" data-a="ir" data-v="entrega" ${c.qtd ? '' : 'disabled'}>Continuar</button>`],
  entrega: c => [`Como você recebe`, `<div class="opcoes" role="group" aria-label="Recebimento"><button data-a="modo" data-v="retirar" aria-pressed="${ck.modo === 'retirar'}"><strong>Retirar na loja</strong><span>${esc(loja().local)}</span></button>${loja().entrega ? `<button data-a="modo" data-v="entregar" aria-pressed="${ck.modo === 'entregar'}"><strong>Receber em casa</strong><span>Entrega por ${reais(loja().taxa)}</span></button>` : ''}</div>
    <label class="campo">Seu nome<input data-ck="nome" value="${esc(ck.nome)}" autocomplete="name"></label><label class="campo">Seu WhatsApp<input data-ck="fone" data-fone placeholder="(81) 90000-0000" value="${esc(formatarFone(ck.fone))}" inputmode="tel" autocomplete="tel"></label>
    ${ck.modo === 'entregar' ? `<label class="campo">Endereço de entrega<textarea data-ck="endereco" rows="2" autocomplete="street-address">${esc(ck.endereco)}</textarea></label>` : ''}
    <div class="total"><span>Total</span><strong>${reais(totalFinal(c))}</strong></div><div class="dois"><button class="bt leve" data-a="ir" data-v="sacola">Voltar</button><button class="bt" data-a="pagar">Ir para o pagamento</button></div>`],
  pagar: c => { const m = meios(), t = totalFinal(c); if (!m.includes(ck.pag)) ck.pag = m[0]; const res = reservaDe(ck.res);
    const cod = ck.pag === 'pix' && pixCopiaECola(t, ck.res || novoId());
    if (!res) return ['Pagamento', `<p>O tempo acabou e as peças voltaram para a vitrine.</p><button class="bt cheio" data-a="renovar">Tentar de novo</button>${ck.pag === 'pix' ? '<p class="simula">Protótipo: teste o que acontece quando o cliente paga um Pix depois do prazo.</p><button class="bt leve cheio" data-a="atrasado">Simular Pix pago atrasado</button>' : ''}<button class="bt leve cheio" data-a="ir" data-v="entrega">Voltar</button>`];
    return [`Pagamento`, `<div class="total"><span>Total${frete() ? ' com entrega' : ''}</span><strong>${reais(t)}</strong></div><p class="dica">Peças reservadas para você por <strong data-tempo="${ck.res}">${faltaTempo(res)}</strong>.</p>
    <div class="formas" role="group" aria-label="Forma de pagamento">${m.map(k => `<button data-a="meio" data-v="${k}" aria-pressed="${k === ck.pag}">${nomeMeio(k)}</button>`).join('')}</div>
    ${ck.pag === 'pix' ? `<div class="pix">${qr(cod)}<p>Abra o app do banco e aponte a câmera, ou copie o código.</p><label class="campo">Pix copia e cola<textarea id="cod" rows="3" readonly>${esc(cod)}</textarea></label><button class="bt leve cheio" data-a="copiar">Copiar código</button></div><p class="simula">Protótipo: este Pix não cobra ninguém.</p><button class="bt cheio" data-a="aprovar">Simular Pix pago</button>` : ''}
    ${ck.pag === 'cartao' ? `<div class="cartao"><label class="campo largo">Número do cartão<input readonly value="0000 0000 0000 0000"></label><label class="campo">Validade<input readonly value="12/99"></label><label class="campo">CVV<input readonly value="000"></label><label class="campo largo">Parcelas<select data-ck="parcelas">${[1, 2, 3].map(n => `<option value="${n}" ${n == ck.parcelas ? 'selected' : ''}>${n}x de ${reais(Math.ceil(t / n))}</option>`).join('')}</select></label></div><p class="simula">Protótipo: campos travados, nenhum cartão é lido. No sistema real, esta parte fica com a empresa de pagamento.</p><button class="bt cheio" data-a="aprovar">Simular cartão aprovado</button>` : ''}
    ${ck.pag === 'loja' ? `<p class="dica">Você paga ${ck.modo === 'entregar' ? 'quando receber' : 'ao retirar'}. As peças ficam reservadas por ${loja().horasReserva} horas.</p><button class="bt cheio" data-a="semPagar">Fazer pedido</button>` : ''}
    <button class="bt leve cheio" data-a="ir" data-v="entrega">Voltar</button><button class="bt leve cheio" data-a="vencer">Simular: passaram ${MIN_PAGAMENTO} min</button>`]; },
  pronto: () => [pedido.problema ? 'Pagamento recebido com atraso' : pedido.pago ? 'Pagamento aprovado' : 'Pedido feito', `<p>Pedido <strong>${pedido.numero}</strong>, ${reais(pedido.total)}. ${pedido.problema ? 'O pagamento chegou depois do prazo e uma das peças acabou. A loja vai devolver o valor ou oferecer outra peça.' : pedido.pago ? 'As peças já são suas.' : `Peças reservadas por ${loja().horasReserva} horas.`}</p><p class="dica">Agora mande o pedido para a loja. A mensagem já está pronta.</p>
    <pre class="previa">${esc(textoPedido(pedido))}</pre><a class="bt cheio zap" target="_blank" rel="noopener" href="${esc(linkWhats(loja().whatsapp, textoPedido(pedido)))}">Enviar pedido no WhatsApp</a>`],
};
const ver = pid => { const p = acharProd(pid); return escolha[pid] ||= { cor: corLivre(p, ck.res), qtds: {} }; };

let secao = '', tipo = '', vendo = null, antes = null, primeira = true;

function cartao(p, n, lista) {
  const e = ver(p.id), tem = totalDisponivel(p, ck.res);
  return `<button class="peca ${n === 0 && lista.length % 2 ? 'abre' : ''}" data-a="ver" data-p="${p.id}"><span class="foto">${desenho(p.tipo, e.cor)}${tem ? tem <= 5 ? '<em>Últimas peças</em>' : '' : '<em>Esgotado</em>'}</span>
    <span><span class="peca-nome">${esc(p.nome)}<b>${reais(p.varejo)}</b></span><span class="peca-sub"><span>${reais(p.atacado)} no atacado</span><span class="pontos">${p.cores.map(c => `<i style="background:${corHex(c)}" title="${esc(c)}"></i>`).join('')}</span></span></span></button>`;
}
// Quantidades escolhidas na ficha, por cor|tamanho, antes de ir para a sacola.
const naSacola = (pid, cor, tam) => sacola.filter(i => i.pid === pid && i.cor === cor && i.tam === tam).reduce((a, i) => a + i.qtd, 0);
const cabe = (pid, cor, tam) => Math.max(0, disponivel(pid, cor, tam, ck.res) - naSacola(pid, cor, tam));
const querer = pid => { const p = acharProd(pid), q = ver(pid).qtds ||= {}; return Object.entries(q).map(([k, n]) => { const [cor, tam] = k.split('|'); return { pid, cor, tam, qtd: Math.min(n, cabe(pid, cor, tam)) }; }).filter(i => i.qtd > 0 && p.cores.includes(i.cor) && p.tams.includes(i.tam)); };
function fichaPeca(p) {
  const e = ver(p.id), tem = totalDisponivel(p, ck.res), itens = querer(p.id), n = itens.reduce((a, i) => a + i.qtd, 0);
  const junto = precificar([...sacola, ...itens]), unit = junto.atacado ? p.atacado : p.varejo, falta = loja().minAtacado - junto.qtd;
  return `<div class="lado"><div class="foto">${desenho(p.tipo, e.cor)}</div><div class="info"><h2>${esc(p.nome)}</h2>
    <div class="dupla"><div><span>Varejo</span><strong>${reais(p.varejo)}</strong></div><div><span>Atacado, ${loja().minAtacado} peças ou mais</span><strong>${reais(p.atacado)}</strong></div></div>
    <div class="cores" role="group" aria-label="Cor">${p.cores.map((c, i) => `<button class="cor" data-a="cor" data-p="${p.id}" data-i="${i}" aria-pressed="${c === e.cor}" aria-label="${esc(c)}"><i style="background:${corHex(c)}"></i></button>`).join('')}<span class="cor-nome">${esc(e.cor)}</span></div>
    <ul class="tamanhos" aria-label="Quantidade por tamanho">${p.tams.map((t, i) => { const max = cabe(p.id, e.cor, t), q = Math.min(e.qtds[e.cor + '|' + t] || 0, max), s = naSacola(p.id, e.cor, t), nome = esc(`${e.cor} ${t}`);
      const nota = s ? `${s} na sacola` : !max ? 'Esgotado' : max <= 2 ? `Só ${max}` : '';
      return `<li class="${max || s ? '' : 'fim'}"><span><strong>${esc(t)}</strong>${nota ? `<small class="${!s && max && max <= 2 ? 'pouco' : ''}">${nota}</small>` : ''}</span>${max ? `<div class="qtd"><button data-a="q" data-p="${p.id}" data-i="${i}" data-v="-1" ${q ? '' : 'disabled'} aria-label="Tirar uma ${nome}">−</button><input type="number" min="0" max="${max}" inputmode="numeric" data-q="${i}" data-p="${p.id}" value="${q}" aria-label="Quantidade ${nome}"><button data-a="q" data-p="${p.id}" data-i="${i}" data-v="1" ${q < max ? '' : 'disabled'} aria-label="Pôr mais uma ${nome}">+</button></div>` : ''}</li>`; }).join('')}</ul>
    <div class="conta">${n ? `<div class="total"><span>${pecas(n)} a ${reais(unit)}</span><strong>${reais(unit * n)}</strong></div>` : ''}<p class="dica">${junto.atacado ? 'Preço de atacado aplicado.' : `${falta === 1 ? 'Falta' : 'Faltam'} ${pecas(falta)} para o atacado${sacola.length ? ', contando a sacola' : ''}.`}</p>
    <button class="bt cheio" data-a="por" data-p="${p.id}" ${n ? '' : 'disabled'}>${!tem ? 'Esgotado' : n ? `Pôr ${pecas(n)} na sacola` : 'Escolha a quantidade'}</button></div></div></div>`;
}

function desenhar() {
  aplicarTema();
  const l = loja();
  document.title = l.nome;
  sacola = sacola.filter(i => acharProd(i.pid));
  const c = precificar(sacola);
  if (!l.entrega) ck.modo = 'retirar';
  if (passo !== 'pronto' && !c.qtd) passo = 'sacola';
  const destaque = destaqueDaLoja(ck.res)?.p, capa = destaque?.id, visiveis = l.produtos.filter(p => p.visivel), secoes = secoesDe(visiveis);
  if (secoes.length < 2 || !secoes.includes(secao)) secao = '';
  const daSecao = visiveis.filter(p => !secao || secaoDaPeca(p) === secao), tipos = secoes.length > 1 && !secao ? [] : [...new Set(daSecao.map(p => p.tipo))];
  if (!tipos.includes(tipo)) tipo = '';
  // Na grade: peças com estoque, depois a da capa, e as esgotadas por último.
  const lugar = p => !totalDisponivel(p, ck.res) ? 2 : p.id === capa ? 1 : 0;
  const lista = daSecao.filter(p => (!tipo || p.tipo === tipo) && p.nome.toLowerCase().includes(busca.toLowerCase())).sort((a, b) => lugar(a) - lugar(b));
  // Em Tudo, sem filtro, cada seção vira um bloco com título.
  const blocos = secoes.length > 1 && !secao && !tipo && !busca ? secoes.map(s => [SECOES_LOJA[s][0], lista.filter(p => secaoDaPeca(p) === s)]) : [['', lista]];
  const peca = vendo && visiveis.find(p => p.id === vendo);
  const ORDEM = ['sacola', 'entrega', 'pagar', 'pronto'], painelAberto = peca ? 'peca' + vendo : aberta ? 'sacola' : null;
  const [tit, corpo] = peca ? [peca.nome, fichaPeca(peca)] : aberta ? GAVETA[passo](c) : [];
  const entrou = painelAberto && painelAberto !== antes;
  document.body.className = (painelAberto ? 'preso' : '');
  pintar(`<div class="${entrou ? 'entra' : ''} ${primeira ? 'abriu' : ''}">${faixa('<a href="painel.html">Ver painel do lojista</a>')}
  <header class="cabeca"><span class="marca">${esc(l.nome)}</span><button class="marca-bt" data-a="abrir">Sacola <b>${c.qtd}</b></button></header>
  <section class="capa"><div class="capa-texto"><h1>${esc(l.slogan || l.nome)}</h1><p>A partir de ${l.minAtacado} peças, o preço vira atacado. Pode misturar ${secoes.length > 1 ? secoes.map(s => SECOES_LOJA[s][0].toLowerCase()).join(', ').replace(/, ([^,]*)$/, ' e $1') : 'modelos, cores e tamanhos'}.</p><button class="bt" data-a="descer">Ver as peças</button></div>
  ${destaque ? `<button class="capa-foto" data-a="ver" data-p="${destaque.id}" aria-label="Ver ${esc(destaque.nome)}">${desenho(destaque.tipo, corLivre(destaque, ck.res))}<span>${esc(destaque.nome)}, ${reais(destaque.varejo)}</span></button>` : ''}</section>
  <main class="vitrine" id="pecas">${botoesSecao(visiveis, secao)}<div class="filtros">${tipos.length ? `<div class="tipos" role="group" aria-label="Tipo de peça"><button data-a="tipo" data-v="" aria-pressed="${!tipo}">Tudo</button>${tipos.map(t => `<button data-a="tipo" data-v="${t}" aria-pressed="${t === tipo}">${esc(TIPOS[t]?.[0] || t)}</button>`).join('')}</div>` : ''}<label class="busca"><span class="so-leitor">Buscar peça</span><input id="busca" placeholder="Buscar peça" value="${esc(busca)}"></label></div>
  ${blocos.map(([t, ps]) => `${t ? `<h2 class="nome-secao">${t}</h2>` : ''}<div class="grade ${ps.length === 3 ? 'tres' : ''}">${ps.map(cartao).join('') || `<p class="vazio largo">Nenhuma peça com esse nome${secao ? ` em ${SECOES_LOJA[secao][0]}` : ''}. Tente outra palavra.</p>`}</div>`).join('')}</main>
  <footer class="rodape"><div><span class="marca">${esc(l.nome)}</span><p>${esc(l.local)}</p></div><p>Pague com ${meios().map(m => m === 'loja' ? 'dinheiro na loja' : MEIOS[m]).join(', ')}. ${l.entrega ? `Entrega por ${reais(l.taxa)} ou retirada na loja.` : 'Retirada na loja.'}</p></footer>
  ${c.qtd && !painelAberto ? `<button class="sacola-bt" data-a="abrir"><span>${pecas(c.qtd)}</span><span>Ver sacola</span><strong>${reais(c.total)}</strong></button>` : ''}
  ${painelAberto ? `<div class="fundo" data-a="fechar"></div><aside class="gaveta ${peca ? 'larga' : ''}" role="dialog" aria-modal="true" aria-label="${esc(tit)}"><div class="gaveta-topo">${peca ? `<span class="dica">${TIPOS[peca.tipo]?.[0] || ''}</span>` : `<h2>${tit}</h2>`}<button class="fechar" data-a="fechar" data-x="1">Fechar</button></div>${peca || !c.qtd && passo !== 'pronto' ? '' : `<div class="passos" aria-hidden="true">${ORDEM.map((o, i) => `<i class="${i <= ORDEM.indexOf(passo) ? 'foi' : ''}"></i>`).join('')}</div>`}${corpo}</aside>` : ''}</div>`);
  if (entrou) document.querySelector('[data-x]').focus({ preventScroll: true });
  if (antes && !painelAberto && antes.startsWith('peca')) document.querySelector(`.peca[data-p="${antes.slice(4)}"]`)?.focus({ preventScroll: true });
  if (passo !== ultimoPasso) { ultimoPasso = passo; const g = document.querySelector('.gaveta'); if (g) g.scrollTop = 0; }
  antes = painelAberto; primeira = false;
}
let ultimoPasso = passo;

document.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const { a, p: pid, i } = b.dataset, p = pid && acharProd(pid);
  if (a === 'cor') ver(pid).cor = p.cores[i];
  if (['por', 'mais', 'menos', 'ir'].includes(a)) soltar();
  if (a === 'q') { const e = ver(pid), k = e.cor + '|' + p.tams[i]; e.qtds[k] = Math.max(0, Math.min(cabe(pid, e.cor, p.tams[i]), (e.qtds[k] || 0) + Number(b.dataset.v))); }
  if (a === 'por') {
    const itens = querer(pid); if (!itens.length) return avisar('Escolha a quantidade');
    itens.forEach(x => { for (let k = 0; k < x.qtd; k++) adicionar(sacola, pid, x.cor, x.tam); });
    ver(pid).qtds = {}; vendo = null; if (passo === 'pronto') passo = 'sacola';
    avisar(`${pecas(itens.reduce((t, x) => t + x.qtd, 0))} na sacola`);
  }
  if (a === 'ver') { vendo = pid; aberta = false; }
  if (a === 'secao') { secao = b.dataset.v; tipo = ''; }
  if (a === 'tipo') tipo = b.dataset.v;
  if (a === 'descer') { document.getElementById('pecas').scrollIntoView(); return; }
  if (a === 'abrir') { aberta = true; vendo = null; passo = reservaDe(ck.res) ? 'pagar' : 'sacola'; if (passo === 'sacola') soltar(); }
  if (a === 'fechar') { aberta = false; vendo = null; }
  if (a === 'mais') { const s = sacola[i]; if (!adicionar(sacola, s.pid, s.cor, s.tam)) avisar('Não tem mais dessa peça'); }
  if (a === 'menos' && --sacola[i].qtd < 1) sacola.splice(i, 1);
  const v = b.dataset.v;
  if (a === 'ir') passo = v;
  if (a === 'modo') ck.modo = v;
  if (a === 'meio') ck.pag = v;
  if (a === 'pagar') {
    if (!ck.nome.trim()) return avisar('Escreva seu nome');
    if (formatarFone(ck.fone).length < 14) return avisar('Escreva seu WhatsApp com DDD');
    if (ck.modo === 'entregar' && !ck.endereco.trim()) return avisar('Escreva o endereço de entrega');
    if (segurar()) passo = 'pagar';
  }
  if (a === 'copiar') { const t = document.getElementById('cod'); t.select(); const ok = () => avisar('Código copiado'); navigator.clipboard ? navigator.clipboard.writeText(t.value).then(ok, () => avisar('Copie o texto selecionado')) : avisar('Copie o texto selecionado'); return; }
  if (a === 'aprovar') fazerPedido(true);
  if (a === 'semPagar') fazerPedido(false);
  if (a === 'atrasado') fazerPedido(true, true);
  if (a === 'renovar') segurar();
  if (a === 'vencer') liberar(ck.res);
  desenhar();
});
document.addEventListener('change', e => {
  const { q, p: pid } = e.target.dataset; if (q === undefined) return;
  const x = ver(pid), t = acharProd(pid).tams[q], n = inteiro(e.target.value), max = cabe(pid, x.cor, t);
  if (n > max) avisar(`Só tem ${max} de ${x.cor} ${t}`);
  x.qtds[x.cor + '|' + t] = Math.min(n, max); setTimeout(desenhar, 160); // espera o toque que tirou o foco terminar
});
document.addEventListener('input', e => {
  if (e.target.dataset.ck) ck[e.target.dataset.ck] = e.target.value;
  if (e.target.id === 'busca') { busca = e.target.value; desenhar(); const x = document.getElementById('busca'); x.focus(); x.setSelectionRange(busca.length, busca.length); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && (aberta || vendo)) { aberta = false; vendo = null; desenhar(); } });
desenhar();
