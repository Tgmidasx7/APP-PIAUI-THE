/* Piauí Analytics X7 — versão atualizada.
   Renderização segura: DOM + textContent (sem innerHTML com dado).
   Nenhuma consulta externa na abertura; fontes oficiais só no botão. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const events = [];
function logEvent(msg) {
  events.unshift({ t: new Date(), msg });
  const ul = $('#terminalList');
  if (!ul) return;
  ul.textContent = '';
  events.slice(0, 30).forEach(e => {
    const li = document.createElement('li');
    li.textContent = `${e.t.toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza' })} — ${e.msg}`;
    ul.appendChild(li);
  });
}
function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function link(href, text) {
  const a = el('a', null, text);
  a.href = href; a.target = '_blank'; a.rel = 'noopener noreferrer';
  return a;
}

const AREAS = [
  { id: 'situacao', name: 'Sala de Situação', sub: 'agora · alertas · KPIs', desc: 'Visão do governador e da equipe: indicadores mestres, alertas oficiais e frescor real de cada fonte.', subs: [['agora', 'Agora'], ['alertas', 'Alertas oficiais'], ['indicadores', 'Indicadores-chave'], ['linha', 'Linha do tempo']] },
  { id: 'mapa', name: 'Território e Mapa', sub: 'Teresina realista · 3D/HUD', desc: 'Mapa urbano completo de Teresina até o nível da rua, pontos públicos verificados e camadas do território. Base OpenStreetMap via OpenFreeMap nesta demonstração.', subs: [['mapa', 'Mapa de Teresina'], ['geografia', 'Geografia'], ['clima', 'Clima e rios'], ['infra', 'Infraestrutura']] },
  { id: 'populacao', name: 'População e Sociedade', sub: 'demografia · IDH · municípios', desc: 'Quem vive no Piauí e em Teresina, com censo separado de estimativa e desigualdade visível.', subs: [['demografia', 'Demografia'], ['desenvolvimento', 'Desenvolvimento humano'], ['municipios', 'Municípios e territórios']] },
  { id: 'economia', name: 'Economia e Fiscal', sub: 'PIB · LRF · emprego · energia', desc: 'Economia e contas públicas com defasagem declarada: dado anual não vira “tempo real”.', subs: [['pib', 'PIB e setores'], ['fiscal', 'Fiscal e LRF'], ['emprego', 'Emprego e empresas'], ['energia', 'Agro e energia']] },
  { id: 'educacao', name: 'Educação', sub: 'IDEB · redes · tempo integral', desc: 'Resultado e rede escolar a partir do INEP, com recorte e período sempre visíveis.', subs: [['ideb', 'IDEB'], ['redes', 'Redes de ensino'], ['integral', 'Tempo integral']] },
  { id: 'seguranca', name: 'Segurança e Monitoramento', sub: 'demonstração honesta', desc: 'Sala de situação sem mentira: nenhum feed conectado nesta demonstração. O módulo está pronto para plugar somente feeds oficiais autorizados pelo órgão contratante.', subs: [['painel', 'Painel de monitoramento'], ['cameras', 'Câmeras autorizadas'], ['cobertura', 'Cobertura planejada'], ['governanca', 'Governança e LGPD']] },
  { id: 'estrategia', name: 'Estratégia', sub: 'SWOT · cenários rotulados', desc: 'Leitura estratégica e simulações com premissas visíveis — simulação nunca se apresenta como dado oficial.', subs: [['swot', 'SWOT'], ['cenarios', 'Cenários e simulações']] },
  { id: 'fontes', name: 'Fontes e Terminal', sub: 'proveniência · método · licenças', desc: 'A prova de cada número: órgão, período, selo, manifesto do snapshot e licenças.', subs: [['fontes', 'Fontes e frescor'], ['terminal', 'Terminal'], ['metodologia', 'Metodologia'], ['licencas', 'Licenças e créditos']] },
];
const ALIASES = { overview: 'situacao', geo: 'mapa', demo: 'populacao', 'geo-pol': 'estrategia', eco: 'economia', edu: 'educacao', idh: 'populacao', swot: 'estrategia', spia: 'seguranca', terminal: 'fontes' };

let DATA = null;
let mapStarted = false;

function sealSpan(ind) {
  const s = el('span', `seal ${ind.seal}`, ind.seal_label);
  s.title = ind.seal === 'official' ? 'Valor de fonte oficial registrada'
    : ind.seal === 'estimate' ? 'Estimativa oficial — não é censo nem medição direta'
    : 'Curadoria do painel — confirmar na fonte primária antes de uso oficial';
  return s;
}
function indicatorCard(ind) {
  const card = el('article', 'card');
  card.append(el('p', 'k', ind.label), el('p', 'v', ind.value), el('p', 'note', ind.note));
  const meta = el('div', 'meta');
  meta.append(sealSpan(ind), el('span', 'period', `Período: ${ind.period}`), link(ind.url, ind.source));
  card.append(meta);
  return card;
}
function gridOf(ids) {
  const g = el('div', 'grid');
  ids.map(id => DATA.indicators.find(i => i.id === id)).filter(Boolean)
    .forEach(ind => g.append(indicatorCard(ind)));
  return g;
}
function stateBox(title, text, sealText, sealCls = 'wait') {
  const box = el('div', 'state');
  const s = el('span', `seal ${sealCls}`, sealText);
  box.append(s, el('strong', null, title), el('span', null, text));
  return box;
}
function panel(title, ...children) {
  const p = el('section', 'panel');
  p.append(el('h3', null, title));
  children.forEach(c => p.append(typeof c === 'string' ? el('p', null, c) : c));
  return p;
}
function makeTable(headers, rows) {
  const wrap = el('div', 'table-wrap');
  const table = el('table');
  const thead = el('thead'); const trh = el('tr');
  headers.forEach(h => trh.append(el('th', null, h)));
  thead.append(trh);
  const tbody = el('tbody');
  rows.forEach(r => {
    const tr = el('tr');
    r.forEach(cell => {
      const td = el('td');
      if (cell instanceof Node) td.append(cell); else td.textContent = cell;
      tr.append(td);
    });
    tbody.append(tr);
  });
  table.append(thead, tbody); wrap.append(table);
  return wrap;
}
function barChart(title, items) {
  // items: {label, value:number, display, est:boolean}
  const p = panel(title);
  const max = Math.max(...items.map(i => i.value));
  const bars = el('div', 'bars');
  items.forEach(i => {
    const row = el('div', 'bar-row');
    const track = el('div', 'bar-track');
    const fill = el('div', `bar-fill${i.est ? ' est' : ''}`);
    fill.style.width = `${Math.max(3, (i.value / max) * 100)}%`;
    track.append(fill);
    row.append(el('span', null, i.label), track, el('strong', null, i.display));
    bars.append(row);
  });
  p.append(bars, el('p', 'small muted', 'Barra hachurada amarela = estimativa. Ausência de dado nunca é desenhada como zero.'));
  const details = el('details');
  details.append(el('summary', null, 'Ver dados em tabela'));
  details.append(makeTable(['Série', 'Valor'], items.map(i => [i.label, i.display])));
  p.append(details);
  return p;
}
function liveCard(key, label, sourceText) {
  const card = el('article', 'card');
  card.append(el('p', 'k', label));
  const v = el('p', 'v', '—'); v.dataset.live = key;
  const note = el('p', 'note', 'Aguardando consulta à fonte oficial (botão “Atualizar fontes oficiais”). Nenhum número inventado.');
  note.dataset.liveSub = key;
  const meta = el('div', 'meta');
  const seal = el('span', 'seal wait', 'AGUARDANDO CONSULTA'); seal.dataset.liveBadge = key;
  meta.append(seal, el('span', 'period', sourceText));
  card.append(v, note, meta);
  return card;
}

function buildAreas() {
  const root = $('#areas');
  AREAS.forEach(area => {
    const sec = el('section', 'area');
    sec.id = `area-${area.id}`;
    sec.setAttribute('role', 'tabpanel');
    sec.setAttribute('aria-labelledby', `tab-${area.id}`);
    const head = el('div', 'area-head');
    head.append(el('h2', null, area.name), el('p', null, area.desc));
    sec.append(head);
    const tabs = el('div', 'subtabs');
    tabs.setAttribute('role', 'tablist');
    tabs.setAttribute('aria-label', `Subabas de ${area.name}`);
    area.subs.forEach(([subId, label], i) => {
      const b = el('button', null, label);
      b.type = 'button'; b.setAttribute('role', 'tab');
      b.id = `subtab-${area.id}-${subId}`;
      b.setAttribute('aria-selected', i === 0 ? 'true' : 'false');
      b.addEventListener('click', () => go(area.id, subId));
      tabs.append(b);
      const sub = el('div', 'sub');
      sub.id = `sub-${area.id}-${subId}`;
      sub.dataset.area = area.id; sub.dataset.sub = subId;
      sec.append(sub);
    });
    sec.insertBefore(tabs, sec.children[1]);
    root.append(sec);
  });
  fillContent();
}

function subEl(area, sub) { return $(`#sub-${area}-${sub}`); }

function fillContent() {
  /* Sala de Situação */
  const agora = subEl('situacao', 'agora');
  agora.append(gridOf(['pop-ter', 'pop-pi', 'ideb', 'area']));
  const liveGrid = el('div', 'grid');
  liveGrid.style.marginTop = '14px';
  liveGrid.append(
    liveCard('selic', 'Selic (meta)', 'Banco Central · SGS 432'),
    liveCard('ipca', 'IPCA mensal — Brasil', 'Banco Central · SGS 433 · Teresina não é área do SNIPC'),
    liveCard('usd', 'Dólar comercial', 'Banco Central · SGS 1'),
    liveCard('ibge', 'Municípios do Piauí', 'IBGE Localidades · UF 22'),
  );
  agora.append(panel('Fontes oficiais ao vivo — só quando você pede',
    'A abertura desta página não consulta nenhum terceiro. Ao tocar em “Atualizar fontes oficiais”, o navegador consulta apenas APIs públicas oficiais sem chave (Banco Central e IBGE), valida faixa e data — dado futuro é rejeitado — e troca o selo para AO VIVO com horário da consulta. Se a fonte falhar, o cartão mostra o erro, sem número inventado.'),
    liveGrid);
  subEl('situacao', 'alertas').append(
    stateBox('Nenhum alerta oficial carregado nesta demonstração',
      'Avisos vigentes do INMET e boletins de rios da SEMARH-PI/ANA entram por snapshot oficial com horário. Sem snapshot conectado, esta tela não inventa alerta — vermelho é reservado a alerta oficial vigente.',
      'AGUARDANDO SNAPSHOT OFICIAL'),
    panel('Onde conferir agora', (() => {
      const p = el('p');
      p.append(link('https://alertas2.inmet.gov.br/', 'Avisos meteorológicos do INMET'), document.createTextNode(' · '),
        link('https://www.gov.br/ana/pt-br', 'Agência Nacional de Águas (ANA)'), document.createTextNode(' · '),
        link('https://www.ssp.pi.gov.br/', 'SSP-PI'));
      return p;
    })()));
  const ind = subEl('situacao', 'indicadores');
  const all = el('div', 'grid');
  DATA.indicators.forEach(i => all.append(indicatorCard(i)));
  ind.append(all);
  subEl('situacao', 'linha').append(panel('Marcos reais desta versão',
    makeTable(['Quando', 'Evento', 'Selo'], [
      ['19/12/2026', 'Pesquisa profunda concluída: 67 fontes oficiais mapeadas, P0 com 18 blocos.', 'CURADORIA'],
      ['20/12/2026', 'Versão atualizada construída em subpasta nova; originais preservadas.', 'DEMONSTRAÇÃO'],
      ['Snapshot local', `Manifesto ${DATA.manifest.snapshot_id}, gerado em ${new Date(DATA.manifest.generated_at).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })}.`, 'SNAPSHOT'],
    ])));

  /* Mapa */
  const mapa = subEl('mapa', 'mapa');
  const shell = el('div', 'map-shell');
  const hud = el('div', 'map-hud');
  hud.append(el('span', 'map-tag', 'TERESINA · MAPA URBANO REALISTA'),
    el('span', 'map-tag amber', 'DEMONSTRAÇÃO — base OpenStreetMap/OpenFreeMap'));
  const mapDiv = el('div'); mapDiv.id = 'map';
  mapDiv.setAttribute('role', 'application');
  mapDiv.setAttribute('aria-label', 'Mapa interativo de Teresina. Use a lista de pontos ao lado como alternativa acessível.');
  shell.append(hud, mapDiv);
  const controls = el('div', 'map-controls');
  controls.id = 'mapControls';
  const layout = el('div', 'map-layout');
  const left = el('div'); left.append(shell, controls,
    el('p', 'small muted', 'Atribuição: © colaboradores do OpenStreetMap (ODbL), tiles OpenFreeMap, renderização MapLibre GL JS (BSD-3). Na implantação contratada, a base passa a ser auto-hospedada pelo órgão (PMTiles), sem terceiro vendo a área consultada.'));
  const right = el('div');
  const poiPanel = panel('Pontos públicos verificados');
  const poiList = el('ul', 'poi-list'); poiList.id = 'poiList';
  poiPanel.append(el('p', 'small muted', 'Lista equivalente ao mapa, com fonte por ponto. Toque para voar até o local.'), poiList);
  const poiDetail = panel('Detalhe do ponto'); poiDetail.id = 'poiDetail';
  poiDetail.append(el('p', 'muted', 'Selecione um ponto no mapa ou na lista.'));
  right.append(poiPanel, poiDetail);
  layout.append(left, right);
  mapa.append(layout);
  DATA.pois.forEach((poi, i) => {
    const li = el('li');
    const b = el('button', null, poi.name);
    b.type = 'button'; b.dataset.poi = String(i);
    b.append(el('small', null, `${poi.cat} · ${poi.lat.toFixed(4)}, ${poi.lon.toFixed(4)}`));
    b.addEventListener('click', () => selectPoi(i, true));
    li.append(b); poiList.append(li);
  });

  subEl('mapa', 'geografia').append(gridOf(['area', 'urbanizacao']),
    panel('12 Territórios de Desenvolvimento',
      makeTable(['Código', 'Território', 'Polo', 'Municípios'],
        DATA.territories.map(t => [t[0], t[1], t[2], String(t[3])])),
      el('p', 'small muted', 'Composição registrada no painel a partir da regionalização estadual; conferir contra a lei vigente e a malha oficial do IBGE no snapshot. Soma: 224 municípios.')));
  subEl('mapa', 'clima').append(
    stateBox('Clima e rios aguardando snapshot oficial',
      'Avisos do INMET e cotas dos rios Parnaíba e Poti (SEMARH-PI/ANA/SGB) entram com horário de coleta e separação entre observado e previsto. Previsão de modelo comercial não substitui alerta oficial.',
      'AGUARDANDO SNAPSHOT OFICIAL'),
    panel('Fontes oficiais desta subaba', (() => {
      const p = el('p');
      p.append(link('https://portal.inmet.gov.br/', 'INMET'), document.createTextNode(' · '),
        link('https://alertas2.inmet.gov.br/', 'Avisos INMET'), document.createTextNode(' · '),
        link('https://www.gov.br/ana/pt-br', 'ANA — rios e hidrologia'));
      return p;
    })()));
  subEl('mapa', 'infra').append(panel('Infraestrutura com fonte',
    makeTable(['Equipamento / eixo', 'Situação nesta versão', 'Fonte a conectar'], [
      ['Aeroporto Senador Petrônio Portella (THE)', 'Ponto verificado no mapa', 'ANAC — movimento mensal'],
      ['Pontes sobre Parnaíba e Poti', 'Pontos verificados no mapa', 'DNIT/SNV — rodovias federais'],
      ['Energia renovável e continuidade', 'Indicador em Economia e Fiscal (curadoria)', 'ANEEL — MMGD e DEC/FEC por conjunto'],
      ['Conectividade', 'Aguardando snapshot', 'ANATEL — acessos e cobertura'],
    ])));

  /* População */
  subEl('populacao', 'demografia').append(gridOf(['pop-ter', 'pop-pi', 'urbanizacao']),
    barChart('População: censo × estimativa (não misturar sem rótulo)', [
      { label: 'Piauí — Censo 2022', value: 3271199, display: '3.271.199' },
      { label: 'Piauí — estimativa 2025', value: 3384547, display: '3.384.547', est: true },
      { label: 'Teresina — Censo 2022', value: 866300, display: '866.300' },
      { label: 'Teresina — estimativa 2025', value: 905692, display: '905.692', est: true },
    ]));
  subEl('populacao', 'desenvolvimento').append(gridOf(['idh', 'gini']),
    panel('Leitura honesta', 'IDH e Gini vêm de séries e anos diferentes: a tela mostra período e fonte em cada cartão e não cria ranking sem ajuste de série. IDHM municipal detalhado é camada histórica do Atlas (PNUD/IPEA/FJP), a conectar por snapshot.'));
  subEl('populacao', 'municipios').append(panel('224 municípios, 12 territórios',
    makeTable(['Território', 'Polo', 'Municípios'], DATA.territories.map(t => [t[1], t[2], String(t[3])])),
    stateBox('Comparador municipal aguardando snapshot IBGE',
      'A tabela ordenável dos 224 municípios entra do IBGE Localidades/SIDRA com código, população e período por linha. Sem snapshot, nenhum município é inventado.',
      'AGUARDANDO SNAPSHOT OFICIAL')));

  /* Economia */
  subEl('economia', 'pib').append(gridOf(['pib', 'pib-pc']),
    panel('Defasagem declarada', 'PIB municipal e Contas Regionais são anuais e defasados por natureza. O selo CURADORIA indica valor registrado no painel a confirmar na série vigente do IBGE antes de qualquer proposta ao órgão.'));
  subEl('economia', 'fiscal').append(gridOf(['dcl', 'pessoal']),
    panel('Limites da LRF em texto', 'Dívida consolidada líquida: teto de 200% da RCL para estados. Despesa com pessoal do Executivo: limite de 49% da RCL, alerta em 44,10%. Os valores acima são curadoria a confirmar no RREO/RGF vigente do SICONFI, incluindo retificações e não-entregas.'));
  subEl('economia', 'emprego').append(gridOf(['emprego']),
    stateBox('Série mensal do Caged aguardando snapshot',
      'Saldo e estoque por município e setor entram do Novo Caged/MTE com mês de referência e revisão declarada.',
      'AGUARDANDO SNAPSHOT OFICIAL'));
  subEl('economia', 'energia').append(gridOf(['energia']),
    panel('Conjuntos ANEEL, sem confundir', 'MMGD (geração distribuída) e DEC/FEC (continuidade por conjunto) são os conjuntos de dados abertos do P0. Rede elétrica detalhada (SIGEL) fica fora até confirmação de licença.'));

  /* Educação */
  subEl('educacao', 'ideb').append(gridOf(['ideb', 'matriculas']));
  subEl('educacao', 'redes').append(stateBox('Redes estadual e municipal aguardando snapshot INEP',
    'Matrículas, escolas e docentes por rede entram do Censo Escolar com ano e recorte explícitos. Siglas expandidas na primeira ocorrência.',
    'AGUARDANDO SNAPSHOT OFICIAL'));
  subEl('educacao', 'integral').append(stateBox('Tempo integral aguardando snapshot INEP',
    'Matrículas em tempo integral com a definição oficial do Censo Escolar ao lado do número — definição muda o número.',
    'AGUARDANDO SNAPSHOT OFICIAL'));

  /* Segurança */
  const painel = subEl('seguranca', 'painel');
  const banner = el('div', 'demo-banner', 'DEMONSTRAÇÃO — sem feed oficial conectado. Nenhuma imagem ao vivo, nenhuma câmera operante simulada.');
  painel.append(banner, gridOf(['seguranca']));
  const camGrid = el('div', 'cam-grid'); camGrid.style.marginTop = '14px';
  DATA.pois.slice(0, 6).forEach(poi => {
    const card = el('article', 'cam-card');
    const view = el('div', 'cam-view');
    view.append(schematicSvg());
    const tag = el('span', 'seal demo tag', 'DEMONSTRAÇÃO');
    view.append(tag);
    const body = el('div', 'cam-body');
    body.append(el('h4', null, poi.name),
      el('p', 'note muted', 'Ponto público de referência para cobertura planejada. Sem vídeo, sem áudio, sem identificação de pessoas.'),
      el('p', 'period', 'Estado: AGUARDANDO AUTORIZAÇÃO DO ÓRGÃO'));
    card.append(view, body);
    camGrid.append(card);
  });
  painel.append(camGrid,
    panel('O que esta tela é — e o que ela não é',
      'É a sala de situação pronta para receber, sob contrato e autorização formal, os feeds que o órgão já opera (SPiA/CICC da SSP-PI, CCO da STRANS). Não é um sistema de câmeras paralelo, não acessa câmera privada exposta e não simula vigilância: sem REC, sem biometria, sem leitura de placa, sem “ameaça” inventada.'));
  subEl('seguranca', 'cameras').append(
    stateBox('Nenhuma câmera autorizada conectada',
      'Quando houver contrato, cada câmera entra por perfil de acesso, com marca d’água de sessão, trilha de auditoria de quem viu o quê e retenção definida pelo órgão controlador. Credencial e endereço interno nunca chegam ao navegador.',
      'AGUARDANDO AUTORIZAÇÃO DO ÓRGÃO', 'demo'),
    panel('Arquitetura pronta para plugar (resumo)',
      makeTable(['Camada', 'Como funciona'], [
        ['Rede do órgão', 'Câmeras em rede segregada; ONVIF/RTSP somente internamente.'],
        ['Gateway de ingestão', 'Máscaras de privacidade na origem; HLS para grade, WebRTC só se baixa latência for requisito medido.'],
        ['Proxy de mídia autenticado', 'SSO do órgão + MFA, permissão por grupo de câmeras, URLs assinadas de minutos, sem download por padrão.'],
        ['HUD', 'Recebe só o stream autorizado do perfil; áudio desligado por padrão; PTZ é permissão separada e registrada.'],
      ])));
  const cob = subEl('seguranca', 'cobertura');
  cob.append(el('div', 'demo-banner', 'PROPOSTA — não é cobertura existente. Pontos públicos de referência, sem identificar pessoas.'),
    panel('Pontos propostos a validar com o órgão',
      makeTable(['Ponto público', 'Categoria', 'Estado'], DATA.pois.map(p => [p.name, p.cat, 'proposto → validar → autorizar → conectar']))));
  subEl('seguranca', 'governanca').append(panel('Governança, perfis e LGPD',
    makeTable(['Perfil', 'Acesso proposto'], [
      ['Governador e gabinete', 'Painéis e mapa; vídeo somente se autorizado pelo controlador.'],
      ['Equipe de sala de situação', 'Indicadores, alertas oficiais e pontos autorizados.'],
      ['Operador de segurança do órgão', 'Feeds autorizados do seu grupo, com auditoria.'],
      ['Auditor (somente leitura)', 'Trilha de auditoria e manifestos de proveniência.'],
      ['Suporte da startup', 'Sem imagem, sem dado pessoal; acesso técnico registrado.'],
    ]),
    el('p', null, 'Órgão contratante é o controlador dos dados; a empresa opera sob instrução documentada. RIPD antes de câmeras ou backend com usuários, retenção definida pelo controlador e descarte comprovável. Esta demonstração pública não coleta dado pessoal.'),
    panel('Checklist do que o órgão fornece para conectar',
      checkList(['Autorização formal e inventário oficial de câmeras/grupos',
        'Rede segregada e gateway no perímetro do órgão',
        'SSO/MFA e responsáveis por perfil de acesso',
        'Base legal, RIPD e encarregado (LGPD)',
        'Política de retenção, auditoria e resposta a incidente']))));

  /* Estratégia */
  subEl('estrategia', 'swot').append(panel('SWOT com evidência ligada',
    makeTable(['Quadrante', 'Leitura', 'Evidência nesta tela'], [
      ['Forças', 'Capital concentradora de serviços, saúde e educação; IDEB forte no ciclo divulgado.', 'População e Educação'],
      ['Fraquezas', 'Desigualdade elevada e dependência de transferências; séries fiscais a confirmar.', 'Gini e Fiscal e LRF'],
      ['Oportunidades', 'Energia renovável, logística do MATOPIBA e integração de dados oficiais.', 'Energia e Mapa'],
      ['Ameaças', 'Clima extremo, rios em cheia e promessa sem fonte destruindo credibilidade.', 'Clima e rios; Fontes'],
    ])));
  const cen = subEl('estrategia', 'cenarios');
  const simPanel = panel('Simulador simples e rotulado');
  simPanel.append(el('span', 'seal estimate', 'SIMULAÇÃO — premissas visíveis'),
    el('p', null, 'Projeção aritmética de população a partir da estimativa IBGE 2025 de Teresina (905.692 hab.). Não é previsão oficial: mude a taxa e veja a sensibilidade.'));
  const form = el('div', 'chiprow');
  const rateLabel = el('label', null, 'Taxa anual (%): ');
  const rate = document.createElement('input');
  rate.type = 'number'; rate.step = '0.1'; rate.min = '-2'; rate.max = '5'; rate.value = '0.8';
  rate.setAttribute('aria-label', 'Taxa anual de crescimento em porcentagem');
  rateLabel.append(rate);
  const yearsLabel = el('label', null, 'Anos: ');
  const years = document.createElement('input');
  years.type = 'number'; years.min = '1'; years.max = '20'; years.value = '10';
  years.setAttribute('aria-label', 'Horizonte em anos');
  yearsLabel.append(years);
  const out = el('p', 'v'); out.style.fontFamily = 'var(--display)';
  const calc = () => {
    const r = Number(rate.value) / 100, y = Number(years.value);
    if (!Number.isFinite(r) || !Number.isFinite(y)) { out.textContent = '—'; return; }
    const v = Math.round(905692 * Math.pow(1 + r, y));
    out.textContent = `${v.toLocaleString('pt-BR')} hab. em ${2025 + y} (simulação)`;
  };
  rate.addEventListener('input', calc); years.addEventListener('input', calc); calc();
  form.append(rateLabel, yearsLabel);
  simPanel.append(form, out);
  cen.append(simPanel);

  /* Fontes */
  subEl('fontes', 'fontes').append(panel('Manifesto do snapshot local',
    makeTable(['Campo', 'Valor'], [
      ['Snapshot', DATA.manifest.snapshot_id],
      ['Gerado em', new Date(DATA.manifest.generated_at).toLocaleString('pt-BR', { timeZone: 'America/Fortaleza' })],
      ['Modo', 'Demonstração pública — sem login, sem rastreador, sem dado pessoal'],
      ['Regra', 'Dado futuro ou fora de faixa é rejeitado; falha de fonte vira erro visível, nunca número inventado.'],
    ])),
    panel('Indicadores e suas fontes',
      makeTable(['Indicador', 'Período', 'Selo', 'Fonte'],
        DATA.indicators.map(i => [i.label, i.period, i.seal_label, link(i.url, i.source)]))));
  const term = subEl('fontes', 'terminal');
  const ul = el('ul', 'check'); ul.id = 'terminalList';
  term.append(panel('Eventos reais desta sessão', el('p', 'small muted', 'Só o que aconteceu de verdade neste aparelho: módulos carregados, navegação, consultas a fontes oficiais e falhas.'), ul));
  subEl('fontes', 'metodologia').append(panel('Como ler os selos',
    makeTable(['Selo', 'Significado'], [
      ['OFICIAL', 'Valor registrado de fonte oficial, com período e link primário.'],
      ['ESTIMATIVA (amarelo)', 'Estimativa oficial ou simulação — nunca apresentar como medição.'],
      ['CURADORIA (amarelo)', 'Valor herdado do painel; confirmar na fonte primária antes de uso oficial.'],
      ['AO VIVO', 'Consultado agora em API pública oficial, com horário e validação.'],
      ['AGUARDANDO SNAPSHOT', 'Bloco desenhado, dado ainda não conectado. Ausência não é zero.'],
      ['DEMONSTRAÇÃO (amarelo)', 'Sem feed/dado real conectado. Nada aqui finge operação.'],
      ['Alerta (vermelho)', 'Reservado exclusivamente a alerta oficial vigente.'],
    ]),
    el('p', null, 'Offline ou sem rede: a tela mantém o snapshot local e declara a idade do dado; mapa sem rede mostra a lista de pontos. Nenhum log decorativo finge monitoramento.')));
  subEl('fontes', 'licencas').append(panel('Licenças e créditos',
    makeTable(['Componente', 'Licença / atribuição'], [
      ['MapLibre GL JS 5.24.0 (auto-hospedado, sob demanda)', 'BSD-3-Clause — licença junto ao vendor.'],
      ['Base cartográfica da demonstração', '© colaboradores do OpenStreetMap (ODbL), via OpenFreeMap.'],
      ['Fontes Orbitron, Rajdhani e Fira Code (subset local)', 'SIL Open Font License 1.1.'],
      ['Indicadores', 'Órgãos citados em cada cartão; confirmar termos por conjunto antes de redistribuir comercialmente.'],
      ['Service worker', 'Não registrado nesta entrega, por decisão de segurança: evitar cache preso ou limpeza de caches de outros projetos da mesma origem.'],
    ])));
}
function checkList(items) {
  const ul = el('ul', 'check');
  items.forEach(i => ul.append(el('li', null, i)));
  return ul;
}
function schematicSvg() {
  const NS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', '0 0 320 180');
  svg.setAttribute('aria-hidden', 'true');
  const mk = (tag, attrs) => {
    const n = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, v));
    svg.append(n); return n;
  };
  // Rio esquemático + skyline abstrato (ilustração, não é imagem de câmera)
  mk('path', { d: 'M0,128 C70,108 120,150 190,132 C250,116 290,140 320,128 L320,180 L0,180 Z', fill: '#06351c', opacity: '.85' });
  mk('path', { d: 'M0,132 C70,112 120,152 190,136 C250,120 290,142 320,132', fill: 'none', stroke: '#00ff41', 'stroke-width': '2', opacity: '.7' });
  [[28, 58, 26, 70], [62, 40, 20, 88], [92, 66, 30, 62], [150, 34, 22, 94], [182, 56, 28, 72], [228, 44, 20, 84], [258, 64, 32, 64]].forEach(([x, y, w, h]) => {
    mk('rect', { x, y, width: w, height: h, fill: '#041a0d', stroke: '#14532d' });
    for (let wy = y + 8; wy < y + h - 6; wy += 12)
      for (let wx = x + 5; wx < x + w - 5; wx += 9)
        mk('rect', { x: wx, y: wy, width: 4, height: 5, fill: '#00ff41', opacity: '.35' });
  });
  mk('path', { d: 'M118,128 L160,30 L202,128 M160,30 L138,128 M160,30 L182,128', fill: 'none', stroke: '#37d67a', 'stroke-width': '2', opacity: '.8' });
  const t = mk('text', { x: 160, y: 168, 'text-anchor': 'middle', fill: '#a7c4b2', 'font-size': '11', 'font-family': 'monospace' });
  t.textContent = 'ILUSTRAÇÃO ESQUEMÁTICA — SEM VÍDEO';
  return svg;
}

