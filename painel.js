// Cinco seções no menu. No celular as telas viram abas no topo; no computador, itens abertos no menu lateral.
const SECOES = {
  hoje: ['Hoje', { resumo: 'Resumo', pedidos: 'Pedidos', devolucoes: 'Devoluções' }],
  estoque: ['Estoque', { pecas: 'Peças', repor: 'Repor', fornecedores: 'Fornecedores' }],
  vender: ['Vender', { vender: 'Vender' }],
  caixa: ['Caixa', { movimento: 'Resumo', entradas: 'Entradas', saidas: 'Saídas' }],
  loja: ['Loja', { dados: 'Dados', aparencia: 'Aparência', entrega: 'Entrega e pagamento', mensagens: 'Mensagens' }],
};
const TITULOS = { resumo: 'Hoje', pedidos: 'Pedidos do site', movimento: 'Caixa do dia', dados: 'Dados da loja' };
const secaoDe = t => Object.keys(SECOES).find(k => SECOES[k][1][t]);
const primeira = k => Object.keys(SECOES[k][1])[0];
// Cada seção lembra a última tela aberta. Tocar de novo na seção atual volta para a primeira.
const ultimaTela = Object.fromEntries(Object.keys(SECOES).map(k => [k, primeira(k)]));
const telaDe = k => SECOES[k] ? k === secaoDe(aba) ? primeira(k) : ultimaTela[k] : secaoDe(k) ? k : null;
let aba = null;
aba = telaDe(location.hash.slice(1)) || 'resumo'; ultimaTela[secaoDe(aba)] = aba;
let buscaVenda = '', secao = '', verTodas = false, fornAberto = null;
const semAcento = t => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
let carrinho = [], forma = 'Pix', rasc = {}, editando = null, selVenda = null, fornSel = null, recebendo = null, cancelando = null, resolvendo = null, devolvendo = null;

const vendasHoje = () => loja().vendas.filter(v => ehHoje(v.em) && !v.cancelada);
const saidasHoje = () => loja().saidas.filter(s => ehHoje(s.em) && !s.cancelada);
const soma = (l, k) => l.reduce((a, x) => a + x[k], 0);
const pendentes = () => loja().devolucoes.filter(d => faltaDevolver(d) > 0);
// Pendentes sempre; as já devolvidas ficam até o fim do dia para avisar o cliente.
const devolucoesNaTela = () => loja().devolucoes.filter(d => faltaDevolver(d) > 0 || d.feita && ehHoje(d.feita)).reverse();
// Por que uma peça não pode estar na capa agora; vazio se pode.
const foraDaCapa = p => !p.visivel ? 'não aparece na vitrine' : totalDisponivel(p) ? '' : total(p) ? 'está com todas as unidades reservadas' : 'acabou no estoque';
function avisoDestaque() {
  const p = acharProd(loja().destaque), porque = p && foraDaCapa(p), d = porque && destaqueDaLoja();
  return porque ? `<button class="alerta" data-aba="pecas"><span><strong>Destaque fora da capa</strong>${esc(p.nome)} ${porque}. ${d ? `No lugar: ${esc(d.p.nome)}.` : 'A capa está sem peça.'}</span><span class="seta">Ver as peças</span></button>` : '';
}
const nFaltando = () => Object.values(faltando()).flat().length;
const resumo = itens => itens.map(i => `${i.qtd}x ${esc(i.nome)} ${esc(i.cor)} ${esc(i.tam)}`).join(', ');

// Peças da seção escolhida, em Estoque e em Vender.
const daSecao = () => loja().produtos.filter(p => !secao || secaoDaPeca(p) === secao);

