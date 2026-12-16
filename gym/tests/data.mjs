import fs from 'node:fs'; import { useRules } from '../js/plan.js';
export const all = JSON.parse(fs.readFileSync(new URL('../data/exercises.json', import.meta.url)));
export const byId = Object.fromEntries(all.map(x => [x.id, x]));
export const rules = JSON.parse(fs.readFileSync(new URL('../data/rules.json', import.meta.url)));
useRules(rules);