function selectPoi(i, fly) {
  const poi = DATA.pois[i];
  $$('#poiList button').forEach((b, j) => b.classList.toggle('sel', j === i));
  const detail = $('#poiDetail');
  detail.textContent = '';
  detail.append(el('h3', null, poi.name),
    el('p', null, poi.note),
    el('p', 'period', `${poi.cat} · ${poi.lat.toFixed(6)}, ${poi.lon.toFixed(6)} · ponto de referência público`),
    (() => { const p = el('p'); p.append(link(poi.source, 'Fonte da coordenada')); return p; })());
  if (window.__piauiMapSelect) window.__piauiMapSelect(i, fly);
  logEvent(`Ponto selecionado: ${poi.name}`);
}

let current = { area: 'situacao', sub: 'agora' };
function go(areaId, subId) {
  const area = AREAS.find(a => a.id === areaId) || AREAS[0];
  const sub = area.subs.some(s => s[0] === subId) ? subId : area.subs[0][0];
  current = { area: area.id, sub };
  AREAS.forEach(a => {
    $(`#area-${a.id}`).classList.toggle('active', a.id === area.id);
    const tab = $(`#tab-${a.id}`);
    if (tab) tab.setAttribute('aria-selected', a.id === area.id ? 'true' : 'false');
    a.subs.forEach(([s]) => {
      $(`#sub-${a.id}-${s}`).classList.toggle('active', a.id === area.id && s === sub);
      const st = $(`#subtab-${a.id}-${s}`);
      if (st) st.setAttribute('aria-selected', a.id === area.id && s === sub ? 'true' : 'false');
    });
  });
  $$('.bottombar button[data-go]').forEach(b =>
    b.setAttribute('aria-current', b.dataset.go === area.id ? 'page' : 'false'));
  const hash = `#/${area.id}/${sub}`;
  if (location.hash !== hash) history.replaceState(null, '', hash);
  document.title = `${area.name} · Piauí Analytics X7 — Atualizada`;
  document.querySelector('.hero').style.display = area.id === 'situacao' ? '' : 'none';
  if (area.id === 'mapa' && sub === 'mapa') startMap();
  logEvent(`Área aberta: ${area.name} / ${area.subs.find(s => s[0] === sub)[1]}`);
}
function routeFromHash() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean);
  if (!parts.length) return go('situacao', 'agora');
  const areaId = ALIASES[parts[0]] || parts[0];
  go(areaId, parts[1]);
}
async function startMap() {
  if (mapStarted) { if (window.__piauiMapResize) window.__piauiMapResize(); return; }
  mapStarted = true;
  logEvent('Mapa solicitado: carregando MapLibre sob demanda…');
  try {
    const mod = await import('./map.js');
    await mod.initMap(DATA.pois, selectPoi, logEvent);
  } catch (err) {
    const mapDiv = $('#map');
    if (mapDiv) {
      mapDiv.textContent = '';
      const box = stateBox('Mapa indisponível neste aparelho ou sem rede',
        `Motivo: ${err.message}. A lista de pontos ao lado continua completa, com fonte por ponto.`,
        'FALLBACK HONESTO');
      mapDiv.append(box);
    }
    logEvent(`Mapa em fallback: ${err.message}`);
  }
}

