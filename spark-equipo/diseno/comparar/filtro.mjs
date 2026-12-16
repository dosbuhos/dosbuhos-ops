// Phone filters live in a sheet behind one control (kit: fl.p_chips). A walk that clicks a choice of it opens the sheet
// first, as a person does: the patched click finds the control of the choice's own filter and taps it.
export async function parche(nav) {
  const p = await nav.newPage(), L = Object.getPrototypeOf(p.locator('body')); await p.close();
  if (L.__filtro) return; L.__filtro = true;
  const click = L.click;
  L.click = async function (o) {
    const oculto = await this.evaluate((el) => { const h = el.closest('[data-filtro-hoja]'); return !!h && getComputedStyle(h).display === 'none'; }, null, { timeout: (o && o.timeout) || 6000 }).catch(() => false);
    if (oculto) await this.evaluate((el) => el.closest('[data-filtro]').querySelector('[data-filtro-abre]').click());
    return click.call(this, o);
  };
}
