// Dados e regras do protótipo. Tudo fica no localStorage deste navegador.
// Todas as lojas usam o MESMO código: só muda o que está em dadosIniciais().
const CHAVE = 'sistema-lojas-prototipo-v2';

const CORES = { Preto: '#24262b', Branco: '#f4f1ea', Vinho: '#7a2038', Verde: '#4f7a5c', Azul: '#3f6ea5', 'Jeans claro': '#8fb0cf', 'Jeans escuro': '#33496b', Rosa: '#e39ab0', Caramelo: '#b47a48', Cinza: '#9aa0a6' };

// Cada tipo de peça pertence a uma seção. A loja não configura nada: com peças de mais de uma, as seções aparecem sozinhas.
const SECOES_LOJA = { roupas: ['Roupas', 'P, M, G'], calcados: ['Calçados', '34, 35, 36'], outras: ['Outras', 'Único'] };
const TIPOS = { vestido: ['Vestidos', 'Vestido', 'roupas'], camiseta: ['Camisetas', 'Camiseta', 'roupas'], cropped: ['Cropped', 'Cropped', 'roupas'], calca: ['Calças', 'Calça', 'roupas'], short: ['Shorts', 'Short', 'roupas'], tenis: ['Tênis', 'Tênis', 'calcados'], sandalia: ['Sandálias', 'Sandália', 'calcados'] };
const secaoDaPeca = p => TIPOS[p.tipo]?.[2] || 'outras';
const secoesDe = produtos => { const tem = new Set(produtos.map(secaoDaPeca)); return Object.keys(SECOES_LOJA).filter(s => tem.has(s)); };
// Botões das seções; some quando a loja só tem uma.
const botoesSecao = (produtos, atual) => { const s = secoesDe(produtos); return s.length < 2 ? '' : `<div class="secoes" role="group" aria-label="Seção">${['', ...s].map(k => `<button data-a="secao" data-v="${k}" aria-pressed="${k === atual}">${k ? SECOES_LOJA[k][0] : 'Tudo'}</button>`).join('')}</div>`; };