function buildNav() {
  const rail = $('#railNav');
  const more = $('#moreList');
  AREAS.forEach(area => {
    const b = el('button', null, area.name);
    b.type = 'button'; b.id = `tab-${area.id}`;
    b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', 'false');
    b.setAttribute('aria-controls', `area-${area.id}`);
    b.append(el('small', null, area.sub));
    b.addEventListener('click', () => { go(area.id); $('#conteudo').focus({ preventScroll: true }); window.scrollTo({ top: 0 }); });
    rail.append(b);
    const m = el('button', null, area.name);
    m.type = 'button';
    m.addEventListener('click', () => { $('#moreDialog').close(); go(area.id); window.scrollTo({ top: 0 }); });
    more.append(m);
  });
  $$('[data-go]').forEach(b => b.addEventListener('click', () => { go(b.dataset.go); window.scrollTo({ top: 0 }); }));
  $('#moreBtn').addEventListener('click', () => $('#moreDialog').showModal());
  // Setas no trilho e nas subabas
  document.addEventListener('keydown', e => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault(); openSearch();
    }
    if (e.key === 'Escape') $$('dialog[open]').forEach(d => d.close());
  });
}
function openSearch() {
  const dlg = $('#searchDialog');
  dlg.showModal();
  const input = $('#searchInput');
  input.value = ''; renderSearch('');
  input.focus();
}
function renderSearch(q) {
  const ul = $('#searchResults');
  ul.textContent = '';
  const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const items = [];
  AREAS.forEach(a => {
    items.push({ label: a.name, hint: 'área', go: () => go(a.id) });
    a.subs.forEach(([s, label]) => items.push({ label: `${a.name} — ${label}`, hint: 'subaba', go: () => go(a.id, s) }));
  });
  DATA.indicators.forEach(i => items.push({ label: i.label, hint: `${i.value} · ${i.period} · ${i.source}`, go: () => go(i.area) }));
  DATA.pois.forEach((p, i) => items.push({ label: p.name, hint: `ponto no mapa · ${p.cat}`, go: () => { go('mapa', 'mapa'); setTimeout(() => selectPoi(i, true), 600); } }));
  items.filter(i => !q || norm(i.label + i.hint).includes(norm(q))).slice(0, 14).forEach(i => {
    const li = el('li');
    const b = el('button', null, i.label);
    b.type = 'button';
    b.append(el('small', null, i.hint));
    b.addEventListener('click', () => { $('#searchDialog').close(); i.go(); window.scrollTo({ top: 0 }); });
    li.append(b); ul.append(li);
  });
  if (!ul.children.length) ul.append(el('li', 'muted', 'Nada encontrado no índice local.'));
}

