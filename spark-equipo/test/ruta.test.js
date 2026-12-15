import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { aEleccion, aHoja, aPestana, aSeccion, enHoja, inicio, sinCuenta } from '../public/n/ruta.js';

// In the preview a tap on the bar, a page tab, the plus or the "Más" sheet leads to the frame that shows the result. The
// frames say where they stand; these are the paths a person takes, checked against the real list of frames.
const M = JSON.parse(readFileSync(new URL('../public/n/marcos.json', import.meta.url), 'utf8')), de = (n) => M.find((m) => m.marco === n);
const va = (m) => m && m.marco;

test('the bar and the page tabs of the phone, as Dirección and as a rep', () => {
  const dir = inicio(M, true), rep = de('e_p_inicio');
  assert.equal(dir.marco, 'e_p_dir_inicio'); assert.equal(inicio(M, false).marco, 'e_d_inicio');
  assert.equal(va(aSeccion(M, dir, 'Cuentas')), 'f_p_seg');
  assert.equal(va(aSeccion(M, rep, 'Inicio')), 'e_p_inicio', 'a rep stays a rep');
  assert.equal(va(aSeccion(M, dir, 'Inicio')), 'e_p_dir_inicio', 'and Dirección stays Dirección');
  assert.equal(va(aPestana(M, de('f_p_seg'), 'Cobranza')), 'e_p_cobranza');
  assert.equal(va(aPestana(M, de('f_p_seg'), 'Cómo va cada una')), 'e_p_comova', 'the stage 0 frame, not the Final one it replaced');
  assert.equal(va(aPestana(M, de('e_p_ventas'), 'Por confirmar')), 'e_p_confirmar');
  assert.equal(va(aPestana(M, dir, 'Tareas')), 'f_p_tareas');
  assert.equal(va(aSeccion(M, dir, 'Ventas')), 'e_p_ventas', 'a section opens on a tabbed page, not on Lo que viene, which is reached from inside it');
  assert.equal(va(aSeccion(M, dir, 'Recursos')), 'f_p_recursos');
});

test('the "Más" sheet and the pages under it', () => {
  assert.equal(va(aHoja(M, de('e_p_dir_inicio'), 'Más')), 'f_p_dir_menu'); assert.equal(va(aHoja(M, de('e_p_inicio'), 'Más')), 'e_p_menu');
  assert.equal(va(enHoja(M, de('f_p_dir_menu'), 'Plan Revisión del lunes, plan de 90 días')), 'e_p_dir_lunes');
  assert.equal(va(enHoja(M, de('e_p_menu'), 'Plan Eventos y promociones')), 'e_p_eventos');
  assert.equal(va(enHoja(M, de('f_p_dir_menu'), 'Prospectos Leads entrantes, zonas')), 'e_p_dir_leads');
  assert.equal(va(enHoja(M, de('f_p_dir_menu'), 'Ajustes Accesos del equipo')), 'e_p_dir_ajustes');
  assert.equal(enHoja(M, de('f_p_dir_menu'), 'Cerrar sesión'), null, 'what is not drawn leads nowhere');
  assert.equal(va(aPestana(M, de('e_p_dir_lunes'), '90 días')), 'e_p_dir_plan');
  assert.equal(va(aPestana(M, de('e_p_dir_lunes'), 'Promociones')), 'e_p_estrategia', 'the rep page stands in where Dirección has no twin');
  assert.equal(va(aSeccion(M, de('e_p_dir_inicio'), 'Buzón')), 'f_p_buzon');
});

test('the plus and the Registrar sheet', () => {
  assert.equal(va(aHoja(M, de('e_p_inicio'), 'Registrar')), 'f_p_regmenu'); assert.equal(va(aHoja(M, de('e_p_dir_inicio'), 'Registrar')), 'f_p_dir_regmenu');
  assert.equal(va(aHoja(M, de('e_d_inicio'), 'Registrar')), 'e_d_regmenu');
  assert.equal(va(enHoja(M, de('f_p_dir_regmenu'), 'Tarea para alguien del equipo Qué, quién')), 'e_p_f_tarea');
  assert.equal(va(enHoja(M, de('f_p_regmenu'), 'Cliente o prospecto nuevo Un lugar')), 'e_p_f_cuenta_nueva');
  assert.equal(va(enHoja(M, de('f_p_regmenu'), 'Lead para alguien del equipo Nuevo')), 'f_p_lead');
  assert.equal(va(enHoja(M, de('f_p_regmenu'), 'Evento Una cata')), 'e_p_f_evento_pedir');
  assert.equal(va(enHoja(M, de('f_p_regmenu'), 'Rosa de Sal Agradecer el pedido')), 'f_p_reg', 'an account opens Registrar contacto');
  assert.equal(va(enHoja(M, de('e_d_regmenu'), 'Hotel Piedra Viva José Luis')), 'e_d_regpanel');
});

test('the computer: every item of the top menu, the tabs and the choices of a page', () => {
  const d = de('e_d_inicio');
  assert.deepEqual(['Inicio', 'Cuentas', 'Prospectos', 'Ventas', 'Plan', 'Recursos'].map((s) => va(aSeccion(M, d, s))), ['e_d_inicio', 'f_d_seg', 'f_d_leads', 'f_d_ventas', 'e_d_lunes', 'e_d_recursos']);
  assert.equal(va(aSeccion(M, d, 'Buzón')), 'e_d_buzon');
  assert.equal(va(aPestana(M, de('f_d_ventas'), 'Por confirmar · 2')), 'e_d_confirmar'); assert.equal(va(aPestana(M, de('f_d_ventas'), 'Efectividad')), 'e_d_efect');
  assert.equal(va(aPestana(M, de('e_d_lunes'), 'Plan de 90 días')), 'f_d_plan'); assert.equal(va(aPestana(M, de('e_d_recursos'), 'Premios')), 'e_d_premios');
  assert.equal(va(aEleccion(M, d, 'El año')), 'e_d_inicio_anio'); assert.equal(va(aEleccion(M, de('e_d_inicio_anio'), 'Esta semana')), 'e_d_inicio');
  assert.equal(va(aEleccion(M, de('f_d_zonas'), 'Estados Unidos')), 'f_d_usa'); assert.equal(va(aEleccion(M, de('e_d_recursos'), 'Dónde nos venden 14')), 'e_d_donde');
  assert.equal(aEleccion(M, d, 'Carlos'), null, 'a choice with no frame of its own leads nowhere');
  assert.equal(sinCuenta('Por confirmar · 2'), 'Por confirmar'); assert.equal(sinCuenta('Fichas 12'), 'Fichas'); assert.equal(sinCuenta('90 días'), '90 días');
});

test('no path leads to a frame that was replaced, a state or a sheet by accident', () => {
  for (const m of M.filter((x) => x.seccion && !x.hoja)) for (const s of ['Inicio', 'Cuentas', 'Ventas', 'Recursos', 'Prospectos', 'Plan']) {
    const d = aSeccion(M, m, s); if (!d) continue;
    assert.ok(!d.sustituido_por && !d.hoja && !d.variante && d.tipo === m.tipo, `${m.marco} -> ${s} -> ${d.marco}`);
  }
});