function dadosIniciais() {
  const hoje = h => { const d = new Date(); d.setHours(h, 15, 0, 0); return (d > new Date() ? new Date() : d).toISOString(); };
  const prod = (id, nome, tipo, fornecedorId, varejo, atacado, minimo, cores, tams, qtds) => {
    const estoque = {};
    cores.forEach((c, i) => tams.forEach((t, j) => { estoque[c + '|' + t] = qtds[i][j]; }));
    return { id, nome, tipo, fornecedorId, varejo, atacado, minimo, cores, tams, estoque, visivel: true };
  };
  const msg = 'Oi, {fornecedor}! Aqui é da {loja}. Preciso repor estas peças:\n\n{pecas}\n\nTem pronta entrega? Me passa o valor e o prazo, por favor.';
  const venda = (id, h, forma, p, cor, tam, qtd) => ({ id, em: hoje(h), forma, origem: 'balcão', tipo: 'varejo', total: p.varejo * qtd, itens: [{ pid: p.id, nome: p.nome, cor, tam, qtd, unit: p.varejo }] });

  const G = ['P', 'M', 'G', 'GG'];
  const roupas = [
    prod('r1', 'Vestido midi canelado', 'vestido', 'f1', 8990, 5990, 3, ['Preto', 'Vinho'], G, [[4, 1, 0, 5], [6, 4, 3, 2]]),
    prod('r2', 'Camiseta básica algodão', 'camiseta', 'f1', 3990, 2490, 5, ['Branco', 'Preto', 'Verde'], G, [[12, 9, 2, 7], [10, 14, 8, 5], [6, 0, 5, 6]]),
    prod('r3', 'Calça jeans reta', 'calca', 'f2', 11990, 7990, 2, ['Jeans claro', 'Jeans escuro'], ['36', '38', '40', '42', '44'], [[3, 4, 1, 2, 3], [2, 5, 4, 0, 2]]),
    prod('r4', 'Short jeans', 'short', 'f2', 6990, 4490, 2, ['Jeans claro'], ['36', '38', '40', '42'], [[4, 3, 5, 2]]),
    prod('r5', 'Camiseta cropped', 'cropped', 'f1', 3490, 1990, 3, ['Rosa', 'Azul'], ['P', 'M', 'G'], [[5, 4, 3], [4, 6, 1]]),
  ];
  const calcados = [
    prod('c1', 'Tênis casual', 'tenis', 'f1', 14990, 9990, 2, ['Branco', 'Preto'], ['34', '35', '36', '37', '38', '39'], [[2, 3, 0, 4, 2, 3], [3, 2, 4, 1, 2, 2]]),
    prod('c2', 'Sandália rasteira', 'sandalia', 'f2', 5990, 3490, 3, ['Caramelo', 'Preto'], ['34', '35', '36', '37', '38'], [[4, 5, 6, 2, 3], [3, 3, 0, 4, 5]]),
    prod('c3', 'Tênis infantil', 'tenis', 'f1', 9990, 6490, 2, ['Azul', 'Rosa'], ['26', '27', '28', '29', '30'], [[2, 3, 2, 4, 2], [1, 3, 3, 2, 2]]),
  ];
  const mistas = [
    prod('m1', 'Vestido curto de alça', 'vestido', 'f1', 7990, 5290, 2, ['Verde', 'Preto'], G, [[3, 4, 2, 3], [2, 5, 1, 4]]),
    prod('m2', 'Camiseta estampada', 'camiseta', 'f1', 4490, 2790, 3, ['Branco', 'Azul'], G, [[6, 7, 5, 4], [5, 2, 6, 3]]),
    prod('m3', 'Calça jeans mom', 'calca', 'f1', 12990, 8490, 2, ['Jeans claro'], ['36', '38', '40', '42'], [[3, 4, 2, 1]]),
    prod('m4', 'Short de algodão', 'short', 'f1', 4990, 2990, 2, ['Caramelo', 'Preto'], ['P', 'M', 'G'], [[4, 5, 3], [3, 4, 2]]),
    prod('m5', 'Tênis de corrida', 'tenis', 'f2', 16990, 11490, 2, ['Preto', 'Cinza'], ['37', '38', '39', '40', '41', '42'], [[2, 3, 4, 3, 1, 2], [2, 2, 3, 4, 2, 2]]),
    prod('m6', 'Sandália de tiras', 'sandalia', 'f2', 6990, 4190, 2, ['Caramelo'], ['34', '35', '36', '37', '38'], [[3, 4, 5, 3, 0]]),
    prod('m7', 'Tênis infantil colorido', 'tenis', 'f2', 8990, 5890, 2, ['Rosa', 'Azul'], ['26', '27', '28', '29', '30'], [[2, 3, 3, 2, 2], [3, 2, 4, 2, 2]]),
  ];
  return {
    atual: 'flor',
    lojas: {
      flor: {
        nome: 'Flor do Ipojuca', slogan: 'Moda feminina no atacado e varejo', local: 'Box 112, Polo (exemplo)', cor: '#a8215a', whatsapp: '', minAtacado: 6, entrega: true, taxa: 1000, aceita: { pix: true, cartao: true, loja: true }, modeloMsg: msg,
        fornecedores: [{ id: 'f1', nome: 'Malharia Aurora', whatsapp: '' }, { id: 'f2', nome: 'Jeans do Vale', whatsapp: '' }],
        produtos: roupas, pedidos: [], compras: [],
        vendas: [venda('v1', 8, 'Pix', roupas[0], 'Preto', 'G', 1), venda('v2', 9, 'Dinheiro', roupas[1], 'Verde', 'M', 2), venda('v3', 10, 'Cartão', roupas[2], 'Jeans escuro', '42', 1)],
        saidas: [{ id: 's1', em: hoje(9), descricao: 'Sacolas', valor: 3500 }],
      },
      passo: {
        nome: 'Passo Leve', slogan: 'Calçados para a família toda', local: 'Box 47, Polo (exemplo)', cor: '#1d5a9e', whatsapp: '', minAtacado: 10, entrega: false, taxa: 0, aceita: { pix: true, cartao: true, loja: true }, modeloMsg: msg,
        fornecedores: [{ id: 'f1', nome: 'Calçados Serra', whatsapp: '' }, { id: 'f2', nome: 'Couro & Cia', whatsapp: '' }],
        produtos: calcados, pedidos: [], compras: [],
        vendas: [venda('v1', 9, 'Pix', calcados[0], 'Branco', '36', 1)],
        saidas: [],
      },
      ciranda: {
        nome: 'Ciranda do Agreste', slogan: 'Roupa e calçado no mesmo lugar', local: 'Box 88, Polo (exemplo)', cor: '#0d6660', estilo: 'direto', whatsapp: '', minAtacado: 8, entrega: true, taxa: 800, aceita: { pix: true, cartao: true, loja: true }, modeloMsg: msg,
        fornecedores: [{ id: 'f1', nome: 'Confecções Alvorada', whatsapp: '' }, { id: 'f2', nome: 'Solado Forte', whatsapp: '' }],
        produtos: mistas, pedidos: [], compras: [],
        vendas: [venda('v1', 8, 'Pix', mistas[4], 'Preto', '39', 1), venda('v2', 10, 'Dinheiro', mistas[1], 'Branco', 'M', 2)],
        saidas: [],
      },
    },
  };
}