async function fetchJson(url, ms = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return await r.json();
  } finally { clearTimeout(timer); }
}
function parseBrDate(s) {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(s || '');
  return m ? new Date(Number(m[3]), Number(m[2]) - 1, Number(m[1])) : null;
}
function setLive(key, value, sub, sealText, sealCls) {
  const v = $(`[data-live="${key}"]`), s = $(`[data-live-sub="${key}"]`), b = $(`[data-live-badge="${key}"]`);
  if (v) v.textContent = value;
  if (s) s.textContent = sub;
  if (b) { b.textContent = sealText; b.className = `seal ${sealCls}`; }
}
async function syncOfficial() {
  const status = $('#syncStatus');
  status.textContent = 'Consultando Banco Central e IBGE (APIs públicas oficiais, sem chave)…';
  logEvent('Consulta a fontes oficiais iniciada pelo usuário.');
  const now = new Date();
  const jobs = [
    ['selic', 432, [0, 30], v => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}% a.a.`],
    ['ipca', 433, [-2, 5], v => `${v.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}% no mês`],
    ['usd', 1, [1, 15], v => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 4 })}`],
  ].map(async ([key, serie, range, fmt]) => {
    try {
      const rows = await fetchJson(`https://api.bcb.gov.br/dados/serie/bcdata.sgs.${serie}/dados/ultimos/1?formato=json`);
      const row = rows && rows[0];
      const date = parseBrDate(row && row.data);
      const value = Number(String(row && row.valor).replace(',', '.'));
      if (!row || !date || date > now) throw new Error('data inválida ou futura — rejeitado');
      if (!Number.isFinite(value) || value < range[0] || value > range[1]) throw new Error('valor fora de faixa — rejeitado');
      setLive(key, fmt(value), `Banco Central SGS ${serie} · referência ${row.data} · consultado ${now.toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza' })}`, 'AO VIVO', 'official');
      logEvent(`Banco Central SGS ${serie}: valor validado (ref. ${row.data}).`);
    } catch (err) {
      setLive(key, '—', `Fonte indisponível ou rejeitada: ${err.message}. Sem número inventado.`, 'FALLBACK', 'wait');
      logEvent(`Banco Central SGS ${serie} falhou: ${err.message}`);
    }
  });
  jobs.push((async () => {
    try {
      const rows = await fetchJson('https://servicodados.ibge.gov.br/api/v1/localidades/estados/22/municipios', 9000);
      if (!Array.isArray(rows) || rows.length < 200 || rows.length > 260) throw new Error('contagem fora de faixa — rejeitado');
      setLive('ibge', String(rows.length), `IBGE Localidades · UF 22 · conferido ${now.toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza' })}`, 'AO VIVO', 'official');
      logEvent(`IBGE Localidades: ${rows.length} municípios conferidos.`);
    } catch (err) {
      setLive('ibge', '224', `IBGE indisponível agora (${err.message}); valor oficial de referência do snapshot.`, 'FALLBACK', 'wait');
      logEvent(`IBGE Localidades falhou: ${err.message}`);
    }
  })());
  await Promise.allSettled(jobs);
  status.textContent = `Fontes oficiais consultadas às ${now.toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza' })} (Teresina). Selos indicam a origem real de cada dado.`;
  $('#freshnessBtn').textContent = 'Frescor: consulta oficial feita';
}

