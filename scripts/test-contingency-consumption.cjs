const fs = require('fs');
const vm = require('vm');
const assert = require('assert/strict');

const html = fs.readFileSync('public/index.html', 'utf8');

function extractSlice(startMarker, endMarker) {
  const start = html.indexOf(startMarker);
  assert(start >= 0, 'Marker not found: ' + startMarker);
  const end = html.indexOf(endMarker, start);
  assert(end >= 0, 'End marker not found: ' + endMarker);
  return html.slice(start, end);
}

const normSrc = html.match(/const norm=[^;]+;/)[0];
const sumSrc = html.match(/const sum=[^;]+;/)[0];
const contractOriginalSrc = html.match(/function contractOriginalValue\([^\n]+/)[0];
const contractChangeDateSrc = html.match(/function contractChangeDate\([^\n]+/)[0];
const contractAllocationsSrc = html.match(/function contractAllocations48\([^\n]+/)[0];
const reservesBaseSrc = extractSlice(
  'effectiveContingencyReserves=function(C,end=null){',
  '\nfunction economicCash26'
);
const reservesWrapSrc = html.match(/const reservesBefore29=effectiveContingencyReserves;\r?\neffectiveContingencyReserves=[^\n]+/)[0];
const weeklyCostModelSrc = extractSlice(
  'function weeklyCostModel61(source){',
  '\nfunction weeklyWaterfall61'
);
const costWaterfallSrc = html.match(/function costWaterfall48\([^\n]+/)[0];

let periodActive = false;
const ctx = {
  costPeriodActive: () => periodActive,
  clone30: x => JSON.parse(JSON.stringify(x)),
  costCode26: l => String(l?.linha || '').match(/^\d+/)?.[0] || 'Sem vínculo',
  numericEap26: (a, b) => String(a).localeCompare(String(b), 'pt-BR', { numeric: true }),
  costCurveData48: () => ({ rows: [] }),
  financialLinkedInvoices: () => [],
  niceMax: v => v,
  esc: s => String(s ?? ''),
  brl: v => 'R$ ' + Number(v).toFixed(2),
  brlC: v => 'R$ ' + (Number(v) / 1e6).toFixed(1) + ' mi',
  effectiveContingencyReserves: null,
};

vm.runInNewContext([
  normSrc,
  sumSrc,
  contractOriginalSrc,
  contractChangeDateSrc,
  contractAllocationsSrc,
  reservesBaseSrc,
  reservesWrapSrc,
  weeklyCostModelSrc,
  costWaterfallSrc,
  'this.__sum = sum;',
].join('\n'), ctx);

const { effectiveContingencyReserves, weeklyCostModel61, costWaterfall48, __sum: sum } = ctx;

// 1. Exact scenario from collaborator screenshots: 95.9M contingency budget, 6.273.820,39 active contract on Contingency EAP
{
  const C = {
    grupos: { '1': 'Hard Costs', '6': 'Contingência' },
    linhas: [
      { grupo: '1', linha: '1.1', desc: 'Obras Civis', orcamento: 518100000 },
      { grupo: '6', linha: '6.1', desc: 'Contingência', orcamento: 95900000 },
    ],
    pos: [
      {
        id: 'c1',
        po: 'CT-001',
        status: 'ACTIVE',
        linha: '6.1',
        valorOriginal: 6273820.39,
        valor: 6273820.39,
        data: '2026-10-15',
        eapAllocations48: [{ id: 'eap-6.1', linha: '6.1', valor: 6273820.39 }],
      },
    ],
    cos: [],
    contingencia: [],
    faturas: [],
    purchaseOrders: [],
  };

  const reserves = effectiveContingencyReserves(C, null);
  const initial = sum(reserves, r => r.inicial);
  const used = sum(reserves, r => r.comprometido);
  const available = Math.max(0, initial - used);
  const pctUsed = used / initial * 100;

  assert.equal(initial, 95900000);
  assert(Math.abs(used - 6273820.39) < 1e-6);
  assert(Math.abs(available - 89626179.61) < 1e-6);
  assert(Math.abs(pctUsed - 6.542044202294056) < 1e-6);

  // Waterfall check via actual costWaterfall48 SVG output
  const budget = 614000000;
  const committed = 6273820.39;
  const waterfallHost = { clientWidth: 800, style: {}, innerHTML: '' };
  costWaterfall48(waterfallHost, {
    tot: { orcamento: budget, comprometidoTotal: committed, reserva: initial, reservaUtilizada: used },
  });
  const bars = [...waterfallHost.innerHTML.matchAll(/data-waterfall48="(\d+)" data-value="([^"]+)"/g)].map(m => Number(m[2]));
  assert.equal(bars.length, 4);
  assert(Math.abs(bars[0] - 614000000) < 1e-6);      // Orçamento
  assert(Math.abs(bars[1] - (-6273820.39)) < 1e-6);   // Comprometido
  assert(Math.abs(bars[2] - (-89626179.61)) < 1e-6);  // Contingência disponível
  assert(Math.abs(bars[3] - 518100000) < 1e-6);       // Saldo (sem dupla contagem)

  // Weekly report cost model must match identically
  const weekly = weeklyCostModel61({ cutoff: '2026-12-21', custos: C, cron: { tarefas: [] } });
  assert(Math.abs(weekly.contingency - 89626179.61) < 1e-6);
  assert(Math.abs(weekly.balance - 518100000) < 1e-6);
}

// 2. Multi-EAP split contract + CO on contingency contract (no double counting) + external CO vs contingency CO
{
  const C = {
    grupos: { A: 'Hard Costs', E: 'Contingência' },
    linhas: [
      { grupo: 'A', linha: '1.1', desc: 'Estrutura', orcamento: 50000000 },
      { grupo: 'E', linha: '6.1', desc: 'Reserva Técnica', orcamento: 10000000 }, // detected via C.grupos.E
    ],
    pos: [
      {
        id: 'c-split',
        status: 'ACTIVE',
        linha: '1.1',
        valorOriginal: 5000000,
        valor: 5500000,
        data: '2026-08-01',
        eapAllocations48: [
          { id: 'eap-1.1', linha: '1.1', valor: 3000000 },
          { id: 'eap-6.1', linha: '6.1', valor: 2000000 },
        ],
      },
      {
        id: 'c-cancelled',
        status: 'CANCELLED',
        linha: '6.1',
        valorOriginal: 999999,
        valor: 999999,
        data: '2026-08-01',
      },
    ],
    cos: [
      { id: 'co1', contractId: 'c-split', linha: '6.1', status: 'APPROVED', valor: 500000, dataAprov: '2026-09-01' },
      { id: 'co2', contractId: 'c-split', linha: '1.1', status: 'APPROVED', valor: 1000000, dataAprov: '2026-09-10' },
      { id: 'co3', contractId: 'c-split', linha: '1.1', status: 'APPROVED', valor: 750000, dataAprov: '2026-09-15', financiamento: 'fora' },
      { id: 'co4', contractId: 'c-split', linha: '6.1', status: 'PENDING', valor: 400000, dataReq: '2026-09-20' },
    ],
    contingencia: [],
  };

  const reserves = effectiveContingencyReserves(C, null);
  assert.equal(reserves.length, 1);
  assert.equal(reserves[0].inicial, 10000000);
  // 2,000,000 (contract allocation on 6.1) + 500,000 (co1 on 6.1) + 1,000,000 (co2 funded by contingency) = 3,500,000
  // co3 (financiamento: 'fora' on 1.1), co4 (PENDING) and c-cancelled (CANCELLED) excluded
  assert.equal(reserves[0].consumoContratos, 2000000);
  assert.equal(reserves[0].consumoChangeOrders, 1500000);
  assert.equal(reserves[0].comprometido, 3500000);
  assert.equal(reserves[0].saldo, 6500000);
}

// 3. Cutoff date filtering (period filter active vs weekly report)
{
  const C = {
    grupos: { '6': 'Contingência' },
    linhas: [{ grupo: '6', linha: '6.1', desc: 'Contingência', orcamento: 10000000 }],
    pos: [
      { id: 'c-early', status: 'ACTIVE', linha: '6.1', valorOriginal: 1000000, data: '2026-06-15' },
      { id: 'c-late', status: 'ACTIVE', linha: '6.1', valorOriginal: 2000000, data: '2026-11-15' },
      { id: 'c-nodate', status: 'ACTIVE', linha: '6.1', valorOriginal: 500000, data: '' },
    ],
    cos: [],
    contingencia: [],
  };

  periodActive = true;
  const filtered = effectiveContingencyReserves(C, '2026-08-31');
  assert.equal(filtered[0].comprometido, 1000000); // only c-early

  periodActive = false;
  const weeklyRes = effectiveContingencyReserves(C, '2026-08-31');
  assert.equal(weeklyRes[0].comprometido, 1500000); // c-early + undated c-nodate
}

console.log('PASS: consumo de contingencia por contratos, COs, cascata, percentual e relatorio semanal verificados.');
