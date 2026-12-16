// The frames of the day page on other days (src/mz-dias.mjs on the made-up days of dias-de-muestra.mjs). They are built by
// bundling the kit with another day's data (otro-dia.mjs), which only Node can do, so they are not in cierre.json's roots
// (those are also bundled for the browser as they are). In the browser the same page comes out of app/dia.js, fed the day.
//   marco    the frame and its reference in ../ref        modulo   the wrapper that builds it in Node
//   vista    its name in construir(datos).vistas          datos    the made-up day (dias-de-muestra.mjs) it is drawn on
export const OTROS = [
  ['Dia-tel-cerrado', 'Dia-tel', 'DIA_CERRADO', 390], ['Dia-tel-pasado', 'Dia-tel', 'DIA_PASADO', 390], ['Dia-tel-adelante', 'Dia-tel', 'DIA_ADELANTE', 390], ['Dia-tel-vacio', 'Dia-tel', 'DIA_VACIO', 390],
  ['Dia-cerrado', 'Dia-pc', 'DIA_CERRADO', 1440], ['Dia-pasado', 'Dia-pc', 'DIA_PASADO', 1440], ['Dia-adelante', 'Dia-pc', 'DIA_ADELANTE', 1440], ['Dia-vacio', 'Dia-pc', 'DIA_VACIO', 1440],
].map(([marco, vista, datos, ancho]) => ({ marco, modulo: `src/mz-${marco}.mjs`, vista, datos, ancho, archivo: `otro-${datos.replace('DIA_', '').toLowerCase()}` }));