// Vendas fictícias dos seis dias anteriores, só para o gráfico do painel.
const HISTORICO = { flor: [41230, 52890, 38940, 67450, 84320, 59870], passo: [22480, 31960, 18990, 27470, 45960, 33980], ciranda: [38740, 45180, 29960, 51230, 70490, 48820] };
// Custos e condições fictícios dos exemplos. Só preenche o que ainda não existe.
const CUSTOS = { flor: { r1: 3400, r2: 1350, r3: 4800, r4: 2600, r5: 1100 }, passo: { c1: 6200, c2: 1900, c3: 3900 }, ciranda: { m1: 3100, m2: 1500, m3: 5200, m4: 1600, m5: 7100, m6: 2300, m7: 3500 } };
const CONDICOES = { flor: { f1: [5, 30000, 'Pix na retirada'], f2: [10, 50000, 'Boleto em 28 dias'] }, passo: { f1: [7, 60000, 'Pix na retirada'], f2: [4, 0, 'Dinheiro ou Pix'] }, ciranda: { f1: [6, 40000, 'Pix na retirada'], f2: [9, 70000, 'Boleto em 28 dias'] } };
const completar = d => { Object.entries(d.lojas).forEach(([k, l]) => { l.historico ||= HISTORICO[k] || []; l.estilo ||= k === 'passo' ? 'urbano' : 'classico'; 
  l.fornecedores.forEach(f => { if (f.prazo === undefined) { const [prazo, minimo, pagamento] = CONDICOES[k]?.[f.id] || [0, 0, '']; Object.assign(f, { prazo, minimo, pagamento, obs: '' }); } });
  l.produtos.forEach(p => { if (p.custo === undefined) p.custo = CUSTOS[k]?.[p.id] || null; });
  l.vendas.forEach(v => v.itens.forEach(i => { if (i.custo === undefined) i.custo = l.produtos.find(p => p.id === i.pid)?.custo || null; }));
  l.compras.forEach(c => { c.fornId ||= l.fornecedores.find(f => f.nome === c.fornecedor)?.id || null; });
  l.produtos.forEach(p => { if (p.id === 'r5') p.tipo = 'cropped'; }); l.reservas ||= []; l.devolucoes ||= []; l.horasReserva ||= 24; }); return d; };
function carregar() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(CHAVE)); } catch (e) {}
  if (!d || !d.lojas) d = dadosIniciais();
  d.lojas.ciranda ||= dadosIniciais().lojas.ciranda; // quem já abriu o protótipo também ganha a loja de roupa e calçado
  return completar(d);
}
let BD = carregar();
function salvar() { try { localStorage.setItem(CHAVE, JSON.stringify(BD)); } catch (e) {} }
const loja = () => BD.lojas[BD.atual];
const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

