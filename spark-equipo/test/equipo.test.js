import test from 'node:test';
import assert from 'node:assert/strict';
import { writeFileSync } from 'node:fs';
import { modelo, REP } from './modelo.js';
import { correoVendedor, temperatura, prioridades, hechos, lecturaBase, termometro } from '../src/equipo.js';

test("the reps' daily email: priorities, Dirección's asks, follow-ups, the team's temperature", () => {
  const D = modelo(REP), todos = modelo(), persona = D.yo.persona;
  const Te = temperatura(todos, ['José Luis', 'Carlos', 'Daniel']);
  assert.ok(Te && Te.grados >= 0 && Te.grados <= 100 && ['Frío', 'Tibio', 'Caliente'].includes(Te.zona) && Te.partes.length >= 2);
  const P = prioridades(D, persona);
  assert.ok(P.length >= 1 && P.length <= 5 && P.every(([t, s]) => t && s));
  const H = hechos(D, todos, persona), L = lecturaBase(H);
  assert.ok(L.length <= 3 && L.every((x) => x.titulo && x.texto));
  const r = correoVendedor({ D, todos, persona, lect: { puntos: L } });
  assert.match(r.asunto, /^Tu día en Spark · /);
  for (const t of ['Prioridades de hoy', 'Lo que te pide Dirección', 'Seguimientos vencidos', 'Temperatura del equipo', 'El equipo esta semana', `Buenos días, ${persona}`]) assert.ok(r.html.includes(t), t);
  assert.ok(!/undefined|NaN|\[object/.test(r.html));
  assert.ok(termometro(null).includes('Todavía no hay datos'));
  writeFileSync('/tmp/equipo.html', r.html);
});