const TELAS = {
  resumo() {
    const v = vendasHoje(), e = soma(v, 'total'), s = soma(saidasHoje(), 'valor'), n = nFaltando(), peds = loja().pedidos;
    const qtd = v.flatMap(x => x.itens).reduce((a, i) => a + ficou(i), 0), nv = v.filter(x => !x.diferenca).length, porPeca = {};
    v.flatMap(x => x.itens).forEach(i => { if (ficou(i)) porPeca[i.pid] = (porPeca[i.pid] || 0) + ficou(i); });
    const top = Object.entries(porPeca).map(([pid, q]) => [acharProd(pid), q]).filter(x => x[0]).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return `<p class="intro">${new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
    <section class="resultado"><dl><div class="grande"><dt>Sobrou hoje</dt><dd>${reais(e - s)}</dd></div><div><dt>Entrou</dt><dd>${reais(e)}</dd></div><div><dt>Saiu</dt><dd>${reais(s)}</dd></div><div><dt>Lucro nas peças</dt><dd>${reais(lucro(v).valor)}</dd></div><div><dt>Peças vendidas</dt><dd>${qtd}</dd></div><div><dt>Média por venda</dt><dd>${reais(nv ? Math.round(e / nv) : 0)}</dd></div>${lucro(v).sem ? `<div class="grande nota">${pecas(lucro(v).sem)} sem preço de custo, fora do lucro.</div>` : ''}</dl><div class="so-largo">${grafico(e)}</div></section>
    <div class="atencao">${pendentes().length ? `<button class="alerta" data-aba="devolucoes"><span><strong>${pendentes().length === 1 ? '1 devolução pendente' : pendentes().length + ' devoluções pendentes'}</strong>${reais(pendentes().reduce((a, d) => a + faltaDevolver(d), 0))} para devolver a clientes</span></button>` : ''}${peds.length ? `<button class="alerta" data-aba="pedidos"><span><strong>${peds.length === 1 ? '1 pedido do site' : peds.length + ' pedidos do site'}</strong>para você cuidar</span></button>` : ''}${avisoDestaque()}${n ? `<button class="alerta" data-aba="repor"><span><strong>${n === 1 ? '1 item acabando' : n + ' itens acabando'}</strong>contando cada cor e tamanho</span><span class="seta">Pedir ao fornecedor</span></button>` : '<div class="alerta calmo"><span><strong>Estoque em dia</strong>nada para pedir agora</span></div>'}</div>
    ${loja().historico.length < 6 ? '' : `<section class="resultado so-celular">${grafico(e)}</section>`}
    <div class="duas"><section><h2>Vendas de hoje</h2>${listaVendas()}</section><section><h2>Mais vendidas hoje</h2>${top.length ? `<ul class="linhas">${top.map(([p, q]) => `<li><span class="mini">${desenho(p.tipo, p.cores[0])}</span><div><strong>${esc(p.nome)}</strong><span>${pecas(total(p))} no estoque</span></div><b>${pecas(q)}</b></li>`).join('')}</ul>` : '<p class="vazio">As peças mais vendidas do dia aparecem aqui.</p>'}</section></div>`;
  },

  pedidos() {
    const peds = loja().pedidos;
    return `<section>${peds.length ? `<ul class="linhas">${peds.map(linhaPedido).join('')}</ul>` : '<p class="vazio">Quando um cliente fizer um pedido pela vitrine, ele aparece aqui.</p>'}</section>`;
  },

  devolucoes() {
    const devs = devolucoesNaTela();
    return `<section>${devs.length ? `<ul class="linhas">${devs.map(linhaDevolucao).join('')}</ul>` : '<p class="vazio">Nenhum dinheiro para devolver. Quando você trocar ou deixar de entregar um pedido pago, a devolução aparece aqui.</p>'}</section>`;
  },

  vender() {
    const c = precificar(carrinho), p = selVenda && acharProd(selVenda.pid), vendidas = vendidasPor(), q = semAcento(buscaVenda.trim());
    const ordem = daSecao().slice().sort((a, b) => (vendidas[b.id] || 0) - (vendidas[a.id] || 0));
    const achadas = q ? ordem.filter(x => semAcento(x.nome).includes(q)) : ordem, lista = q || verTodas ? achadas : achadas.slice(0, 6);
    return `<div class="duas"><section>
      <label class="so-leitor" for="busca-venda">Buscar peça</label><input id="busca-venda" type="search" placeholder="Buscar peça" autocomplete="off" value="${esc(buscaVenda)}">
      ${botoesSecao(loja().produtos, secao)}
      <h2 class="rotulo">${q ? 'Resultado da busca' : achadas.length > lista.length ? 'Mais vendidas' : 'Peças, das mais vendidas para as menos'}</h2>
      ${lista.length ? `<div class="escolher">${lista.map(x => `<button class="item" data-a="sel" data-id="${x.id}" aria-pressed="${!!p && p.id === x.id}">${desenho(x.tipo, x.cores[0])}<span>${esc(x.nome)}</span><b>${reais(x.varejo)}</b></button>`).join('')}</div>` : `<p class="vazio">Nenhuma peça com esse nome${secao ? ` em ${SECOES_LOJA[secao][0]}` : ''}.</p>`}
      ${achadas.length > lista.length ? `<button class="bt leve cheio mais-pecas" data-a="todas">Ver todas as ${achadas.length} peças</button>` : ''}
      ${p ? `<div class="variacoes"><h2>${esc(p.nome)}</h2>${p.cores.map((cor, ci) => `<div class="linha-cor"><span><i style="background:${corHex(cor)}"></i>${esc(cor)}</span><div class="tams">${p.tams.map((t, ti) => { const n = disponivel(p.id, cor, t), res = reservado(p.id, cor, t); return `<button class="tam" data-a="por" data-c="${ci}" data-t="${ti}" ${n ? '' : 'disabled'} aria-label="${esc(cor + ' ' + t)}: ${n} livre, ${res} em reserva">${esc(t)}<small>${n}${res ? ` +${res} res.` : ''}</small></button>`; }).join('')}</div></div>`).join('')}${reservasDoProduto(p) ? '<p class="dica">"res." é peça reservada por cliente do site. Se for pedido para pagar na loja, dá para liberar em Hoje, Pedidos.</p>' : ''}</div>` : '<p class="vazio">Toque numa peça para escolher cor e tamanho.</p>'}
      </section><section class="comanda"><h2>Venda</h2>
      ${c.qtd ? `<ul class="linhas">${c.itens.map((i, n) => `<li><div><strong>${esc(i.nome)}</strong><span>${esc(i.cor)}, ${esc(i.tam)} · ${reais(i.unit)}</span></div><div class="qtd"><button data-a="menos" data-i="${n}" aria-label="Tirar uma">−</button><b>${i.qtd}</b><button data-a="mais" data-i="${n}" aria-label="Pôr mais uma">+</button></div></li>`).join('')}</ul>
      <p class="dica">${c.atacado ? 'Preço de atacado aplicado.' : `A partir de ${loja().minAtacado} peças o preço vira atacado sozinho.`}</p>
      <div class="fechar-venda"><div class="formas" role="group" aria-label="Forma de pagamento">${['Pix', 'Dinheiro', 'Cartão'].map(f => `<button data-a="forma" data-f="${f}" aria-pressed="${f === forma}">${f}</button>`).join('')}</div>
      <div class="total"><span>${pecas(c.qtd)}</span><strong>${reais(c.total)}</strong></div><button class="bt cheio" data-a="fechar">Concluir venda</button></div>` : '<p class="vazio">Nenhuma peça ainda.</p>'}</section></div>`;
  },

  pecas() {
    const capa = destaqueDaLoja();
    return `<div class="titulo"><p>${pecas(soma(daSecao().map(p => ({ n: total(p) })), 'n'))}${secao ? ` em ${SECOES_LOJA[secao][0]}` : ''}, ${reais(daSecao().reduce((a, p) => a + total(p) * p.varejo, 0))} a preço de varejo</p><button class="bt" data-a="novo">Novo produto</button></div>
    <p class="dica na-capa">${capa ? `Capa da vitrine: <strong>${esc(capa.p.nome)}</strong>, ${capa.motivo}.` : 'A capa da vitrine está sem peça: nenhuma visível tem estoque livre.'}</p>
    ${editando ? formProduto() : ''}
    ${botoesSecao(loja().produtos, secao)}
    ${daSecao().map(p => `<details class="produto" id="p-${p.id}"><summary>${desenho(p.tipo, p.cores[0])}<span><strong>${esc(p.nome)}</strong><small>${pecas(total(p))}${reservasDoProduto(p) ? `, ${reservasDoProduto(p)} em reserva` : ''} · ${reais(p.varejo)} varejo, ${reais(p.atacado)} atacado</small>${capa?.p.id === p.id ? '<em class="capa-tag">Na capa</em>' : ''}</span>${Object.values(p.estoque).some(q => q < p.minimo) ? '<em>acabando</em>' : ''}</summary>
      <div class="rola"><table><thead><tr><th>Cor</th>${p.tams.map(t => `<th>${esc(t)}</th>`).join('')}</tr></thead><tbody>${p.cores.map((c, ci) => `<tr><th>${esc(c)}</th>${p.tams.map((t, ti) => { const q = p.estoque[c + '|' + t] || 0; return `<td><input type="number" min="0" inputmode="numeric" class="${q < p.minimo ? 'baixo' : ''}" data-est="${p.id}" data-c="${ci}" data-t="${ti}" value="${q}" aria-label="${esc(p.nome + ' ' + c + ' ' + t)}"></td>`; }).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="pe"><label>Avisar abaixo de <input type="number" min="0" data-min="${p.id}" value="${p.minimo}"></label><label><input type="checkbox" data-vis="${p.id}" ${p.visivel ? 'checked' : ''}> Mostrar na vitrine</label></div><div class="pe"><label>Custo por peça <input data-custo="${p.id}" inputmode="decimal" placeholder="0,00" value="${reaisCampo(p.custo)}"></label><label>Fornecedor <select data-pf="${p.id}">${opcoesForn(p.fornecedorId)}</select></label></div>${margem(p)}<div class="pe"><button class="bt leve" data-a="${loja().destaque === p.id ? 'tirardestaque' : 'destacar'}" data-id="${p.id}">${loja().destaque === p.id ? 'Tirar do destaque' : 'Colocar em destaque'}</button>${loja().destaque === p.id && capa?.p.id !== p.id ? `<span class="dica">Está fora da capa porque ${foraDaCapa(p)}.</span>` : ''}</div></details>`).join('')}`;
  },

  repor() {
    const f = faltando(), abertas = loja().compras.filter(c => !c.chegou), forns = loja().fornecedores.filter(x => f[x.id]);
    if (fornAberto !== '' && !forns.some(x => x.id === fornAberto)) fornAberto = forns[0]?.id ?? null;
    const esperando = `<section><h2>Esperando chegar</h2>${abertas.length ? `<ul class="linhas">${abertas.map(c => `<li class="${c.id === recebendo ? 'abrindo' : ''}"><div><strong>${esc(c.fornecedor)}</strong><span>${resumo(c.itens.filter(aChegar).map(i => ({ ...i, qtd: aChegar(i) })))}</span><span>${previsao(c)}</span></div>${c.id === recebendo ? formReceber(c) : `<div class="acoes">${c.itens.some(i => i.rec) ? '' : `<button class="bt leve" data-a="desfazer" data-id="${c.id}">Não enviei</button>`}<button class="bt" data-a="chegou" data-id="${c.id}">Chegou mercadoria</button></div>`}</li>`).join('')}</ul>` : '<p class="vazio">Pedidos enviados ficam aqui. Quando a mercadoria chegar, você confere e dá entrada no estoque.</p>'}</section>`;
    return `${abertas.length ? esperando : ''}<p class="intro">Peças abaixo do mínimo, já separadas por fornecedor. Confira as quantidades e mande a mensagem pronta.</p>
    ${forns.map(x => { const itens = f[x.id], ab = x.id === fornAberto; return `<section class="forn"><h2><button class="abre-forn" data-a="abreforn" data-id="${x.id}" aria-expanded="${ab}"><span>${esc(x.nome)}</span><small>${itens.length === 1 ? '1 item' : itens.length + ' itens'}</small></button></h2>
      ${ab ? `<div class="forn-corpo"><ul class="linhas">${itens.map(i => `<li><div><strong>${esc(i.nome)}</strong><span>${esc(i.cor)}, ${esc(i.tam)} · tem ${i.tem}, mínimo ${i.minimo}${custoTxt(i.pid)}</span></div><label class="pedir">Pedir<input type="number" min="0" inputmode="numeric" data-qtd="${esc(i.chave)}" data-forn="${x.id}" value="${qtdPedir(x.id, i)}"></label></li>`).join('')}</ul>
      <div class="bolha"><div class="custo-pedido" id="c-${x.id}">${estimativa(x, itens)}</div><details class="msg" id="d-${x.id}"><summary>Ver e mudar a mensagem</summary><textarea id="m-${x.id}" data-msg="${x.id}" rows="9" aria-label="Mensagem para ${esc(x.nome)}">${esc(textoPedido(x, itens))}</textarea></details><a class="bt cheio zap" id="w-${x.id}" data-a="pedir" data-id="${x.id}" target="_blank" rel="noopener" href="${esc(linkWhats(x.whatsapp, textoPedido(x, itens)))}">Pedir no WhatsApp</a><button class="fechar" data-forn-ver="${x.id}">Ver ficha do fornecedor</button></div></div>` : ''}</section>`; }).join('') || (f[''] ? '' : '<p class="ok">Nada para pedir agora.</p>')}
    ${f[''] ? `<section><h2>Produção própria ou sem fornecedor</h2><p class="vazio">Quando as peças ficarem prontas, confira a quantidade e dê entrada.</p><ul class="linhas">${f[''].map(i => `<li><div><strong>${esc(i.nome)}</strong><span>${esc(i.cor)}, ${esc(i.tam)} · tem ${i.tem}, mínimo ${i.minimo}</span></div><form class="pedir" data-form="entrada" data-chave="${esc(i.chave)}"><input name="q" type="number" min="1" inputmode="numeric" value="${i.sugestao}" aria-label="Quantidade de ${esc(i.nome + ' ' + i.cor + ' ' + i.tam)}"><button class="bt leve">Dar entrada</button></form></li>`).join('')}</ul></section>` : ''}
    ${abertas.length ? '' : esperando}`;
  },

  movimento() {
    const v = vendasHoje(), s = saidasHoje(), formas = ['Pix', 'Dinheiro', 'Cartão', 'A combinar'].map(f => [f, soma(v.filter(x => x.forma === f), 'total')]).filter(x => x[1]);
    return `<dl class="numeros"><div class="sobrou"><dt>Sobrou</dt><dd>${reais(soma(v, 'total') - soma(s, 'valor'))}</dd></div><div><dt>Entrou</dt><dd>${reais(soma(v, 'total'))}</dd></div><div><dt>Saiu</dt><dd>${reais(soma(s, 'valor'))}</dd></div></dl>
    <section><h2>Como o dinheiro entrou</h2>${formas.length ? `<ul class="linhas">${formas.map(x => `<li><div><strong>${x[0]}</strong></div><b>${reais(x[1])}</b></li>`).join('')}</ul>` : '<p class="vazio">Nenhuma venda hoje ainda.</p>'}</section>
    <section><h2>Lucro nas peças</h2><p class="valor-grande">${reais(lucro(v).valor)}</p><p class="dica">O que sobrou de cada venda depois do custo da peça. As despesas da loja não entram nesta conta.${lucro(v).sem ? ` ${pecas(lucro(v).sem)} sem preço de custo ficaram de fora.` : ''}</p></section>`;
  },

  entradas() { return `<dl class="numeros um"><div class="sobrou"><dt>Entrou hoje</dt><dd>${reais(soma(vendasHoje(), 'total'))}</dd></div></dl><section><h2>Entradas de hoje</h2>${listaVendas(true)}</section>`; },

  saidas() {
    return `<dl class="numeros um"><div class="sobrou"><dt>Saiu hoje</dt><dd>${reais(soma(saidasHoje(), 'valor'))}</dd></div></dl><div class="duas"><section><h2>Lançar saída</h2><p class="dica">Todo dinheiro que a loja gastou hoje: sacolas, frete, fornecedor, taxa do box.</p><form class="saida" data-form="saida"><label class="campo">O que foi<input name="d" required maxlength="60"></label><label class="campo">Valor<input name="v" required inputmode="decimal" placeholder="35,00"></label><button class="bt">Lançar saída</button></form></section><section><h2>Saídas de hoje</h2>${listaSaidas()}</section></div>`;
  },

  fornecedores() { const x = fornSel && acharForn(fornSel); return fornSel === 'novo' ? TELA_FORN.ficha() : x ? TELA_FORN.ficha(x) : TELA_FORN.lista(); },

  dados() {
    const l = loja();
    return `<p class="intro">É só o que está em Loja que muda de uma loja para outra. O sistema é o mesmo.</p>
    <form class="ficha" data-form="dados"><label class="campo">Nome<input name="nome" required value="${esc(l.nome)}"></label><label class="campo">Frase<input name="slogan" value="${esc(l.slogan)}"></label><label class="campo">Onde fica<input name="local" value="${esc(l.local)}"></label><label class="campo">WhatsApp da loja<input name="whatsapp" inputmode="tel" data-fone placeholder="(81) 90000-0000" value="${esc(formatarFone(l.whatsapp))}"></label><label class="campo">Peças para virar atacado<input name="minAtacado" type="number" min="1" inputmode="numeric" value="${l.minAtacado}"></label><button class="bt largo">Salvar dados</button></form>
    <button class="bt leve" data-a="zerar">Voltar aos dados de exemplo</button>`;
  },

  aparencia() {
    const l = loja();
    return `<form class="ficha" data-form="aparencia"><label class="campo">Cor<input name="cor" type="color" value="${esc(l.cor)}"></label><label class="campo">Estilo da letra<select name="estilo">${[['classico', 'Clássico'], ['urbano', 'Urbano'], ['direto', 'Direto']].map(([k, t]) => `<option value="${k}" ${l.estilo === k ? 'selected' : ''}>${t}</option>`).join('')}</select></label><button class="bt largo">Salvar aparência</button></form>`;
  },

  entrega() {
    const l = loja();
    return `<form class="ficha" data-form="entrega"><fieldset><legend>Entrega</legend><label class="marcar"><input type="checkbox" name="entrega" ${l.entrega ? 'checked' : ''}> Faz entrega</label><label class="campo">Taxa de entrega<input name="taxa" inputmode="decimal" value="${(l.taxa / 100).toFixed(2).replace('.', ',')}"></label></fieldset>
    <fieldset><legend>Pagamento no site</legend>${[['pix', 'Pix'], ['cartao', 'Cartão'], ['loja', 'Pagar na loja ou na entrega']].map(([k, t]) => `<label class="marcar"><input type="checkbox" name="a_${k}" ${l.aceita[k] ? 'checked' : ''}> ${t}</label>`).join('')}<label class="campo">Horas de reserva para pagar na loja<input name="horasReserva" type="number" min="1" inputmode="numeric" value="${l.horasReserva}"></label></fieldset><button class="bt largo">Salvar entrega e pagamento</button></form>`;
  },

  mensagens() {
    return `<form class="ficha" data-form="mensagens"><label class="campo largo">Mensagem para o fornecedor<textarea name="modeloMsg" rows="8">${esc(loja().modeloMsg)}</textarea><small>{fornecedor}, {loja} e {pecas} são preenchidos sozinhos.</small></label><button class="bt largo">Salvar mensagem</button></form>`;
  },
};

// Últimos 7 dias: seis fictícios mais o dia de hoje, que é calculado das vendas.
function grafico(hoje) {
  const h = loja().historico; if (h.length < 6) return '';
  const dias = [...h, hoje], max = Math.max(...dias, 1), media = Math.round(h.reduce((a, b) => a + b, 0) / h.length);
  const nome = i => i === 6 ? 'hoje' : new Date(Date.now() - (6 - i) * 864e5).toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
  return `<div class="grafico"><p>Entradas em 7 dias. Média dos 6 anteriores: ${reais(media)}</p><div><div class="barras">${dias.map((v, i) => { const alt = Math.round(v / max * 82); return `<button type="button" class="${i === 6 ? 'hoje' : ''}" style="--h:${alt}%" aria-label="${nome(i)}: ${reais(v)}"><i style="height:${alt}%"></i><span>${reais(v)}</span></button>`; }).join('')}</div><div class="eixo" aria-hidden="true">${dias.map((_, i) => `<span>${nome(i)}</span>`).join('')}</div></div></div>`;
}
const ICONES = { hoje: 'M3 17V9l7-6 7 6v8h-5v-5H8v5Z', vender: 'M4 7h12l1 10H3ZM7 7a3 3 0 0 1 6 0', estoque: 'm10 3 7 3.5v7L10 17l-7-3.5v-7ZM3 6.5 10 10l7-3.5M10 10v7', caixa: 'M3 6h14v10H3ZM3 9h14M6 13h3M5 6V4h10v2', loja: 'M4 9v8h12V9M3 8l2-5h10l2 5c0 2-3 2-3.5 0-.5 2-3 2-3.5 0-.5 2-3 2-3.5 0C6 10 3 10 3 8Z' };
function listaVendas(noCaixa) {
  const v = loja().vendas.filter(x => ehHoje(x.em) && (noCaixa || !x.cancelada)).reverse();
  return v.length ? `<ul class="linhas">${v.map(x => `<li class="${cls(x)}"><div><strong><span class="valor">${reais(x.total)}</span> · ${esc(x.forma)}${x.cancelada ? ' <em class="selo erro">Cancelada</em>' : ''}</strong><span>${hora(x.em)} · ${x.nota ? esc(x.nota) : resumo(x.itens)} · ${esc(x.origem)}</span>${devTxt(x)}${motivoTxt(x)}</div>${!noCaixa || x.cancelada || x.travada ? '' : pedidoPago(x) ? '<button class="bt leve" data-aba="pedidos">Ver pedido</button>' : x.id === cancelando ? formCancelar(x, true) : `<button class="bt leve" data-a="cancelar" data-id="${x.id}">Cancelar venda</button>`}</li>`).join('')}</ul>` : '<p class="vazio">Nenhuma venda hoje ainda.</p>';
}
function listaSaidas() {
  const s = loja().saidas.filter(x => ehHoje(x.em)).reverse();
  return s.length ? `<ul class="linhas">${s.map(x => `<li class="${cls(x)}"><div><strong>${esc(x.descricao)}${x.cancelada ? ' <em class="selo erro">Cancelada</em>' : ''}</strong><span>${hora(x.em)} · <span class="valor">${reais(x.valor)}</span></span>${motivoTxt(x)}</div>${x.cancelada ? '' : x.id === cancelando ? formCancelar(x) : `<button class="bt leve" data-a="cancelar" data-id="${x.id}">Cancelar saída</button>`}</li>`).join('')}</ul>` : '<p class="vazio">Nenhuma saída hoje.</p>';
}
// Cancelar não apaga: o registro fica na lista, fora das contas, com hora e motivo.
const pedidoPago = v => v.pedidoId && loja().pedidos.some(p => p.id === v.pedidoId && p.pago);
const devTxt = v => v.itens.some(i => i.dev) ? `<span class="motivo">Não entregue: ${resumo(v.itens.filter(i => i.dev).map(i => ({ ...i, qtd: i.dev })))}</span>` : '';
const cls = x => x.cancelada ? 'cancelada' : x.id === cancelando ? 'abrindo' : '';
const motivoTxt = x => x.cancelada ? `<span class="motivo">Cancelada às ${hora(x.cancelada.em)}: ${esc(x.cancelada.motivo)}${x.itens ? x.cancelada.voltou ? '. As peças voltaram ao estoque.' : '. As peças não voltaram ao estoque.' : ''}</span>` : '';
function formCancelar(x, venda) {
  const motivos = venda ? ['Registrei errado', 'Cliente desistiu', 'Troca ou devolução', 'Peça com defeito', 'Outro'] : ['Digitei errado', 'Não foi paga', 'Outro'];
  return `<form class="receber" data-form="cancelar"><label class="campo">Motivo<select name="motivo" required><option value="">Escolha</option>${motivos.map(m => `<option>${m}</option>`).join('')}</select></label><label class="campo">Detalhe, se quiser<input name="detalhe" maxlength="80"></label>
  ${venda ? `<label class="marcar"><input type="checkbox" name="voltar" checked> As peças voltam para o estoque</label><p class="devolver">Se o cliente já pagou, devolva <strong>${reais(x.total)}</strong>${x.forma === 'Cartão' ? ' com o estorno na maquininha' : x.forma === 'A combinar' ? '' : ' em ' + esc(x.forma)}. O sistema não devolve o dinheiro sozinho.</p>` : '<p class="dica">Para corrigir o valor, cancele e lance de novo.</p>'}
  <div class="acoes"><button type="button" class="bt leve" data-a="naocancelar">Voltar</button><button class="bt">${venda ? 'Cancelar venda' : 'Cancelar saída'}</button></div></form>`;
}
function linhaPedido(p) {
  const res = !p.pago && reservaDe(p.id), bt = (a, t, leve) => `<button class="bt ${leve ? 'leve' : ''}" data-a="${a}" data-id="${p.id}">${t}</button>`;
  const selo = p.problema ? ['erro', 'Pago atrasado, sem estoque'] : p.pago ? ['pago', 'Pago: ' + p.forma] : ['', p.forma];
  const situacao = p.problema ? 'O cliente pagou e falta peça. Devolva o dinheiro ou combine outra.' : p.pago ? '' : p.saiu ? 'Saiu para entrega. As peças seguem reservadas.' : res ? `Reservado por mais <b data-tempo="${p.id}">${faltaTempo(res)}</b>` : 'A reserva venceu e as peças voltaram para a vitrine.';
  const botoes = p.problema ? bt('resolver', 'Devolver ou trocar') : p.pago ? bt('resolver', 'Não vou entregar', 1) + bt('entregue', p.endereco ? 'Enviado' : 'Retirado')
    : p.saiu ? bt('recusar', 'Cliente desistiu', 1) + bt('confirmar', 'Recebi o pagamento')
    : (res ? bt('vencer', 'Simular vencimento', 1) : '') + bt('recusar', 'Recusar', 1) + (p.endereco ? bt('saiu', 'Saiu para entrega') : bt('confirmar', 'Confirmar venda'));
  return `<li class="${p.id === resolvendo ? 'abrindo' : ''}"><div><strong>${esc(p.cliente)}, ${reais(p.total)} <em class="selo ${selo[0]}">${esc(selo[1])}</em></strong><span>${resumo(p.itens)}${p.atacado ? ' · atacado' : ''}</span><span>${p.endereco ? 'Entregar em: ' + esc(p.endereco) : 'Cliente retira na loja'} · ${esc(formatarFone(p.fone))} · pedido ${p.numero}</span>${p.trocas ? `<span class="situacao">Trocado: ${esc(p.trocas.join('; '))}</span>` : ''}${situacao ? `<span class="situacao">${situacao}</span>` : ''}</div>${p.id === resolvendo ? formResolver(p) + '</li>' : `<div class="acoes"><a class="bt leve" target="_blank" rel="noopener" href="${esc(linkWhats(p.fone, avisoCliente(p)))}">Avisar cliente</a>${botoes}</div></li>`}`;
}
function formResolver(p) {
  const livres = loja().produtos.flatMap(x => x.cores.flatMap(c => x.tams.map(t => [x, c, t, disponivel(x.id, c, t)]))).filter(o => o[3] > 0);
  return `<form class="receber resolver" data-form="resolver"><p class="dica">Marque quantas peças de cada não vão para o cliente.${p.problema ? ' O que já falta no estoque veio marcado. Se conseguiu todas as peças, deixe tudo em zero.' : ' O resto do pedido continua para entregar.'}</p>
  ${p.itens.map((i, n) => `<div class="receber-item"><span><strong>${esc(i.nome)}</strong>${esc(i.cor)}, ${esc(i.tam)} · pediu ${i.qtd}, ${reais(i.unit)} cada</span><label class="campo">Não vão<input name="q${n}" type="number" min="0" max="${i.qtd}" inputmode="numeric" value="${p.problema ? Math.max(0, i.qtd - disponivel(i.pid, i.cor, i.tam)) : i.qtd}"></label></div>`).join('')}
  <label class="campo">Motivo<select name="motivo"><option value="">Escolha</option>${['Não tenho mais a peça', 'Peça com defeito', 'Cliente desistiu', 'Preço ou cadastro errado', 'Outro'].map(m => `<option>${m}</option>`).join('')}</select></label><label class="campo">Detalhe, se quiser<input name="detalhe" maxlength="80"></label>
  ${p.problema ? '' : '<label class="campo">E as peças<select name="pecas"><option value="">Escolha</option><option value="voltam">Estão boas: voltam para o estoque</option><option value="nao">Não voltam: defeito ou não existem</option></select></label>'}
  <fieldset class="acao"><legend>O que combinou com o cliente</legend><label class="marcar"><input type="radio" name="acao" value="devolver"> Devolver o dinheiro</label><label class="marcar"><input type="radio" name="acao" value="trocar"> Trocar por outra peça</label></fieldset>
  <div class="so-troca"><label class="campo">Peça nova<select name="novo"><option value="">Escolha</option>${livres.map(([x, c, t, q]) => `<option value="${esc(x.id + '|' + c + '|' + t)}">${esc(x.nome)} ${esc(c)} ${esc(t)}, ${reais(p.atacado ? x.atacado : x.varejo)} (tem ${q})</option>`).join('')}</select></label></div>
  <div class="so-dif"><label class="campo">Quem cobre a diferença<select name="dif"><option value="">Escolha</option><option value="cliente">O cliente já pagou a diferença</option><option value="loja">A loja deixa pelo mesmo preço</option></select></label><label class="campo so-forma">Como pagou<select name="forma"><option value="">Escolha</option><option>Pix</option><option>Dinheiro</option><option>Cartão</option></select></label></div>
  <p class="devolver conta"></p><div class="acoes"><button type="button" class="bt leve" data-a="naoresolver">Voltar</button><button class="bt">Confirmar</button></div></form>`;
}
// Atualiza a conta do formulário sem redesenhar a tela.
function contaResolver() {
  const f = document.querySelector('form.resolver'), p = f && loja().pedidos.find(x => x.id === resolvendo); if (!p) return;
  const d = Object.fromEntries(new FormData(f)), x = planoResolver(p, d);
  f.classList.toggle('troca', x.troca); f.classList.toggle('comdif', x.troca && x.dif > 0); f.classList.toggle('paga', x.paga);
  f.querySelector('.conta').textContent = !x.n ? (p.problema ? 'Nenhuma peça marcada: a venda será confirmada com o estoque de agora.' : 'Nenhuma peça marcada.')
    : !d.acao || x.troca && !x.np ? `${pecas(x.n)} fora do pedido, no valor de ${reais(x.tudo && !x.troca ? p.total : x.velho)}.`
    : !x.troca ? `Devolver ${reais(x.devolver)}${x.tudo && p.frete ? ', com a entrega' : ''}. Fica pendente em Hoje, Devoluções, até você marcar que devolveu.`
    : x.dif > 0 ? `A peça nova custa ${reais(x.dif)} a mais.` : x.dif < 0 ? `A peça nova custa menos: devolver ${reais(-x.dif)}. Fica pendente em Hoje, Devoluções.` : 'Mesmo valor, sem diferença.';
}
const avisoDevolucao = d => `Oi, ${d.cliente}! Aqui é da ${loja().nome}, sobre o pedido ${d.numero}. ${d.por ? `Trocamos ${d.itens} por ${d.por}.` : d.motivo.startsWith('Cliente desistiu') ? `Cancelamos ${d.itens}, como você pediu.` : `Não vamos conseguir entregar ${d.itens}. Desculpe!`} ${faltaDevolver(d) > 0 ? `Vamos devolver ${reais(faltaDevolver(d))} ${d.forma === 'Cartão' ? 'com o estorno no seu cartão' : 'por ' + d.forma}.` : `${d.forma === 'Cartão' ? 'Já pedimos o estorno de ' + reais(d.valor) + '. Pode aparecer só na próxima fatura' : 'Já devolvemos ' + reais(d.valor) + ' por ' + d.forma}.`}`;
function linhaDevolucao(d) {
  const f = faltaDevolver(d);
  return `<li class="${d.id === devolvendo ? 'abrindo' : ''}"><div><strong>${esc(d.cliente)}, ${reais(d.valor)} <em class="selo ${f > 0 ? 'erro' : 'pago'}">${f > 0 ? 'Devolução pendente' : 'Devolvida'}</em></strong><span>${d.por ? `Diferença da troca: ${esc(d.itens)} por ${esc(d.por)}` : esc(d.itens)}</span><span>${esc(d.motivo)} · pago com ${esc(d.forma)} · pedido ${d.numero} · desde ${dia(d.em)}</span>${f > 0 && f < d.valor ? `<span class="situacao">Falta devolver ${reais(f)}</span>` : ''}</div>${d.id === devolvendo ? `<form class="receber" data-form="devolvi"><p class="devolver">${d.forma === 'Cartão' ? 'Faça o estorno na empresa do cartão' : 'Devolva pelo app do banco, no próprio Pix que recebeu'} antes de marcar aqui. O sistema ainda não devolve sozinho.</p><label class="campo">Quanto devolveu<input name="v" inputmode="decimal" value="${reaisCampo(f)}"></label><label class="campo">Quando<input name="dia" type="date" value="${dataLocal(new Date())}" max="${dataLocal(new Date())}"></label><div class="acoes"><button type="button" class="bt leve" data-a="naodevolvi">Voltar</button><button class="bt">Já devolvi</button></div></form>` : `<div class="acoes"><a class="bt leve" target="_blank" rel="noopener" href="${esc(linkWhats(d.fone, avisoDevolucao(d)))}">Avisar cliente</a>${f > 0 ? `<button class="bt" data-a="devolvi" data-id="${d.id}">Já devolvi</button>` : ''}</div>`}</li>`;
}
const dataLocal = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
function formProduto() {
  // A seção aberta na tela (ou a primeira que a loja vende) vem antes na lista.
  const sec = secao || secoesDe(loja().produtos)[0] || 'roupas', grupos = [...new Set([sec, ...Object.keys(SECOES_LOJA)])].map(s => [s, Object.keys(TIPOS).filter(t => TIPOS[t][2] === s)]).filter(g => g[1].length);
  return `<form class="ficha" data-form="produto"><label class="campo">Nome<input name="nome" required maxlength="60"></label>
  <label class="campo">Tipo<select name="tipo">${grupos.map(([s, ts]) => `<optgroup label="${SECOES_LOJA[s][0]}">${ts.map(t => `<option value="${t}">${TIPOS[t][1]}</option>`).join('')}</optgroup>`).join('')}</select></label>
  <label class="campo">Preço no varejo<input name="varejo" required inputmode="decimal" placeholder="59,90"></label><label class="campo">Preço no atacado<input name="atacado" required inputmode="decimal" placeholder="39,90"></label>
  <label class="campo">Cores, separadas por vírgula<input name="cores" required placeholder="Preto, Branco"></label><label class="campo">Tamanhos, separados por vírgula<input name="tams" required placeholder="${SECOES_LOJA[grupos[0][0]][1]}"></label>
  <label class="campo">Quantidade de cada<input name="qtd" type="number" min="0" value="5"></label><label class="campo">Avisar abaixo de<input name="minimo" type="number" min="0" value="3"></label>
  <label class="campo">Fornecedor<select name="forn">${opcoesForn()}</select></label><label class="campo">Custo por peça<input name="custo" inputmode="decimal" placeholder="Pode preencher depois"></label>
  <div class="acoes largo"><button type="button" class="bt leve" data-a="fecharform">Desistir</button><button class="bt">Salvar produto</button></div></form>`;
}
const avisoCliente = p => `Oi, ${p.cliente}! Aqui é da ${loja().nome}. Seu pedido ${p.numero}${p.trocas ? ` (trocamos ${p.trocas.join('; ')})` : ''} ${p.problema ? 'foi pago depois do prazo e uma peça acabou. Prefere a devolução do valor ou outra peça?' : p.saiu ? 'saiu para entrega.' : p.pago ? (p.endereco ? 'já está saindo para entrega.' : 'está pronto para retirar.') : (reservaDe(p.id) ? 'está reservado.' : 'passou do prazo da reserva. Ainda quer as peças?')}`;
const reservasDoProduto = p => loja().reservas.filter(ativa).flatMap(x => x.itens).filter(i => i.pid === p.id).reduce((a, i) => a + i.qtd, 0);
const opcoesForn = atual => `<option value="">Produção própria ou sem fornecedor</option>${loja().fornecedores.map(f => `<option value="${f.id}" ${f.id === atual ? 'selected' : ''}>${esc(f.nome)}</option>`).join('')}`;
const custoTxt = pid => { const c = acharProd(pid).custo; return c ? ` · custo ${reais(c)}` : ' · sem custo'; };
function margem(p) {
  if (!p.custo) return '<p class="dica">Coloque o custo para ver o lucro por peça.</p>';
  const um = v => v < p.custo ? `<em class="selo erro">prejuízo de ${reais(p.custo - v)}</em>` : `<strong>${reais(v - p.custo)}</strong>`;
  return `<p class="dica">Lucro por peça: ${um(p.varejo)} no varejo, ${um(p.atacado)} no atacado.</p>`;
}
const custoDe = itens => ({ valor: itens.reduce((a, i) => a + (i.custo || 0) * i.qtd, 0), sem: itens.some(i => !i.custo && i.qtd) });
function estimativa(f, falt) {
  const c = custoDe(itensPedido(f.id, falt)), falta = f.minimo - c.valor;
  return `<div class="total"><span>Custo estimado</span><strong>${reais(c.valor)}</strong></div>${c.sem ? '<p class="dica">Há peças sem custo fora desta conta.</p>' : f.minimo && falta > 0 ? `<p class="dica">${falta === f.minimo ? `Pedido mínimo de ${reais(f.minimo)}.` : `Faltam ${reais(falta)} para o pedido mínimo de ${reais(f.minimo)}.`}</p>` : ''}${f.prazo ? `<p class="dica">Costuma chegar em ${f.prazo} ${f.prazo === 1 ? 'dia' : 'dias'}.</p>` : ''}`;
}
function previsao(c) {
  const f = acharForn(c.fornId), quando = f?.prazo ? new Date(new Date(c.em).getTime() + f.prazo * 864e5) : null;
  return `Pedido em ${dia(c.em)}${quando ? `, previsto para ${dia(quando)}${quando < new Date() && !ehHoje(quando) ? ' (atrasado)' : ''}` : ''}${c.itens.some(i => i.rec) ? ', já chegou uma parte' : ''}`;
}
function formReceber(c) {
  return `<form class="receber" data-form="receber"><p class="dica">Já veio preenchido com o que você pediu. Só mude o que chegou diferente.</p>${c.itens.map((i, n) => aChegar(i) ? `<div class="receber-item"><span><strong>${esc(i.nome)}</strong>${esc(i.cor)}, ${esc(i.tam)}</span><label class="campo">Chegaram<input name="q${n}" type="number" min="0" inputmode="numeric" value="${aChegar(i)}"></label><label class="campo">Custo de cada<input name="c${n}" inputmode="decimal" placeholder="0,00" value="${reaisCampo(acharProd(i.pid)?.custo || i.custo)}"></label></div>` : '').join('')}
  <label class="campo so-faltou">Faltou peça<select name="resto"><option value="vem">O resto ainda vai chegar</option><option value="nao">O resto não vem mais</option></select></label><label class="marcar"><input type="checkbox" name="pago"> Já paguei: lançar nas saídas de hoje</label><p class="conta-receber"></p>
  <div class="acoes"><button type="button" class="bt leve" data-a="naochegou">Voltar</button><button class="bt">Dar entrada</button></div></form>`;
}
function contaReceber() {
  const f = document.querySelector('form[data-form=receber]'), c = f && loja().compras.find(x => x.id === recebendo); if (!c) return;
  const d = Object.fromEntries(new FormData(f)), qs = c.itens.map((_, n) => inteiro(d['q' + n])), valor = qs.reduce((a, q, n) => a + q * centavos(d['c' + n]), 0);
  f.classList.toggle('faltou', c.itens.some((i, n) => qs[n] < aChegar(i)));
  f.querySelector('.conta-receber').innerHTML = `Vão entrar <strong>${pecas(qs.reduce((a, q) => a + q, 0))}</strong>${valor ? `, custo de <strong>${reais(valor)}</strong>` : ''}.`;
}
const situacaoCompra = c => !c.chegou ? c.itens.some(i => i.rec) ? ['', 'Chegou uma parte'] : ['', 'Esperando'] : c.itens.some(aChegar) ? ['erro', 'Veio faltando'] : ['pago', 'Chegou'];
const TELA_FORN = {
  lista() {
    const f = faltando();
    return `<div class="titulo"><p>Contato, condições, custos e pedidos de cada um</p><button class="bt" data-a="novoforn">Novo fornecedor</button></div>
    <section>${loja().fornecedores.length ? `<ul class="linhas">${loja().fornecedores.map(x => { const n = loja().produtos.filter(p => p.fornecedorId === x.id).length, ab = loja().compras.filter(c => c.fornId === x.id && !c.chegou).length; return `<li><div><strong>${esc(x.nome)}</strong><span>${n} ${n === 1 ? 'produto' : 'produtos'}${x.prazo ? ` · entrega em ${x.prazo} ${x.prazo === 1 ? 'dia' : 'dias'}` : ''}${x.minimo ? ` · mínimo ${reais(x.minimo)}` : ''}</span><span>${f[x.id] ? `<em class="selo">${f[x.id].length} acabando</em> ` : ''}${ab ? `<em class="selo">${ab} ${ab === 1 ? 'pedido' : 'pedidos'} a caminho</em>` : ''}</span></div><button class="bt leve" data-forn-ver="${x.id}">Abrir</button></li>`; }).join('')}</ul>` : '<p class="vazio">Nenhum fornecedor ainda. Se você fabrica tudo, não precisa cadastrar.</p>'}</section>`;
  },
  ficha(x) {
    const novo = !x, f = x || { nome: '', whatsapp: '', prazo: 0, minimo: 0, pagamento: '', obs: '' }, l = loja();
    const prods = novo ? [] : l.produtos.filter(p => p.fornecedorId === x.id), outros = l.produtos.filter(p => !prods.includes(p)), comp = novo ? [] : l.compras.filter(c => c.fornId === x.id).slice().reverse();
    return `<button class="fechar voltar" data-a="fornvoltar">Voltar para fornecedores</button><div class="titulo"><h2 class="nome-forn">${novo ? 'Novo fornecedor' : esc(x.nome)}</h2>${novo ? '' : `<a class="bt zap" target="_blank" rel="noopener" href="${esc(linkWhats(x.whatsapp, `Oi, ${x.nome}! Aqui é da ${l.nome}.`))}">Chamar no WhatsApp</a>`}</div>
    <form class="ficha" data-form="forn"><label class="campo">Nome<input name="nome" required maxlength="60" value="${esc(f.nome)}"></label><label class="campo">WhatsApp<input name="whatsapp" inputmode="tel" data-fone placeholder="(81) 90000-0000" value="${esc(formatarFone(f.whatsapp))}"></label><label class="campo">Dias para entregar<input name="prazo" type="number" min="0" inputmode="numeric" value="${f.prazo || ''}"></label><label class="campo">Pedido mínimo em reais<input name="minimo" inputmode="decimal" placeholder="0,00" value="${reaisCampo(f.minimo)}"></label><label class="campo largo">Como você paga<input name="pagamento" maxlength="80" placeholder="Pix na retirada" value="${esc(f.pagamento)}"></label><label class="campo largo">Observações<textarea name="obs" rows="3" maxlength="400">${esc(f.obs)}</textarea></label><button class="bt">Salvar fornecedor</button></form>
    ${novo ? '' : `<section><h2>Produtos deste fornecedor</h2>${prods.length ? `<ul class="linhas">${prods.map(p => `<li><span class="mini">${desenho(p.tipo, p.cores[0])}</span><div><strong>${esc(p.nome)}</strong><span>${p.custo ? `Custo ${reais(p.custo)}` : 'Sem custo'} · ${pecas(total(p))} no estoque</span>${margem(p)}</div><div class="acoes"><button class="bt leve" data-a="tirarprod" data-id="${p.id}">Tirar</button></div></li>`).join('')}</ul><p class="dica">O custo se edita em Peças, abrindo o produto.</p>` : '<p class="vazio">Nenhum produto ligado a este fornecedor.</p>'}
    ${outros.length ? `<label class="campo">Passar um produto para este fornecedor<select data-addprod="${x.id}"><option value="">Escolha</option>${outros.map(p => `<option value="${p.id}">${esc(p.nome)}${acharForn(p.fornecedorId) ? ` (hoje com ${esc(acharForn(p.fornecedorId).nome)})` : ''}</option>`).join('')}</select></label>` : ''}</section>
    <section><h2>Pedidos feitos</h2>${comp.length ? `<ul class="linhas">${comp.map(c => { const s = situacaoCompra(c); return `<li><div><strong>${dia(c.em)} <em class="selo ${s[0]}">${s[1]}</em></strong><span>${c.itens.map(i => `${i.rec || 0} de ${i.qtd} ${esc(i.nome)} ${esc(i.cor)} ${esc(i.tam)}`).join(', ')}</span></div><b>${c.valor ? reais(c.valor) + (c.semCusto ? ' + sem custo' : '') : custoDe(c.itens).valor ? 'cerca de ' + reais(custoDe(c.itens).valor) : ''}</b></li>`; }).join('')}</ul>` : '<p class="vazio">Os pedidos feitos em Repor aparecem aqui.</p>'}</section>
    <button class="bt leve" data-a="excluirforn" data-id="${x.id}">Excluir fornecedor</button>`}`;
  },
};
const r = fid => rasc[fid] ||= { qtd: {}, texto: null };
const qtdPedir = (fid, i) => r(fid).qtd[i.chave] ?? i.sugestao;
const itensPedido = (fid, itens) => itens.map(i => ({ pid: i.pid, nome: i.nome, cor: i.cor, tam: i.tam, custo: acharProd(i.pid).custo, qtd: qtdPedir(fid, i) })).filter(i => i.qtd > 0);
const textoPedido = (f, itens) => r(f.id).texto ?? mensagemFornecedor(f, itensPedido(f.id, itens));

function desenhar() {
  aplicarTema();
  const secs = secoesDe(loja().produtos); if (secs.length < 2 || !secs.includes(secao)) secao = '';
  const sec = secaoDe(aba), [nome, telas] = SECOES[sec], selos = { pedidos: loja().pedidos.length, devolucoes: pendentes().length, repor: nFaltando() };
  const selo = n => n ? `<b>${n}</b>` : '', atual = t => t === aba ? 'aria-current="page"' : '';
  document.title = (TITULOS[aba] || telas[aba]) + ' · ' + loja().nome;
  carrinho = carrinho.filter(i => acharProd(i.pid));
  const abertos = [...document.querySelectorAll('details[id][open]')].map(d => d.id);
  document.body.className = 'no-painel';
  pintar(`${faixa('<a href="index.html">Ver vitrine do cliente</a>')}<div class="painel"><div class="topo-loja so-celular"><span class="marca">${esc(loja().nome)}</span></div>
  <nav class="menu" aria-label="Painel"><div class="nav-dentro"><span class="marca">${esc(loja().nome)}</span>${Object.entries(SECOES).map(([k, [t, subs]]) => { const ks = Object.keys(subs); return `<div class="grupo g-${k} ${k === sec ? 'aqui' : ''}"><button class="secao" data-aba="${k}" ${k === sec ? 'aria-current="true"' : ''}><svg viewBox="0 0 20 20" aria-hidden="true"><path d="${ICONES[k]}"/></svg>${t}${selo(ks.reduce((a, x) => a + (selos[x] || 0), 0))}</button>${ks.length > 1 ? `<div class="subs">${ks.map(x => `<button data-aba="${x}" ${atual(x)}>${subs[x]}${selo(selos[x])}</button>`).join('')}</div>` : ''}</div>`; }).join('')}</div></nav>
  <main><div class="topo"><h1><span class="so-celular">${nome}</span><span class="so-largo">${TITULOS[aba] || telas[aba]}</span></h1>${Object.keys(telas).length > 1 ? `<nav class="abas n${Object.keys(telas).length} so-celular" aria-label="${nome}">${Object.entries(telas).map(([k, t]) => `<button data-aba="${k}" ${atual(k)}>${t}${selo(selos[k])}</button>`).join('')}</nav>` : ''}</div>${TELAS[aba]()}</main></div>`);
  contaResolver(); contaReceber();
  abertos.forEach(id => { const d = document.getElementById(id); if (d) d.open = true; });
}
// Sair de um formulário mexido pede um segundo toque.
let avisouSair = 0;
function podeSair() {
  if (!document.querySelector('main form[data-sujo]') || Date.now() - avisouSair < 4000) { avisouSair = 0; return true; }
  avisouSair = Date.now(); avisar('Você não salvou. Toque de novo para sair sem salvar.'); return false;
}
function irPara(t) {
  aba = t; ultimaTela[secaoDe(t)] = t; recebendo = cancelando = resolvendo = devolvendo = null; buscaVenda = secao = ''; verTodas = false;
  try { history.replaceState(null, '', '#' + t); } catch (e) {}
  desenhar(); scrollTo({ top: 0, behavior: 'instant' });
}

document.addEventListener('click', ev => {
  const n = ev.target.closest('[data-aba]'), fv = ev.target.closest('[data-forn-ver]');
  if (n || fv) { if (podeSair()) { fornSel = fv ? fv.dataset.fornVer : null; irPara(fv ? 'fornecedores' : telaDe(n.dataset.aba)); } return; }
  const b = ev.target.closest('[data-a]'); if (!b) return;
  const { a, id, i } = b.dataset, l = loja();
  if (a === 'sel') { selVenda = { pid: id }; salvar(); desenhar(); document.querySelector('.variacoes').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); return; }
  if (a === 'secao') { if (!podeSair()) return; secao = b.dataset.v; verTodas = false; }
  if (a === 'todas') verTodas = true;
  if (a === 'destacar') { const p = acharProd(id), porque = foraDaCapa(p); if (porque) return avisar(`Não dá para destacar: a peça ${porque}.`); l.destaque = id; avisar(`${p.nome} está na capa da vitrine`); }
  if (a === 'tirardestaque') { l.destaque = null; const d = destaqueDaLoja(); avisar(d ? `A capa voltou ao automático: ${d.p.nome}` : 'A capa voltou ao automático'); }
  if (a === 'abreforn') fornAberto = fornAberto === id ? '' : id;
  if (a === 'por') { const p = acharProd(selVenda.pid); if (!adicionar(carrinho, p.id, p.cores[b.dataset.c], p.tams[b.dataset.t])) avisar('Não tem mais dessa peça'); }
  if (a === 'mais') { const c = carrinho[i]; if (!adicionar(carrinho, c.pid, c.cor, c.tam)) avisar('Não tem mais dessa peça'); }
  if (a === 'menos' && --carrinho[i].qtd < 1) carrinho.splice(i, 1);
  if (a === 'forma') forma = b.dataset.f;
  if (a === 'fechar') { const erro = vender(carrinho, forma, 'balcão'); if (erro) return avisar(erro); carrinho = []; selVenda = null; buscaVenda = ''; avisar('Venda concluída. O estoque já baixou.'); }
  if (a === 'confirmar') { const p = l.pedidos.find(x => x.id === id), erro = vender(p.itens, 'A combinar', 'vitrine', p, p.id); if (erro) return avisar(erro); l.pedidos = l.pedidos.filter(x => x.id !== id); avisar('Venda confirmada. O estoque já baixou.'); }
  if (a === 'entregue') { l.pedidos = l.pedidos.filter(x => x.id !== id); avisar('Pedido finalizado'); }
  if (a === 'recusar') { if (!confirmou(b)) return; l.pedidos = l.pedidos.filter(x => x.id !== id); liberar(id); avisar('Pedido recusado. As peças voltaram para a vitrine.'); }
  if (a === 'saiu') { const p = l.pedidos.find(x => x.id === id), f = semEstoque(p.itens, id); if (f) return avisar(`Não tem mais ${acharProd(f.pid).nome} ${f.cor} ${f.tam} livre.`); reservar(id, p.itens, null); p.saiu = true; }
  if (a === 'vencer') liberar(id);
  if (a === 'resolver') resolvendo = id;
  if (a === 'naoresolver') resolvendo = null;
  if (a === 'devolvi') devolvendo = id;
  if (a === 'naodevolvi') devolvendo = null;
  if (a === 'cancelar') cancelando = id;
  if (a === 'naocancelar') cancelando = null;
  if (a === 'novo') editando = true;
  if (a === 'fecharform') editando = null;
  if (a === 'pedir') {
    const f = l.fornecedores.find(x => x.id === id), falt = faltando()[id], itens = itensPedido(id, falt);
    if (!itens.length) { ev.preventDefault(); return avisar('Coloque a quantidade de pelo menos uma peça'); }
    const texto = textoPedido(f, falt);
    l.compras.push({ id: novoId(), em: new Date().toISOString(), fornecedor: f.nome, fornId: id, itens, texto, chegou: null }); delete rasc[id];
    avisar('Pedido anotado em Esperando chegar'); salvar();
    setTimeout(desenhar, 60); return; // o link precisa continuar na tela até abrir
  }
  if (a === 'chegou') recebendo = id;
  if (a === 'naochegou') recebendo = null;
  if (a === 'novoforn') fornSel = 'novo';
  if (a === 'fornvoltar') { if (!podeSair()) return; fornSel = null; }
  if (a === 'tirarprod') { if (document.querySelector('form[data-sujo]')) return avisar('Salve os dados do fornecedor antes'); acharProd(id).fornecedorId = null; }
  if (a === 'excluirforn') {
    if (!confirmou(b)) return;
    l.produtos.forEach(p => { if (p.fornecedorId === id) p.fornecedorId = null; });
    l.fornecedores = l.fornecedores.filter(f => f.id !== id); delete rasc[id]; fornSel = null; avisar('Fornecedor excluído. Os produtos ficaram sem fornecedor.');
  }
  if (a === 'desfazer') l.compras = l.compras.filter(x => x.id !== id);
  if (a === 'zerar') { if (!confirmou(b)) return; const at = BD.atual; BD = completar(dadosIniciais()); BD.atual = at; carrinho = []; rasc = {}; fornAberto = fornSel = recebendo = cancelando = resolvendo = devolvendo = null; }
  salvar(); desenhar();
});

document.addEventListener('change', e => {
  const t = e.target, d = t.dataset;
  if (d.est) { const p = acharProd(d.est); p.estoque[p.cores[d.c] + '|' + p.tams[d.t]] = inteiro(t.value); }
  else if (d.min) acharProd(d.min).minimo = inteiro(t.value);
  else if (d.custo) { const p = acharProd(d.custo); p.custo = centavos(t.value) || null; }
  else if (d.pf) acharProd(d.pf).fornecedorId = t.value || null;
  else if (d.addprod) { if (document.querySelector('form[data-sujo]')) { t.value = ''; return avisar('Salve os dados do fornecedor antes'); } if (t.value) acharProd(t.value).fornecedorId = d.addprod; }
  else if (t.name === 'tipo' && t.form?.dataset.form === 'produto') { t.form.elements.tams.placeholder = SECOES_LOJA[TIPOS[t.value][2]][1]; return; }
  else if (d.vis) acharProd(d.vis).visivel = t.checked;
  else if (d.qtd) { r(d.forn).qtd[d.qtd] = inteiro(t.value); r(d.forn).texto = null; textoNaTela(d.forn); return; }
  else return;
  salvar(); desenhar();
});
document.addEventListener('input', e => {
  if (e.target.id === 'busca-venda') { buscaVenda = e.target.value; const i = e.target.selectionStart; desenhar(); const x = document.getElementById('busca-venda'); x.focus({ preventScroll: true }); x.setSelectionRange(i, i); }
  if (e.target.closest('form[data-form=receber]')) contaReceber(); if (e.target.closest('form.resolver')) contaResolver(); const id = e.target.dataset.msg; if (id) { r(id).texto = e.target.value; textoNaTela(id); } });
function textoNaTela(id) { const f = loja().fornecedores.find(x => x.id === id), t = textoPedido(f, faltando()[id] || []), m = document.getElementById('m-' + id); document.getElementById('c-' + id).innerHTML = estimativa(f, faltando()[id] || []); if (m.value !== t) m.value = t; document.getElementById('w-' + id).href = linkWhats(f.whatsapp, t); }

document.addEventListener('submit', e => {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(e.target)), l = loja(), qual = e.target.dataset.form;
  if (qual === 'saida') { const v = centavos(d.v); if (!v) return avisar('Escreva o valor, por exemplo 35,00'); l.saidas.push({ id: novoId(), em: new Date().toISOString(), descricao: d.d.trim(), valor: v }); avisar('Saída lançada'); }
  if (qual === 'resolver') {
    const p = l.pedidos.find(x => x.id === resolvendo); if (!p) { resolvendo = null; desenhar(); return; }
    const antes = l.devolucoes.length, erro = resolver(p, d); if (erro) return avisar(erro);
    resolvendo = null; avisar(l.devolucoes.length > antes ? 'Devolução pendente criada em Hoje, Devoluções' : 'Pedido atualizado');
  }
  if (qual === 'devolvi') {
    const x = l.devolucoes.find(y => y.id === devolvendo), f = x ? faltaDevolver(x) : 0, v = centavos(d.v);
    if (!x || f <= 0) { devolvendo = null; desenhar(); return; }
    if (!v) return avisar('Escreva o valor devolvido');
    if (v > f) return avisar(`Falta devolver só ${reais(f)}`);
    const hoje = dataLocal(new Date()); if (!d.dia || d.dia > hoje) return avisar('Confira a data');
    l.saidas.push({ id: novoId(), em: d.dia === hoje ? new Date().toISOString() : new Date(d.dia + 'T12:00').toISOString(), descricao: `Devolução: ${x.cliente}, pedido ${x.numero}`, valor: v, devId: x.id });
    if (faltaDevolver(x) <= 0) x.feita = new Date().toISOString();
    devolvendo = null; avisar(faltaDevolver(x) > 0 ? `Anotado. Ainda falta ${reais(faltaDevolver(x))}.` : 'Devolução concluída e lançada nas saídas');
  }
  if (qual === 'cancelar') {
    const v = l.vendas.find(x => x.id === cancelando), x = v || l.saidas.find(x => x.id === cancelando);
    if (!x || x.cancelada || x.travada) { cancelando = null; desenhar(); return; }
    if (!d.motivo) return avisar('Escolha o motivo');
    if (d.motivo === 'Outro' && !d.detalhe.trim()) return avisar('Escreva o motivo no detalhe');
    x.cancelada = { em: new Date().toISOString(), motivo: d.motivo + (d.detalhe.trim() ? ', ' + d.detalhe.trim() : '') };
    if (v) {
      x.cancelada.voltou = !!d.voltar;
      if (d.voltar) v.itens.forEach(i => { const p = acharProd(i.pid), k = i.cor + '|' + i.tam; if (p) p.estoque[k] = (p.estoque[k] || 0) + i.qtd; });
      if (v.pedidoId) l.pedidos = l.pedidos.filter(p => p.id !== v.pedidoId);
    }
    cancelando = null; avisar(!v ? 'Saída cancelada' : d.voltar ? 'Venda cancelada. As peças voltaram.' : 'Venda cancelada. As peças não voltaram.');
  }
  if (qual === 'forn') {
    const nome = d.nome.trim(); if (!nome) return avisar('Escreva o nome do fornecedor');
    if (l.fornecedores.some(f => f.id !== fornSel && f.nome.toLowerCase() === nome.toLowerCase())) return avisar('Já existe um fornecedor com esse nome');
    const dados = { nome, whatsapp: formatarFone(d.whatsapp), prazo: inteiro(d.prazo), minimo: centavos(d.minimo), pagamento: d.pagamento.trim(), obs: d.obs.trim() };
    if (fornSel === 'novo') { fornSel = novoId(); l.fornecedores.push({ id: fornSel, ...dados }); } else { Object.assign(acharForn(fornSel), dados); delete rasc[fornSel]; }
    avisar('Fornecedor salvo');
  }
  if (qual === 'entrada') { const [pid, cor, tam] = e.target.dataset.chave.split('|'), q = inteiro(d.q); if (!q) return avisar('Escreva a quantidade'); acharProd(pid).estoque[cor + '|' + tam] += q; avisar('Entrada feita no estoque'); }
  if (qual === 'receber') {
    const c = l.compras.find(x => x.id === recebendo), qs = c.itens.map((_, n) => inteiro(d['q' + n])), cs = c.itens.map((_, n) => centavos(d['c' + n]));
    if (!qs.some(Boolean) && d.resto === 'vem') return avisar('Coloque quantas peças chegaram');
    const valor = qs.reduce((a, q, n) => a + q * cs[n], 0);
    if (d.pago && qs.some((q, n) => q && !cs[n])) return avisar('Para lançar a saída, preencha o custo das peças que chegaram');
    receber(c, qs, cs, d.resto === 'vem');
    if (d.pago && valor) l.saidas.push({ id: novoId(), em: new Date().toISOString(), descricao: 'Mercadoria: ' + c.fornecedor, valor });
    recebendo = null; avisar(!qs.some(Boolean) ? 'Pedido encerrado' : c.chegou ? 'Entrada feita no estoque' : 'Entrada feita. O resto segue esperando.');
  }
  const salvarLoja = x => { Object.assign(l, x); rasc = {}; avisar('Salvo'); };
  if (qual === 'dados') salvarLoja({ nome: d.nome.trim() || l.nome, slogan: d.slogan, local: d.local, whatsapp: formatarFone(d.whatsapp), minAtacado: inteiro(d.minAtacado, 1) });
  if (qual === 'aparencia') salvarLoja({ cor: d.cor, estilo: d.estilo });
  if (qual === 'entrega') salvarLoja({ entrega: !!d.entrega, taxa: centavos(d.taxa), horasReserva: inteiro(d.horasReserva, 1), aceita: { pix: !!d.a_pix, cartao: !!d.a_cartao, loja: !!d.a_loja } });
  if (qual === 'mensagens') salvarLoja({ modeloMsg: d.modeloMsg });
  if (qual === 'produto') {
    const lista = t => [...new Set(t.split(',').map(x => x.replace(/\|/g, '').trim()).filter(Boolean))];
    const cores = lista(d.cores).map(c => Object.keys(CORES).find(k => k.toLowerCase() === c.toLowerCase()) || c), tams = lista(d.tams), varejo = centavos(d.varejo), atacado = centavos(d.atacado);
    if (!varejo || !atacado || !cores.length || !tams.length) return avisar('Confira preços, cores e tamanhos');
    const estoque = {}; cores.forEach(c => tams.forEach(t => { estoque[c + '|' + t] = inteiro(d.qtd); }));
    l.produtos.unshift({ id: novoId(), nome: d.nome.trim(), tipo: d.tipo, fornecedorId: d.forn || null, custo: centavos(d.custo) || null, varejo, atacado, minimo: inteiro(d.minimo), cores, tams, estoque, visivel: true }); editando = null; secao = ''; avisar('Produto salvo. Já está na vitrine.');
  }
  salvar(); desenhar();
});
desenhar();