const reais = c => (c / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const centavos = t => { const s = String(t).trim().replace(/[R$\s]/g, ''); const n = Number(s.includes(',') ? s.replace(/\./g, '').replace(',', '.') : s); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
const inteiro = (t, min = 0) => Math.max(min, Math.floor(Number(t)) || 0);
const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ehHoje = iso => new Date(iso).toDateString() === new Date().toDateString();
const hora = iso => new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
const corHex = c => CORES[c] || '#9aa0a6';
const acharProd = pid => loja().produtos.find(p => p.id === pid);
const acharForn = id => loja().fornecedores.find(f => f.id === id);
const total = p => Object.values(p.estoque).reduce((a, b) => a + b, 0);
const pecas = n => n + (n === 1 ? ' peça' : ' peças');

// (81) 98888-7777 no celular e (81) 3888-7777 no fixo. Tira o +55 e o zero da frente.
function formatarFone(v) {
  let d = String(v || '').replace(/\D/g, '').replace(/^0+/, '');
  if (d.length > 11 && d.startsWith('55')) d = d.slice(2).replace(/^0+/, '');
  d = d.slice(0, 11);
  if (d.length < 3) return d && '(' + d;
  const corte = d.length > 10 ? 7 : 6;
  return `(${d.slice(0, 2)}) ${d.slice(2, corte)}${d.length > 6 ? '-' + d.slice(corte) : ''}`;
}
// Formata enquanto digita, sem tirar o cursor do lugar.
function digitarFone(c, tipo) {
  const digitando = /^insert(Composition)?Text$/.test(tipo || '');
  let v = c.value;
  // Quem digita +55 termina de escrever antes; quem digita o DDD 55 não perde o DDD.
  if (digitando && v.trim().startsWith('+') && v.replace(/\D/g, '').length < 13) return;
  if (digitando && !v.trim().startsWith('+')) v = v.replace(/\D/g, '').replace(/^0+/, '').slice(0, 11);
  const fim = c.selectionStart === c.value.length;
  let faltam = c.value.slice(0, c.selectionStart).replace(/\D/g, '').length;
  const novo = formatarFone(v);
  if (novo === c.value) return;
  c.value = novo;
  let pos = 0;
  while (faltam > 0 && pos < novo.length) if (/\d/.test(novo[pos++])) faltam--;
  if (document.activeElement === c) c.setSelectionRange(fim ? novo.length : pos, fim ? novo.length : pos);
}

// Sem número cadastrado, o WhatsApp abre para a pessoa escolher o contato.
function linkWhats(fone, texto) {
  let n = String(fone || '').replace(/\D/g, '');
  if (n && n.length <= 11) n = '55' + n;
  return 'https://wa.me/' + n + '?text=' + encodeURIComponent(texto);
}

// Preço de atacado vale quando a soma de peças chega ao mínimo da loja.
function precificar(itens) {
  const qtd = itens.reduce((a, i) => a + i.qtd, 0);
  const atacado = qtd > 0 && qtd >= loja().minAtacado;
  const lista = itens.map(i => { const p = acharProd(i.pid); return { ...i, nome: p.nome, unit: atacado ? p.atacado : p.varejo }; });
  return { qtd, atacado, itens: lista, total: lista.reduce((a, i) => a + i.unit * i.qtd, 0) };
}

// Reserva: a peça sai da vitrine mas continua no estoque até vender. Vencida, deixa de contar sozinha.
const MIN_PAGAMENTO = 15;
const ativa = r => r.expira === null || r.expira > Date.now();
const reservaDe = id => loja().reservas.find(r => r.id === id && ativa(r));
const reservado = (pid, cor, tam, ignorar) => loja().reservas.filter(r => ativa(r) && r.id !== ignorar).flatMap(r => r.itens).filter(i => i.pid === pid && i.cor === cor && i.tam === tam).reduce((a, i) => a + i.qtd, 0);
const disponivel = (pid, cor, tam, ignorar) => { const p = acharProd(pid); return p ? Math.max(0, (p.estoque[cor + '|' + tam] || 0) - reservado(pid, cor, tam, ignorar)) : 0; };
const totalDisponivel = (p, ignorar) => p.cores.reduce((a, c) => a + p.tams.reduce((b, t) => b + disponivel(p.id, c, t, ignorar), 0), 0);
const corLivre = (p, ignorar) => p.cores.find(c => p.tams.some(t => disponivel(p.id, c, t, ignorar) > 0)) || p.cores[0];

// Peças que ficaram com o cliente, por produto.
function vendidasPor(desde = 0) {
  const n = {};
  loja().vendas.filter(v => !v.cancelada && new Date(v.em) >= desde).flatMap(v => v.itens).forEach(i => { n[i.pid] = (n[i.pid] || 0) + ficou(i); });
  return n;
}
// Capa da vitrine: a peça que a loja escolheu; sem ela, a mais vendida em 30 dias; sem vendas, a mais nova. Sempre visível e com peça livre.
function destaqueDaLoja(ignorar) {
  const aptas = loja().produtos.filter(p => p.visivel && totalDisponivel(p, ignorar) > 0), escolhida = aptas.find(p => p.id === loja().destaque);
  if (escolhida) return { p: escolhida, motivo: 'escolhida por você' };
  const n = vendidasPor(Date.now() - 30 * 864e5), p = aptas.sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0))[0];
  return p ? { p, motivo: n[p.id] ? 'a mais vendida em 30 dias' : 'a mais nova com estoque' } : null;
}
const semEstoque = (itens, ignorar) => itens.find(i => disponivel(i.pid, i.cor, i.tam, ignorar) < i.qtd);
function liberar(id) { loja().reservas = loja().reservas.filter(r => r.id !== id && ativa(r)); salvar(); }
function reservar(id, itens, minutos) {
  liberar(id);
  loja().reservas.push({ id, itens: itens.map(({ pid, cor, tam, qtd }) => ({ pid, cor, tam, qtd })), expira: minutos === null ? null : Date.now() + minutos * 60000 });
  salvar();
}
const faltaTempo = r => { const s = Math.max(0, Math.ceil((r.expira - Date.now()) / 1000)); return s >= 3600 ? Math.ceil(s / 3600) + ' h' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

function adicionar(carrinho, pid, cor, tam) {
  const tem = disponivel(pid, cor, tam);
  const i = carrinho.find(x => x.pid === pid && x.cor === cor && x.tam === tam);
  if ((i ? i.qtd : 0) >= tem) return false;
  if (i) i.qtd++; else carrinho.push({ pid, cor, tam, qtd: 1 });
  return true;
}

// Devolve uma mensagem de erro, ou null se vendeu.
function vender(itens, forma, origem, precos, pedidoId) {
  const f = semEstoque(itens, pedidoId);
  if (f) { const p = acharProd(f.pid), n = disponivel(f.pid, f.cor, f.tam, pedidoId); return `Só tem ${n} de ${p ? p.nome : 'produto removido'} ${f.cor} ${f.tam} (o resto pode estar reservado).`; }
  const c = precos || precificar(itens);
  c.itens.forEach(i => { acharProd(i.pid).estoque[i.cor + '|' + i.tam] -= i.qtd; });
  loja().vendas.push({ id: novoId(), em: new Date().toISOString(), forma, origem, tipo: c.atacado ? 'atacado' : 'varejo', total: c.total, itens: c.itens.map(i => ({ ...i, custo: acharProd(i.pid).custo })), pedidoId });
  liberar(pedidoId);
  return null;
}

// Peças no mínimo ou abaixo, por fornecedor. O que já foi pedido não aparece de novo.
function faltando() {
  const pedido = new Set(loja().compras.filter(c => !c.chegou).flatMap(c => c.itens.filter(aChegar).map(i => i.pid + '|' + i.cor + '|' + i.tam)));
  const porForn = {};
  loja().produtos.forEach(p => Object.entries(p.estoque).forEach(([v, q]) => {
    const [cor, tam] = v.split('|'), chave = p.id + '|' + v;
    if (q >= p.minimo || pedido.has(chave)) return;
    (porForn[acharForn(p.fornecedorId) ? p.fornecedorId : ''] ||= []).push({ chave, pid: p.id, nome: p.nome, cor, tam, tem: q, minimo: p.minimo, sugestao: p.minimo * 2 - q });
  }));
  return porForn;
}

function mensagemFornecedor(forn, itens) {
  const porProd = {};
  itens.forEach(i => (porProd[i.nome] ||= []).push(`${i.cor} ${i.tam} (${i.qtd})`));
  const lista = Object.entries(porProd).map(([n, v]) => `• ${n}: ${v.join(', ')}`).join('\n');
  const troca = { '{fornecedor}': forn.nome, '{loja}': loja().nome, '{pecas}': lista };
  return loja().modeloMsg.replace(/\{fornecedor\}|\{loja\}|\{pecas\}/g, m => troca[m]);
}

// Pix copia e cola no padrão BR Code. A chave termina em .invalid de propósito: não dá para pagar de verdade.
function pixCopiaECola(valor, txid) {
  const campo = (id, v) => id + String(v.length).padStart(2, '0') + v;
  const limpo = (t, n) => t.normalize('NFD').replace(/[^\x20-\x7e]/g, '').slice(0, n).trim() || 'LOJA';
  const base = campo('00', '01') + campo('26', campo('00', 'br.gov.bcb.pix') + campo('01', 'demonstracao@exemplo.invalid')) + campo('52', '0000') + campo('53', '986')
    + campo('54', (valor / 100).toFixed(2)) + campo('58', 'BR') + campo('59', limpo(loja().nome, 25)) + campo('60', 'CARUARU') + campo('62', campo('05', txid.replace(/[^a-z0-9]/gi, '').slice(0, 25))) + '6304';
  let crc = 0xffff;
  for (const ch of base) { crc ^= ch.charCodeAt(0) << 8; for (let i = 0; i < 8; i++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff; }
  return base + crc.toString(16).toUpperCase().padStart(4, '0');
}

// Entrada da mercadoria, inteira ou em partes. `chegou` e `custos` seguem a ordem dos itens.
const aChegar = i => Math.max(0, i.qtd - (i.rec || 0));
function receber(compra, chegou, custos, restoVem) {
  compra.itens.forEach((i, n) => {
    const q = chegou[n]; if (!q) return;
    const p = acharProd(i.pid), k = i.cor + '|' + i.tam;
    if (p) { p.estoque[k] = (p.estoque[k] || 0) + q; if (custos[n]) p.custo = custos[n]; }
    i.rec = (i.rec || 0) + q;
    if (custos[n]) { i.custo = custos[n]; compra.valor = (compra.valor || 0) + q * custos[n]; } else compra.semCusto = true;
  });
  if (!restoVem || !compra.itens.some(aChegar)) compra.chegou = new Date().toISOString();
}
// Lucro das peças: preço vendido menos o custo na hora da venda. Não desconta as despesas da loja.
function lucro(vendas) {
  const itens = vendas.flatMap(v => v.itens).map(i => ({ ...i, qtd: ficou(i) }));
  return { valor: itens.reduce((a, i) => a + (i.custo ? (i.unit - i.custo) * i.qtd : 0), 0), sem: itens.reduce((a, i) => a + (i.custo ? 0 : i.qtd), 0) };
}
// Pedido pago que não vai ser entregue, inteiro ou em parte. O dinheiro que entrou continua como
// entrada; o que volta ao cliente vira devolução pendente e só vira saída quando o lojista devolve.
const ficou = i => i.qtd - (i.dev || 0);
const faltaDevolver = d => d.valor - loja().saidas.filter(s => s.devId === d.id && !s.cancelada).reduce((a, s) => a + s.valor, 0);
function planoResolver(p, d) {
  const qs = p.itens.map((i, n) => Math.min(i.qtd, inteiro(d['q' + n]))), n = qs.reduce((a, q) => a + q, 0);
  const tudo = p.itens.every((i, k) => qs[k] === i.qtd), velho = qs.reduce((a, q, k) => a + q * p.itens[k].unit, 0);
  const troca = d.acao === 'trocar', [pid, cor, tam] = (troca && d.novo || '').split('|'), np = pid && acharProd(pid);
  const preco = np ? (p.atacado ? np.atacado : np.varejo) : 0, dif = np ? preco * n - velho : 0, paga = dif > 0 && d.dif === 'cliente';
  return { qs, n, tudo, velho, troca, np, pid, cor, tam, preco, dif, paga, devolver: troca ? Math.max(0, -dif) : tudo ? p.total : velho };
}
// Devolve uma mensagem de erro, ou null se resolveu.
function resolver(p, d) {
  const l = loja(), x = planoResolver(p, d);
  const ficam = p.itens.map((i, k) => ({ ...i, qtd: i.qtd - x.qs[k] })).filter(i => i.qtd);
  if (!x.n && !p.problema) return 'Coloque quantas peças não vão';
  if (x.n && !d.motivo) return 'Escolha o motivo';
  const motivo = (d.motivo || '') + (d.detalhe.trim() ? ', ' + d.detalhe.trim() : '');
  if (d.motivo === 'Outro' && !d.detalhe.trim()) return 'Escreva o motivo no detalhe';
  if (x.n && !p.problema && !d.pecas) return 'Diga se as peças voltam para o estoque';
  if (x.n && !d.acao) return 'Escolha devolver ou trocar';
  if (x.troca && x.n) {
    if (!x.np) return 'Escolha a peça nova';
    if (disponivel(x.pid, x.cor, x.tam) < x.n) return `Só tem ${disponivel(x.pid, x.cor, x.tam)} dessa peça para trocar`;
    if (x.dif > 0 && !d.dif) return 'Diga quem cobre a diferença';
    if (x.paga && !d.forma) return 'Escolha como o cliente pagou a diferença';
  }
  const nova = x.troca && x.n ? { pid: x.pid, nome: x.np.nome, cor: x.cor, tam: x.tam, qtd: x.n, unit: x.dif > 0 && !x.paga ? Math.round(x.velho / x.n) : x.preco } : null;
  const finais = nova ? [...ficam, nova] : ficam, saem = p.itens.map((i, k) => ({ ...i, qtd: x.qs[k] })).filter(i => i.qtd);
  let v = l.vendas.find(y => y.pedidoId === p.id && !y.diferenca);
  if (p.problema) {
    if (finais.length) { const erro = vender(finais, p.forma, 'vitrine', { ...p, itens: finais }, p.id); if (erro) return erro; v = l.vendas.at(-1); }
    else { v = { id: novoId(), em: new Date().toISOString(), forma: p.forma, origem: 'vitrine', tipo: 'varejo', total: p.total, itens: [], pedidoId: p.id, nota: `Pagamento do pedido ${p.numero}` }; l.vendas.push(v); }
    v.travada = !!x.n; p.problema = false;
  } else {
    saem.forEach(s => {
      if (d.pecas === 'voltam') { const q = acharProd(s.pid), k = s.cor + '|' + s.tam; if (q) q.estoque[k] = (q.estoque[k] || 0) + s.qtd; }
      let resta = s.qtd;
      v?.itens.filter(i => i.pid === s.pid && i.cor === s.cor && i.tam === s.tam && i.unit === s.unit).forEach(i => { const q = Math.min(resta, ficou(i)); i.dev = (i.dev || 0) + q; resta -= q; });
    });
    if (nova) { acharProd(nova.pid).estoque[nova.cor + '|' + nova.tam] -= nova.qtd; v?.itens.push({ ...nova, custo: x.np.custo }); }
    if (v) v.travada = true;
  }
  if (x.paga) l.vendas.push({ id: novoId(), em: new Date().toISOString(), forma: d.forma, origem: 'troca', tipo: 'varejo', total: x.dif, itens: [], pedidoId: p.id, diferenca: true, travada: true, nota: `Diferença da troca, pedido ${p.numero}` });
  const txt = a => a.map(i => `${i.qtd}x ${i.nome} ${i.cor} ${i.tam}`).join(', ');
  if (x.n && x.devolver) l.devolucoes.push({ id: novoId(), em: new Date().toISOString(), numero: p.numero, cliente: p.cliente, fone: p.fone, forma: p.forma, valor: x.devolver, motivo, itens: txt(saem), por: nova ? txt([nova]) : '' });
  if (nova) (p.trocas ||= []).push(`${txt(saem)} por ${txt([nova])}`);
  p.total += x.paga ? x.dif : -(x.n ? x.devolver : 0); p.itens = finais;
  if (!finais.length) l.pedidos = l.pedidos.filter(y => y.id !== p.id);
  return null;
}
const dia = iso => new Date(iso).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
const reaisCampo = c => c ? (c / 100).toFixed(2).replace('.', ',') : '';

function avisar(texto) {
  let t = document.getElementById('aviso');
  if (!t) { t = document.createElement('div'); t.id = 'aviso'; t.setAttribute('role', 'status'); document.body.append(t); }
  t.textContent = texto; t.classList.add('ver');
  clearTimeout(avisar.t); avisar.t = setTimeout(() => t.classList.remove('ver'), 2800);
}

function aplicarTema() {
  const cor = /^#[0-9a-f]{6}$/i.test(loja().cor) ? loja().cor : '#333333', raiz = document.documentElement;
  const [r, g, b] = [1, 3, 5].map(i => parseInt(cor.slice(i, i + 2), 16) / 255).map(v => v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  raiz.style.setProperty('--loja', cor); raiz.style.setProperty('--sobre', 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? '#111' : '#fff');
  raiz.dataset.estilo = loja().estilo;
}
// Deixa `velho` igual a `novo` aproveitando os elementos que já existem.
function igualar(velho, novo) {
  for (const { name } of [...velho.attributes]) if (!novo.hasAttribute(name)) velho.removeAttribute(name);
  for (const { name, value } of novo.attributes) if (velho.getAttribute(name) !== value) velho.setAttribute(name, value);
  const a = [...velho.childNodes], b = [...novo.childNodes];
  b.forEach((n, i) => {
    const v = a[i];
    if (!v) velho.append(n);
    else if (v.nodeName !== n.nodeName) v.replaceWith(n);
    else if (v.nodeType !== 1) { if (v.data !== n.data) v.data = n.data; }
    else igualar(v, n);
  });
  a.slice(b.length).forEach(v => v.remove());
}
// Troca o conteúdo sem perder o foco nem a rolagem da gaveta.
function pintar(html) {
  const app = document.getElementById('app'), f = document.activeElement, rol = app.querySelector('.gaveta')?.scrollTop || 0;
  const chave = f && app.contains(f) && (Object.keys(f.dataset).length || f.id) ? (f.id ? '#' + CSS.escape(f.id) : Object.entries(f.dataset).map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('')) : null;
  const novo = document.createElement('div'); novo.innerHTML = html;
  const menu = app.querySelector('.menu'), topo = app.querySelector('.topo'), menuNovo = novo.querySelector('.menu'), topoNovo = novo.querySelector('.topo');
  if (menu && topo && menuNovo && topoNovo) {
    // No painel, menu e abas ficam na página e só mudam o que precisa: recriar o botão tocado faz ele piscar.
    const main = topo.parentNode, mainNovo = topoNovo.parentNode;
    igualar(menu, menuNovo); igualar(topo, topoNovo); topoNovo.remove();
    while (topo.nextSibling) topo.nextSibling.remove();
    main.append(...mainNovo.childNodes);
    for (const c of ['.faixa', '.topo-loja']) app.querySelector(c).replaceWith(novo.querySelector(c));
  } else app.replaceChildren(...novo.childNodes);
  const g = app.querySelector('.gaveta'); if (g) g.scrollTop = rol;
  if (chave) [...app.querySelectorAll(chave)].find(e => e.getClientRects().length)?.focus({ preventScroll: true });
}
const faixa = outra => `<div class="faixa"><span>Demonstração com dados fictícios</span><span class="faixa-acoes"><select data-loja aria-label="Trocar loja de exemplo">${Object.entries(BD.lojas).map(([k, l]) => `<option value="${k}" ${k === BD.atual ? 'selected' : ''}>${esc(l.nome)}</option>`).join('')}</select>${outra}</span></div>`;
document.addEventListener('change', e => { if (e.target.matches('[data-loja]')) { BD.atual = e.target.value; salvar(); reiniciar(); } });
let reiniciar = () => location.reload();

// Confirmação dentro da página: o primeiro toque pergunta, o segundo confirma.
function confirmou(b) {
  if (b.dataset.certeza) return true;
  const antes = b.textContent; b.dataset.certeza = '1'; b.textContent = 'Toque de novo para confirmar';
  setTimeout(() => { if (b.isConnected) { b.textContent = antes; delete b.dataset.certeza; } }, 4000);
  return false;
}
window.addEventListener('storage', e => { if (e.key === CHAVE) { BD = carregar(); atualizar(); } });

// Redesenha quando algo muda por fora, sem apagar o que a pessoa está digitando.
let pendente = false;
document.addEventListener('input', e => { if (e.target.matches('[data-fone]')) digitarFone(e.target, e.inputType); }, true);
document.addEventListener('change', e => { if (e.target.matches('[data-fone]')) e.target.value = formatarFone(e.target.value); }, true);
document.addEventListener('input', e => e.target.closest('form')?.setAttribute('data-sujo', ''));
function atualizar() { if (document.querySelector('form[data-sujo]') || document.activeElement?.matches('input,textarea,select')) pendente = true; else { pendente = false; desenhar(); } }
const retrato = () => loja().reservas.filter(ativa).map(r => r.id + r.expira).join();
let ultimo = retrato();
setInterval(() => {
  document.querySelectorAll('[data-tempo]').forEach(e => { const r = reservaDe(e.dataset.tempo); if (r && r.expira) e.textContent = faltaTempo(r); });
  const agora = retrato(); if (agora !== ultimo || pendente) { ultimo = agora; atualizar(); }
}, 1000);
