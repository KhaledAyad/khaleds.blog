// The labs a lesson can use. Each entry: the metrics it reports, and mount(root, params, api) which returns a clean-up function.
import { h } from '../dom.js';
import { breakeven, discount, demand } from './price.js';
import { unit, funnel, credit, cohort } from './customers.js';
import { abtest, sample } from './chance.js';
import { loyalty, memory, reach } from './growth.js';
import { split, allocate, auction } from './budget.js';
import { fermi, forecast } from './guess.js';
import { map, forces } from './place.js';

// For our own checks: with ?test in the address, solve.js adds window.__solveLab(), which wins the lab on screen.
const TEST = /[?&]test\b/.test(globalThis.location?.search || ''); if (TEST) import('./solve.js');
const watch = (root, params, api) => { const now = window.__lab = { root, params, goal: null, metrics: {}, reports: 0 }; return { ...api, report(m, o) { now.metrics = m; now.reports++; api?.report?.(m, o); } }; };

// A lab that cannot start says so instead of breaking the lesson.
const safe = mount => (root, params, api) => {
  if (TEST) api = watch(root, params, api);
  try { return mount(root, params && typeof params === 'object' ? params : {}, api) || (() => {}); }
  catch (e) { console.error(e); root.replaceChildren(h('p.lab-say', null, 'This model could not start. You can carry on without it.')); return () => root.replaceChildren(); }
};
const lab = (mount, ...metrics) => ({ metrics, mount: safe(mount) });

export const LABS = {
  breakeven: lab(breakeven, 'profit', 'units', 'breakevenUnits', 'price'),
  discount: lab(discount, 'discount', 'extraPct', 'unitsNeeded'),
  demand: lab(demand, 'price', 'units', 'revenue', 'profit', 'profitGap'),
  unit: lab(unit, 'ltv', 'ratio', 'payback'),
  funnel: lab(funnel, 'orders', 'money', 'pointsLeft'),
  abtest: lab(abtest, 'runs', 'falseWins', 'winRate'),
  sample: lab(sample, 'surveys', 'n', 'margin', 'lastError'),
  loyalty: lab(loyalty, 'penetration', 'frequency', 'sales'),
  memory: lab(memory, 'average', 'lowest', 'weeksAbove', 'spent'),
  reach: lab(reach, 'reachPct', 'frequency', 'cost'),
  split: lab(split, 'brandShare', 'profit1', 'profit3', 'gap'),
  allocate: lab(allocate, 'sales', 'gap', 'left'),
  auction: lab(auction, 'position', 'cpc', 'profit'),
  fermi: lab(fermi, 'total', 'off'),
  map: lab(map, 'crowding', 'demand', 'score'),
  credit: lab(credit, 'extra', 'claimedReturn', 'trueReturn'),
  cohort: lab(cohort, 'left', 'activeMonths', 'money'),
  forecast: lab(forecast, 'asked', 'hits'),
  forces: lab(forces, 'net', 'pointsLeft'),
};