function boot() {
  const bootEl = $('#boot');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finish = () => { bootEl.classList.add('done'); setTimeout(() => bootEl.remove(), 300); };
  $('#bootSkip').addEventListener('click', finish);
  if (reduced) { finish(); return; }
  requestAnimationFrame(() => { $('#bootFill').style.width = '100%'; });
  $('#bootLine').textContent = 'Módulos locais carregados. Snapshot local lido.';
  setTimeout(finish, 900);
}
function clock() {
  const tick = () => {
    $('#clock').textContent = new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Fortaleza' }) + ' THE';
  };
  tick(); setInterval(tick, 1000);
}

async function main() {
  boot(); clock();
  const res = await fetch('assets/data.json', { credentials: 'omit' });
  if (!res.ok) throw new Error(`data.json HTTP ${res.status}`);
  DATA = await res.json();
  buildAreas(); buildNav();
  $('#searchBtn').addEventListener('click', openSearch);
  $('#searchInput').addEventListener('input', e => renderSearch(e.target.value));
  $('#syncBtn').addEventListener('click', syncOfficial);
  const motionBtn = $('#motionBtn');
  motionBtn.addEventListener('click', () => {
    const off = document.body.classList.toggle('no-motion');
    motionBtn.setAttribute('aria-pressed', String(off));
    motionBtn.textContent = off ? 'Retomar animações' : 'Pausar animações';
  });
  const contrastBtn = $('#contrastBtn');
  contrastBtn.addEventListener('click', () => {
    const on = document.body.classList.toggle('hc');
    contrastBtn.setAttribute('aria-pressed', String(on));
  });
  window.addEventListener('hashchange', routeFromHash);
  window.addEventListener('offline', () => logEvent('Sem rede: snapshot local mantido, idade do dado declarada.'));
  window.addEventListener('online', () => logEvent('Rede restabelecida.'));
  routeFromHash();
  logEvent('Módulos locais carregados; snapshot local lido. Nenhuma consulta externa na abertura.');
}
main().catch(err => {
  const mainEl = $('#conteudo');
  const box = stateBox('Falha ao carregar o snapshot local', err.message, 'ERRO');
  mainEl.prepend(box);
});
