// End-to-end check against a real local Worker + D1 (wrangler dev) and a fake Stripe.
// Run: node test/integration.mjs. Creates its own private local config and temporary database.
// Fixture clock is fixed to October 14, 2026; production always uses winery local time.
import { spawn, execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const dir = fileURLToPath(new URL('..', import.meta.url));
const persist = mkdtempSync(join(tmpdir(), 'wc-'));
const cfg = join(dir, 'wrangler.test.toml');
// Same config minus Workers AI (needs a Cloudflare login) and Google sign-in (tests use DEV_USER).
writeFileSync(cfg, readFileSync(join(dir, 'wrangler.toml'), 'utf8').replace(/\r/g, '').replace(/\n\[(env\.staging\.)?ai\]\nbinding = "AI"\n/g, '\n').replace(/^(GOOGLE_CLIENT_ID|ACCESS_TEAM_DOMAIN|ACCESS_AUD) = .*$/gm, '').replace('APP_ENV = "production"', 'APP_ENV = "test"\nTEST_TODAY = "2026-10-14"\nDEV_USER = "staff@example.com"\nSTRIPE_SECRET_KEY = "sk_test_local_mock"\nSTRIPE_API_BASE = "http://127.0.0.1:8788"').replace(/^ADMIN_EMAILS = .*$/gm, 'ADMIN_EMAILS = "staff@example.com"'));
const wrangler = join(dir, 'node_modules/wrangler/bin/wrangler.js');
const wr = (...a) => execFileSync(process.execPath, [wrangler, ...a, '-c', cfg, '--persist-to', persist], { cwd: dir, encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'] });
const q = (sql) => JSON.parse(wr('d1', 'execute', 'DB', '--local', '--json', '--command', sql))[0].results;
const B = 'http://127.0.0.1:8790', O = { Origin: B, connection: 'close' };
// Always drain the body: an unread response leaves the keep-alive socket in a bad state.
const send = async (path, body) => { const r = await fetch(B + path, { method: 'POST', headers: { ...O, 'content-type': 'application/x-www-form-urlencoded' }, body, redirect: 'manual' }); const text = await r.text(); return { status: r.status, headers: r.headers, text }; };
const post = (path, body) => send(path, new URLSearchParams(body));
const get = async (path) => (await fetch(B + path, { headers: { connection: 'close' } })).text();
async function resumeForm(member) {
  const html=await get('/socio/'+member+'/reactivar');
  const fm={review:html.match(/name="review" value="([^"]+)"/)[1],version:html.match(/name="version" value="([^"]+)"/)[1],billing_reviewed:'1',reason:'Pago y cajas revisados por administración'};
  for(const m of html.matchAll(/name="(choice_\d+_\d+)"[^>]*>\s*<option value="([^"]+)"/g))fm[m[1]]=m[2];
  return fm;
}
let dev, stripe, passed = 0, failed = 0;
// WC_TEST_KEEP_GOING=1 reports every failing check instead of stopping at the first (later checks may then fail for the same cause).
const check = async (name, fn) => {
  if(process.env.WC_TEST_FOCUS&&passed>=4&&!name.includes(process.env.WC_TEST_FOCUS))return;
  try { await fn(); passed++; console.log('ok -', name); }
  catch (e) { if (!process.env.WC_TEST_KEEP_GOING) throw e; failed++; process.exitCode = 1; console.log('FAIL -', name, '\n', e.stack); }
};

try {
  stripe = spawn(process.execPath, [join(dir, 'test/mock-stripe.mjs')], { stdio: 'ignore', detached: process.platform !== 'win32', windowsHide: true });
  wr('d1', 'migrations', 'apply', 'DB', '--local');
  wr('d1', 'execute', 'DB', '--local', '--file', join(dir, 'test/fixtures/legacy-sample.sql'));
  dev = spawn(process.execPath, [wrangler, 'dev', '-c', cfg, '--persist-to', persist, '--port', '8790', '--ip', '127.0.0.1'], { cwd: dir, stdio: 'ignore', detached: process.platform !== 'win32', windowsHide: true });
  for (let i = 0; i < 60; i++) { try { const h = await fetch(B + '/health'); await h.text(); if (h.ok) break; } catch { /* starting */ } await new Promise(r => setTimeout(r, 1000)); }

  await check('sync is idempotent', async () => {
    const synced = await post('/sync', {});
    assert.equal(synced.status, 303, synced.text);
    assert.ok(q('SELECT COUNT(*) n FROM subscriptions')[0].n > 0, JSON.stringify(q("SELECT * FROM settings WHERE key='last_sync'")));
    const a = q('SELECT (SELECT COUNT(*) FROM members) m, (SELECT COUNT(*) FROM subscriptions) s, (SELECT COUNT(*) FROM fulfillments) f, (SELECT COUNT(*) FROM stripe_products) p')[0];
    await post('/sync', {});
    const b = q('SELECT (SELECT COUNT(*) FROM members) m, (SELECT COUNT(*) FROM subscriptions) s, (SELECT COUNT(*) FROM fulfillments) f, (SELECT COUNT(*) FROM stripe_products) p')[0];
    assert.deepEqual(a, b);
    // The app places a product by itself only when its name and its billing rhythm point to the same club
    // (Círculo Bronce and Círculo Plata, both billed every 3 months). The rest wait for a person.
    assert.deepEqual(q("SELECT product_id, club_id, relevance, mapped_by FROM stripe_products WHERE club_id IS NOT NULL ORDER BY product_id"),
      [{ product_id: 'prod_bronce', club_id: 2, relevance: 'club', mapped_by: 'auto' }, { product_id: 'prod_plata', club_id: 3, relevance: 'club', mapped_by: 'auto' }]);
    assert.equal(q("SELECT COUNT(*) n FROM audit_log WHERE who='auto' AND entity='stripe_product'")[0].n, 2, 'audited once each, not again on the second sync');
    assert.equal(q("SELECT COUNT(*) n FROM fulfillments f JOIN subscriptions s ON s.id=f.subscription_id WHERE s.stripe_subscription_id='sub_B' AND f.stripe_invoice_id IS NOT NULL")[0].n, 2, 'and its payments attach in the same sync');
  });

  await check('a product the app cannot place blocks schedules, and the home asks the team which club it is', async () => {
    const html = await get('/');
    const card = html.split('id="fuera"')[1].split('</section>')[0];
    assert.match(card, /Valeria Prueba/); assert.match(card, /Lucía Demo/);
    assert.match(card, /Sus cajas no aparecen en la lista hasta elegir su club/);
    assert.match(card, /El nombre del producto no dice de qué club es/);
    assert.match(card, /<form method="post" action="\/conciliar\/prod_mesa"><input type="hidden" name="back" value="\/">/);
    assert.doesNotMatch(card, /Mario Ejemplo|Jorge Nuevo/, 'members of a product the app placed are not a question');
    assert.match(html, /Mario Ejemplo<\/span><span class="bx-meta">Caja 2 · Círculo Bronce<\/span><span class="bx-tags"><span class="tag paid">/, 'they are in the list, paid');
  });

  await check('migration preview writes nothing', async () => {
    const before = q('SELECT COUNT(*) n FROM fulfillments')[0].n;
    const html = await get('/migracion');
    assert.match(html, /Sin coincidencia:<\/b> Sin Stripe/);
    assert.match(html, /Club de Vinos Dos Buhos/);
    assert.equal(q('SELECT COUNT(*) n FROM fulfillments')[0].n, before);
  });

  await check('import: products confirmed from legacy evidence, history preserved, repeatable', async () => {
    const body = new URLSearchParams([['product', 'prod_mesa'], ['product', 'prod_club'], ['recipe', '1:1'], ['recipe', '1:2'], ['recipe', '5:8']]);
    await send('/migracion/importar', body);
    await post('/sync', {}); // payments attach to shipments once the subscription has a club
    const v = q("SELECT f.k, f.status, f.done_on, f.method, f.handled_by, f.legacy_id, f.stripe_invoice_id FROM fulfillments f JOIN subscriptions s ON s.id=f.subscription_id WHERE s.stripe_subscription_id='sub_A' ORDER BY k");
    assert.equal(v[0].status, 'handed'); assert.equal(v[0].done_on, '2026-08-08'); assert.equal(v[0].method, 'pickup');
    assert.equal(v[0].handled_by, 'Eric Maycotte'); assert.equal(v[0].legacy_id, '1'); assert.equal(v[0].stripe_invoice_id, 'in_A1', 'payment link kept');
    const l = q("SELECT f.k, f.status, f.order_ref, f.method FROM fulfillments f JOIN subscriptions s ON s.id=f.subscription_id WHERE s.stripe_subscription_id='sub_C' AND f.status IS NOT NULL ORDER BY k");
    assert.deepEqual(l.map(x => [x.k, x.status]), [[1, 'handed'], [2, 'delivered']]);
    assert.equal(l[1].order_ref, 'OV-02072');
    const n = q('SELECT COUNT(*) n FROM fulfillments')[0].n;
    await send('/migracion/importar', body);
    assert.equal(q('SELECT COUNT(*) n FROM fulfillments')[0].n, n, 'second import adds nothing');
    assert.equal(q("SELECT COUNT(*) n FROM club_cases")[0].n, 3);
    assert.equal(q('SELECT slot FROM club_cases WHERE club_id=5')[0].slot, 8, 'August allocation stays in August');
  });

  await check("Vanessa's case: September and October owed, November upcoming", async () => {
    // Every box whose date passed is on the home screen, in the late list or among the unpaid ones.
    const sub = q("SELECT id FROM subscriptions WHERE stripe_subscription_id='sub_A'")[0].id;
    const owed = (await get('/')).split('id="proximas"')[0];
    for (const k of [2, 3]) assert.match(owed, new RegExp(`id="e${sub}-${k}"[^]*?Valeria Prueba</span><span class="bx-meta">Caja ${k} · Círculo Diamante<`), `#${k} is owed`);
    assert.doesNotMatch(owed, new RegExp(`id="e${sub}-4"`), '#4 (Nov 6) is not owed yet');
    const old = await fetch(B + '/confirmar', { redirect: 'manual', headers: { connection: 'close' } }); await old.text();
    assert.equal(old.status, 303, 'the old catch-up screen now points home');
  });

  const subA = q("SELECT id FROM subscriptions WHERE stripe_subscription_id='sub_A'")[0].id;
  await check('future shipments have no fulfill button; early fulfillment needs explicit confirmation', async () => {
    const html = await get('/');
    assert.doesNotMatch(html, new RegExp(`/envio/${subA}/4/entregar`));
    const r = await post(`/envio/${subA}/4/entregar`, { como: 'handed', version: '0', done_on: '2026-10-14', packing: 'null', override: '1', override_reason: 'x' });
    assert.equal(r.status, 400);
  });

  await check('fulfillment requires packing contents or an explicit reason, and saves everything at once', async () => {
    let r = await post(`/envio/${subA}/2/entregar`, { como: 'shipped', version: '0', done_on: '2026-10-14', packing: 'null', order_ref: 'OV-9', tracking: 'T1' });
    assert.equal(r.status, 400, 'case 2 of Diamante is undefined');
    const v0 = String(q(`SELECT version FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0]?.version ?? 0); // row exists: Stripe payment attached
    r = await post(`/envio/${subA}/2/entregar`, { como: 'shipped', version: v0, done_on: '2026-10-14', packing: 'null', order_ref: 'OV-9', tracking: 'T1', carrier: 'DHL', note: 'n', override: '1', override_reason: 'caja armada a mano' });
    assert.equal(r.status, 303);
    const f = q(`SELECT status, done_on, order_ref, tracking, carrier, note, override_reason, method, version FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0];
    assert.deepEqual([f.status, f.order_ref, f.tracking, f.carrier, f.note, f.override_reason, f.method], ['shipped', 'OV-9', 'T1', 'DHL', 'n', 'caja armada a mano', 'courier']);
  });

  await check('a second submit with the same version is refused (no double fulfillment)', async () => {
    const stale = String(q(`SELECT version FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0].version - 1);
    const r = await post(`/envio/${subA}/2/entregar`, { como: 'shipped', version: stale, done_on: '2026-10-14', override: '1', override_reason: 'x' });
    assert.equal(r.status, 409);
    assert.equal(q(`SELECT COUNT(*) n FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0].n, 1);
  });

  await check('the quick status route cannot mark shipped; reopening needs a reason and is audited', async () => {
    const r = await post(`/envio/${subA}/3/estado`, { status: 'shipped', version: String(q(`SELECT version FROM fulfillments WHERE subscription_id=${subA} AND k=3`)[0].version) });
    assert.equal(r.status, 303); assert.match(r.headers.get('location'), /entregar/);
    assert.equal(q(`SELECT COUNT(*) n FROM fulfillments WHERE subscription_id=${subA} AND k=3 AND status IS NOT NULL`)[0].n, 0);
    const v = q(`SELECT version FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0].version;
    assert.equal((await post(`/envio/${subA}/2/reabrir`, { version: String(v), reason: '' })).status, 400);
    assert.equal((await post(`/envio/${subA}/2/reabrir`, { version: String(v), reason: 'marcado por error' })).status, 303);
    const f = q(`SELECT status, order_ref FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0];
    assert.equal(f.status, null); assert.equal(f.order_ref, 'OV-9', 'details kept when reopening');
    assert.ok(q("SELECT COUNT(*) n FROM audit_log WHERE action='reabrir' AND note='marcado por error'")[0].n === 1);
  });

  await check('changing a product mapping never duplicates or overwrites fulfillments', async () => {
    const before = q('SELECT subscription_id, k, status, legacy_id FROM fulfillments ORDER BY subscription_id, k');
    await post('/conciliar/prod_club', { club_id: '2' });
    await post('/conciliar/prod_club', { club_id: '1' });
    await post('/sync', {});
    assert.deepEqual(q('SELECT subscription_id, k, status, legacy_id FROM fulfillments ORDER BY subscription_id, k').filter(r => r.status), before.filter(r => r.status));
  });

  await check('irrelevant products can be dismissed; shipment list filters and search render', async () => {
    await post('/conciliar/prod_event', { ignore: '1' });
    const html = await get('/envios?f=entregados');
    assert.match(html, /Lucía Demo/);
    assert.match(html, /recogió en bodega · por Eric Maycotte/);
  });

  await check('stale inline edits cannot overwrite newer work or its audit', async () => {
    const version = String(q(`SELECT version FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0].version);
    assert.equal((await post(`/envio/${subA}/2/ref`, { version, order_ref: 'OV-NEW', tracking: 'NEW' })).status, 303);
    const before = q('SELECT COUNT(*) n FROM audit_log')[0].n;
    assert.equal((await post(`/envio/${subA}/2/ref`, { version, order_ref: 'OV-STALE' })).status, 409);
    assert.equal(q(`SELECT order_ref FROM fulfillments WHERE subscription_id=${subA} AND k=2`)[0].order_ref, 'OV-NEW');
    assert.equal(q('SELECT COUNT(*) n FROM audit_log')[0].n, before);
  });

  await check('photo failure rolls back fulfillment and audit together', async () => {
    q("CREATE TRIGGER test_photo_failure BEFORE INSERT ON photos BEGIN SELECT RAISE(ABORT,'test photo failure'); END");
    const version = String(q(`SELECT version FROM fulfillments WHERE subscription_id=${subA} AND k=3`)[0].version);
    const before = q('SELECT COUNT(*) n FROM audit_log')[0].n;
    const fd = new FormData();
    for (const [key,value] of Object.entries({como:'handed',version,done_on:'2026-10-14',packing:'null',override:'1',override_reason:'test'})) fd.set(key,value);
    fd.set('photo',new Blob(['test'],{type:'image/jpeg'}),'test.jpg');
    const r = await fetch(B + `/envio/${subA}/3/entregar`,{method:'POST',headers:O,body:fd,redirect:'manual'}); await r.text();
    assert.equal(r.status,500);
    assert.equal(q(`SELECT status FROM fulfillments WHERE subscription_id=${subA} AND k=3`)[0].status,null);
    assert.equal(q('SELECT COUNT(*) n FROM audit_log')[0].n,before);
    q('DROP TRIGGER test_photo_failure');
  });

  await check('migration preserves a pending shipment with staff notes', async () => {
    q(`INSERT INTO fulfillments(subscription_id,k,note) VALUES (${subA},5,'staff work'); INSERT INTO legacy_shipments(legacy_id,legacy_member_id,shipment_number,status,alloc_json) VALUES ('extra','3',5,'delivered','[]')`);
    const html = await get('/migracion'); assert.match(html,/ya tiene trabajo del personal/);
    await send('/migracion/importar',new URLSearchParams());
    const f = q(`SELECT status,note,legacy_id FROM fulfillments WHERE subscription_id=${subA} AND k=5`)[0];
    assert.equal(f.status,null); assert.equal(f.note,'staff work'); assert.equal(f.legacy_id,null);
  });

  await check('normal packing confirmation preserves a historical snapshot on reopen', async () => {
    const subC = q("SELECT id FROM subscriptions WHERE stripe_subscription_id='sub_C'")[0].id;
    let f = q(`SELECT * FROM fulfillments WHERE subscription_id=${subC} AND k=1`)[0];
    const bottles = f.bottles_json;
    assert.equal((await post(`/envio/${subC}/1/reabrir`,{version:String(f.version),reason:'test correction'})).status,303);
    f = q(`SELECT * FROM fulfillments WHERE subscription_id=${subC} AND k=1`)[0];
    assert.equal(f.bottles_json,bottles);
    const form = {version:String(f.version),como:'handed',done_on:'2026-02-12',packing:bottles};
    assert.equal((await post(`/envio/${subC}/1/entregar`,form)).status,400,'packing acknowledgment required');
    assert.equal((await post(`/envio/${subC}/1/entregar`,{...form,packed:'1',packing:'null'})).status,409,'changed packing cannot slip through');
    assert.equal((await post(`/envio/${subC}/1/entregar`,{...form,packed:'1'})).status,303);
    f = q(`SELECT * FROM fulfillments WHERE subscription_id=${subC} AND k=1`)[0];
    assert.equal(f.status,'handed'); assert.equal(f.done_on,'2026-02-12');
    await post(`/envio/${subC}/1/estado`,{version:String(f.version),status:'needs_prep'});
    assert.equal(q(`SELECT status FROM fulfillments WHERE subscription_id=${subC} AND k=1`)[0].status,'handed','quick status cannot reopen completed work');
  });

  await check('delivery delay validates input, preserves the calendar, audits and can be removed', async () => {
    const path = `/envio/${subA}/6`;
    const version = () => String(q(`SELECT version FROM fulfillments WHERE subscription_id=${subA} AND k=6`)[0]?.version || 0);
    const before = q(`SELECT start_date,anchor_override FROM subscriptions WHERE id=${subA}`)[0];
    assert.match(await get(path), /Aplazar esta entrega/);
    for (const fields of [{delayed_until:'bad',delay_reason:'Viaje'}, {delayed_until:'2027-02-30',delay_reason:'Viaje'}, {delayed_until:'2027-01-06',delay_reason:'Viaje'}, {delayed_until:'2027-02-15',delay_reason:''}]) {
      assert.equal((await post(path+'/posponer',{version:version(),...fields})).status,400);
    }
    const prior = version();
    assert.equal((await post(path+'/posponer',{version:prior,delayed_until:'2027-02-15',delay_reason:'Viaje solicitado por el socio'})).status,303);
    assert.equal((await post(path+'/posponer',{version:prior,clear:'1'})).status,409);
    const html = await get(path);
    assert.match(html,/2027/); assert.match(html,/Viaje solicitado por el socio/); assert.match(html,/Aplazado por solicitud/);
    assert.deepEqual(q(`SELECT start_date,anchor_override FROM subscriptions WHERE id=${subA}`)[0],before);
    assert.match(await get(`/envio/${subA}/7`),/6 feb 2027/);
    assert.ok(q(`SELECT id FROM audit_log WHERE entity_id='${subA}:6' AND action LIKE 'aplazar entrega%'`).length);
    assert.equal((await post(path+'/posponer',{version:version(),clear:'1'})).status,303);
    assert.equal(q(`SELECT delayed_until FROM fulfillments WHERE subscription_id=${subA} AND k=6`)[0].delayed_until,null);
    const done = q(`SELECT k,version FROM fulfillments WHERE subscription_id=${subA} AND status='shipped'`)[0];
    if (done) assert.equal((await post(`/envio/${subA}/${done.k}/posponer`,{version:String(done.version),delayed_until:'2027-03-01',delay_reason:'Viaje'})).status,400);
  });

  await check('benefit use distinguishes the staff who served from the authenticated recorder', async () => {
    const member = q(`SELECT member_id FROM subscriptions WHERE id=${subA}`)[0].member_id;
    const benefit = q('SELECT id FROM club_benefits WHERE active=1 LIMIT 1')[0].id;
    const r = await post(`/socio/${member}/beneficio`,{benefit_id:String(benefit),qty:'1',used_on:'2026-10-14',handled_by:'Ángel',created_by:'forged@example.com',note:'Kit de prueba'});
    assert.equal(r.status,303);
    assert.match(r.headers.get('location'),/beneficio=1#beneficios/);
    const u=q(`SELECT * FROM benefit_uses WHERE member_id=${member} ORDER BY id DESC LIMIT 1`)[0];
    assert.equal(u.handled_by,'Ángel'); assert.equal(u.created_by,'staff@example.com'); assert.ok(u.created_at);
    const html=await get(`/socio/${member}?beneficio=1`);
    assert.match(html,/Atendido \/ entregado por: <b>Ángel/);
    assert.match(html,/Registrado por: staff@example.com/);
    const audit=q(`SELECT after_json FROM audit_log WHERE entity='member' AND entity_id='${member}' AND action LIKE 'beneficio:%' ORDER BY id DESC LIMIT 1`)[0];
    assert.equal(JSON.parse(audit.after_json).handled_by,'Ángel');
  });

  await check('signature receipt saves with staff attribution without changing delivery history', async () => {
    const before=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=1`)[0];
    const path=`/envio/${subA}/1/comprobante`;
    const html=await get(path);assert.match(html,/signature-pad/);assert.match(html,/Foto o captura de pantalla/);
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
    const fd=new FormData();for(const [k,v] of Object.entries({version:String(before.version),kind:'signature',ink:'1',recipient:'Recibe Prueba',received_on:'2026-10-14',note:'Firma de prueba'}))fd.set(k,v);
    fd.set('file',new Blob([png],{type:'image/png'}),'firma.png');
    let r=await fetch(B+path,{method:'POST',headers:O,body:fd});assert.equal(r.status,200);assert.equal((await r.json()).ok,true);
    const after=q(`SELECT * FROM fulfillments WHERE id=${before.id}`)[0];
    for(const key of ['status','done_on','delivered_on','bottles_json','order_ref','handled_by'])assert.equal(after[key],before[key],key);
    const photo=q(`SELECT id,kind,recipient,received_on,uploaded_by FROM photos WHERE fulfillment_id=${before.id} ORDER BY id DESC LIMIT 1`)[0];
    assert.equal(photo.kind,'signature');assert.equal(photo.recipient,'Recibe Prueba');assert.equal(photo.uploaded_by,'staff@example.com');
    const image=await fetch(B+`/foto/${photo.id}`);assert.equal(image.headers.get('content-type'),'image/png');assert.deepEqual(Buffer.from(await image.arrayBuffer()),png);
    r=await fetch(B+path,{method:'POST',headers:O,body:fd});assert.equal(r.status,409);await r.text();
    assert.match(await get(`/envio/${subA}/1`),/Firma de recepción/);
    assert.ok(q(`SELECT id FROM audit_log WHERE entity_id='${subA}:1' AND action='firma de recepción'`).length);
  });

  await check('receipt upload validates files and creates a record without marking an unworked shipment delivered', async () => {
    const path=`/envio/${subA}/8/comprobante`;
    const fd=new FormData();for(const [k,v] of Object.entries({version:'0',kind:'receipt',recipient:'Otra persona',received_on:'2026-10-14'}))fd.set(k,v);
    const sendReceipt=async()=>{const r=await fetch(B+path,{method:'POST',headers:O,body:fd});await r.text();return r.status};
    assert.equal(await sendReceipt(),400);
    fd.set('file',new Blob(['<svg>bad</svg>'],{type:'image/png'}),'fake.png');assert.equal(await sendReceipt(),400);
    fd.set('file',new Blob([new Uint8Array(1900001)],{type:'image/png'}),'big.png');assert.equal(await sendReceipt(),413);
    const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=','base64');
    fd.set('file',new Blob([png],{type:'image/png'}),'whatsapp.png');
    fd.set('received_on','2027-01-01');assert.equal(await sendReceipt(),400);
    fd.set('received_on','2026-10-14');fd.set('kind','signature');assert.equal(await sendReceipt(),400);
    fd.set('kind','receipt');assert.equal(await sendReceipt(),200);
    const f=q(`SELECT status,done_on,version FROM fulfillments WHERE subscription_id=${subA} AND k=8`)[0];assert.equal(f.status,null);assert.equal(f.done_on,null);assert.equal(f.version,1);
  });

  await check('preparation has expandable shipment controls and inline OV saves retain context', async () => {
    const k=6,path=`/envio/${subA}/${k}`;
    let f=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0];
    assert.equal((await post(path+'/estado',{version:String(f.version),status:'needs_prep'})).status,303);
    const html=await get('/envios?f=prep');
    assert.match(html,/aria-current="page"[^>]*href="\/envios\?f=prep"/);
    assert.match(html,/shipment-work/);assert.match(html,/Botellas a preparar/);assert.match(html,/Contacto y entrega/);
    assert.match(html,/valeria@example.com/);assert.match(html,/Guardar OV \/ guía/);assert.match(html,/Firma \/ comprobante/);
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0];
    const back=`/envios?f=prep&abrir=${subA}%3A${k}#envio-${subA}-${k}`;
    const r=await post(path+'/ref',{version:String(f.version),order_ref:'OV-PACK',tracking:'PACK-1',back});
    assert.equal(r.status,303);assert.equal(r.headers.get('location'),back);
    const opened=await get(`/envios?f=prep&abrir=${subA}%3A${k}`);
    assert.match(opened,/OV-PACK/);assert.match(opened,/ open>/);
    assert.equal(q(`SELECT status FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0].status,'needs_prep');
  });

  await check('winery holds preserve payments and can be released by pickup or shipment', async () => {
    const k=6,path=`/envio/${subA}/${k}`;
    let f=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0];
    const before={paid_on:f.paid_on,stripe_invoice_id:f.stripe_invoice_id,expected_date:f.expected_date};
    assert.equal((await post(path+'/estado',{version:String(f.version),status:'held',hold_reason:'Cliente en Nueva York'})).status,303);
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0];
    assert.equal(f.done_on,null);assert.equal(f.held_on,'2026-10-14');assert.equal(f.hold_reason,'Cliente en Nueva York');
    assert.deepEqual({paid_on:f.paid_on,stripe_invoice_id:f.stripe_invoice_id,expected_date:f.expected_date},before);
    const html=await get('/envios?f=resguardo');assert.match(html,/En resguardo en bodega/);assert.match(html,/Cliente en Nueva York/);
    const form={version:String(f.version),como:'handed',done_on:'2026-10-14',packing:'null',override:'1',override_reason:'Caja de prueba',early:'1'};
    assert.equal((await post(path+'/entregar',form)).status,303);
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0];assert.equal(f.status,'handed');assert.equal(f.hold_reason,'Cliente en Nueva York');
    await post(path+'/reabrir',{version:String(f.version),reason:'Prueba de envío por paquetería'});
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0];
    await post(path+'/estado',{version:String(f.version),status:'held',hold_reason:'Cliente en Nueva York'});
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0];
    assert.equal((await post(path+'/entregar',{...form,version:String(f.version),como:'shipped'})).status,303);
    assert.equal(q(`SELECT status FROM fulfillments WHERE subscription_id=${subA} AND k=${k}`)[0].status,'shipped');
  });

  await check('dated and indefinite holds can be edited and due holds remain held until physical release',async()=>{
    const path=`/envio/${subA}/7`,row=()=>q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=7`)[0];
    assert.equal((await post(path+'/estado',{version:'0',status:'held',hold_until:'2026-02-30'})).status,400);
    assert.equal((await post(path+'/estado',{version:'0',status:'held',hold_until:'2026-10-20'})).status,303);
    let f=row();assert.equal(f.hold_until,'2026-10-20');assert.equal(f.done_on,null);
    assert.match(await get(path),/Retener hasta \(opcional\)/);
    assert.equal((await post(path+'/estado',{version:String(f.version),status:'held',hold_until:''})).status,303);
    f=row();assert.equal(f.hold_until,null);assert.match(await get(path),/Resguardo indefinido/);
    assert.equal((await post(path+'/estado',{version:String(f.version),status:'held',hold_until:'2026-10-13'})).status,303);
    f=row();assert.equal(f.status,'held');assert.equal(f.done_on,null);assert.match(await get('/envios?f=resguardo'),/Resguardo · fecha cumplida/);
    assert.match(await get('/'),/Fecha de resguardo cumplida/);
  });

  await check('staff delivery contact corrections survive Stripe sync and reach shipment screens',async()=>{
    const member=q(`SELECT member_id FROM subscriptions WHERE id=${subA}`)[0].member_id;
    assert.equal((await post(`/socio/${member}/datos`,{contact_email:'bad',delivery_pref:'envio'})).status,400);
    assert.equal((await post(`/socio/${member}/datos`,{contact_email:'delivery@example.com',contact_phone:'+19492917105',delivery_pref:'envio',delivery_address:'Dirección de prueba',staff_note:'Entregar al transportista'})).status,303);
    await post('/sync',{});
    const m=q(`SELECT email,contact_email,contact_phone,delivery_address,delivery_pref FROM members WHERE id=${member}`)[0];
    assert.equal(m.email,'valeria@example.com');assert.equal(m.contact_email,'delivery@example.com');assert.equal(m.contact_phone,'+19492917105');assert.equal(m.delivery_pref,'envio');
    const html=await get(`/envio/${subA}/7`);assert.match(html,/Dirección de prueba/);assert.match(html,/tel:\+19492917105/);
    assert.match(await get(`/socio/${member}`),/mailto:delivery@example.com/);
  });

  await check('Inbox is the default and clears classified work until a new action becomes due',async()=>{
    const path=`/envio/${subA}/7`,card=`id="envio-${subA}-7"`,row=()=>q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} AND k=7`)[0];
    let html=await get('/envios');assert.match(html,/aria-current="page"[^>]*href="\/envios\?f=inbox"/);assert.ok(html.includes(card));
    let f=row();await post(path+'/estado',{version:String(f.version),status:'needs_prep',back:'/envios?f=inbox&clasificado=1'});
    assert.ok(!(await get('/envios')).includes(card));assert.ok((await get('/envios?f=prep')).includes(card));
    f=row();await post(path+'/estado',{version:String(f.version),status:'held',hold_until:''});
    assert.ok(!(await get('/envios')).includes(card));assert.ok((await get('/envios?f=resguardo')).includes(card));
    f=row();await post(path+'/estado',{version:String(f.version),status:'held',hold_until:'2026-10-13'});
    assert.ok((await get('/envios')).includes(card));
    q(`UPDATE subscriptions SET status='past_due' WHERE id=${subA}`);
    html=await get('/envios?f=entregados');assert.match(html,/Contactar para nueva forma de pago/);
    assert.ok(!(await get('/envios')).includes(`id="envio-${subA}-1"`),'an old completed paid box is not a new Inbox task');
  });

  await check('nonpayment suspension blocks stale delivery and benefits, survives sync, and reactivates without changing history',async()=>{
    const member=q(`SELECT member_id FROM subscriptions WHERE id=${subA}`)[0].member_id;
    const before=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} ORDER BY k`);
    const m=q(`SELECT membership_version FROM members WHERE id=${member}`)[0];
    const path=`/socio/${member}/membresia`,fm={action:'suspend',reason:'El cliente bloqueó reintentos de cobro',version:String(m.membership_version)};
    assert.equal((await post(path,{...fm,reason:''})).status,400);
    assert.equal((await post(path,fm)).status,303);
    assert.equal((await post(path,fm)).status,409);
    assert.match(await get(`/socio/${member}`),/Suspendido por falta de pago/);
    assert.match(await get(`/envio/${subA}/7`),/Preparación y entrega bloqueadas/);
    assert.equal((await post(`/envio/${subA}/7/entregar`,{version:'0',como:'handed'})).status,403);
    assert.equal((await post(`/envio/${subA}/7/estado`,{version:'0',status:'needs_prep'})).status,403);
    assert.equal((await post(`/socio/${member}/beneficio`,{})).status,403);
    assert.ok(!(await get('/envios')).includes(`id="envio-${subA}-7"`));
    assert.ok((await get('/envios?f=suspendidos')).includes(`id="envio-${subA}-7"`));
    await post('/sync',{});
    assert.ok(q(`SELECT suspended_on FROM members WHERE id=${member}`)[0].suspended_on);
    assert.deepEqual(q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} ORDER BY k`),before);
    assert.equal((await post(path,{action:'resume',reason:'Pago revisado por administración',version:String(m.membership_version+1)})).headers.get('location'),`/socio/${member}/reactivar`);
    assert.equal((await post(`/socio/${member}/reactivar`,await resumeForm(member))).status,303);
    assert.equal(q(`SELECT suspended_on FROM members WHERE id=${member}`)[0].suspended_on,null);
    const after=q(`SELECT * FROM fulfillments WHERE subscription_id=${subA} ORDER BY k`);
    for(const f of before){const a=after.find(x=>x.k===f.k);for(const key of ['status','done_on','delivered_on','stripe_invoice_id','paid_on','bottles_json'])assert.equal(a[key],f[key]);}
    assert.equal(q(`SELECT COUNT(*) n FROM audit_log WHERE entity='member' AND entity_id='${member}' AND action IN ('suspender por falta de pago','reactivar membresía')`)[0].n,2);
  });

  await check('quick benefit controls use server date and staff, prevent duplicates and enforce the remaining allowance',async()=>{
    const member=q(`SELECT member_id FROM subscriptions WHERE id=${subA}`)[0].member_id;
    const b=q(`INSERT INTO club_benefits (club_id,name,quantity,unit,period,active) VALUES (5,'Beneficio de prueba móvil',2,'personas','year',1) RETURNING id`)[0].id;
    const path=`/socio/${member}/beneficio`,key=crypto.randomUUID();
    const fm={quick:'1',benefit_id:String(b),qty:'1',request_key:key,used_on:'2000-01-01',handled_by:'forged',created_by:'forged'};
    assert.match(await get(`/socio/${member}?beneficio=1`),/benefit-plus/);
    assert.equal((await post(path,{...fm,qty:'-1'})).status,400);
    assert.equal((await post(path,fm)).status,303);
    assert.equal((await post(path,fm)).status,303);
    let rows=q(`SELECT * FROM benefit_uses WHERE benefit_id=${b}`);
    assert.equal(rows.length,1);assert.equal(rows[0].used_on,'2026-10-14');assert.equal(rows[0].created_by,'staff@example.com');assert.equal(rows[0].handled_by,'staff@example.com');
    const concurrent=await Promise.all([post(path,{...fm,request_key:crypto.randomUUID()}),post(path,{...fm,request_key:crypto.randomUUID()})]);
    assert.deepEqual(concurrent.map(r=>r.status).sort(),[303,409]);
    rows=q(`SELECT * FROM benefit_uses WHERE benefit_id=${b}`);assert.equal(rows.length,2);
    assert.equal(q(`SELECT COUNT(*) n FROM audit_log WHERE action='beneficio: Beneficio de prueba móvil'`)[0].n,2);
  });

  await check('reactivation reviews paid and unpaid boxes, refuses stale plans, and preserves the original quarterly calendar',async()=>{
    await post('/socios/nuevo',{name:'Reactivación Prueba',club_id:'1',start_date:'2026-04-14'});
    const m=q("SELECT * FROM members WHERE name='Reactivación Prueba'")[0],sub=q(`SELECT id FROM subscriptions WHERE member_id=${m.id}`)[0].id;
    q(`INSERT INTO fulfillments(subscription_id,k,status,done_on,stripe_invoice_id,paid_on) VALUES (${sub},1,'handed','2026-04-14','in_history','2026-04-14'),(${sub},2,NULL,NULL,'in_paid_review','2026-07-14')`);
    await post(`/socio/${m.id}/membresia`,{action:'suspend',reason:'Revisión de pago',version:'0'});
    const path=`/socio/${m.id}/reactivar`;
    let fm=await resumeForm(m.id);assert.equal(fm[`choice_${sub}_2`],'keep');assert.equal(fm[`choice_${sub}_3`],'block');assert.equal(fm[`choice_${sub}_1`],undefined);
    q(`UPDATE fulfillments SET version=version+1 WHERE subscription_id=${sub} AND k=2`);
    assert.equal((await post(path,fm)).status,409);assert.ok(q(`SELECT suspended_on FROM members WHERE id=${m.id}`)[0].suspended_on);
    fm=await resumeForm(m.id);
    assert.equal((await post(path,{...fm,[`choice_${sub}_3`]:'exception'})).status,400);
    assert.equal((await post(path,{...fm,[`choice_${sub}_2`]:'prepare'})).status,303);
    let f=q(`SELECT * FROM fulfillments WHERE subscription_id=${sub} AND k=2`)[0];assert.equal(f.status,'needs_prep');assert.equal(f.done_on,null);assert.equal(f.stripe_invoice_id,'in_paid_review');
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${sub} AND k=3`)[0];assert.equal(f.payment_blocked,1);
    assert.equal((await post(`/envio/${sub}/3/entregar`,{})).status,403);
    assert.ok((await get('/envios?f=cobro')).includes(`id="envio-${sub}-3"`));
    assert.ok(!(await get('/envios')).includes(`id="envio-${sub}-3"`));
    assert.match(await get(`/socio/${m.id}`),/14 ene 2027/);
    q(`UPDATE fulfillments SET stripe_invoice_id='in_resolved',paid_on='2026-10-14' WHERE subscription_id=${sub} AND k=3`);
    assert.ok(!(await get('/envios?f=cobro')).includes(`id="envio-${sub}-3"`));
    assert.ok((await get('/envios')).includes(`id="envio-${sub}-3"`));
    q(`INSERT INTO fulfillments(subscription_id,k,status) VALUES (${sub},4,'needs_prep')`);
    await post(`/socio/${m.id}/membresia`,{action:'suspend',reason:'Nuevo acuerdo',version:'2'});
    fm=await resumeForm(m.id);
    const decisions={...fm,[`choice_${sub}_2`]:'skip',[`note_${sub}_2`]:'El socio no desea esta caja',[`choice_${sub}_4`]:'exception',[`note_${sub}_4`]:'Cortesía autorizada por administración'};
    assert.equal((await post(path,decisions)).status,303);
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${sub} AND k=2`)[0];assert.equal(f.status,'skipped');assert.equal(f.stripe_invoice_id,'in_paid_review');assert.equal(f.done_on,null);
    f=q(`SELECT * FROM fulfillments WHERE subscription_id=${sub} AND k=4`)[0];assert.equal(f.payment_release_reason,'Cortesía autorizada por administración');assert.equal(f.paid_on,null);
    assert.match(await get(`/envio/${sub}/4`),/Entrega autorizada como excepción/);
    assert.equal(q(`SELECT status FROM fulfillments WHERE subscription_id=${sub} AND k=1`)[0].status,'handed');
  });

  await check('payment contact is a yellow stage distinct from suspension and preserves paid boxes and history',async()=>{
    await post('/socios/nuevo',{name:'Seguimiento Prueba',club_id:'1',start_date:'2026-04-14'});
    const m=q("SELECT * FROM members WHERE name='Seguimiento Prueba'")[0],sub=q(`SELECT id FROM subscriptions WHERE member_id=${m.id}`)[0].id,path=`/socio/${m.id}/membresia`;
    q(`INSERT INTO fulfillments(subscription_id,k,status,done_on,stripe_invoice_id,paid_on) VALUES (${sub},1,'handed','2026-04-14','in_history_contact','2026-04-14'),(${sub},2,NULL,NULL,'in_paid_contact','2026-07-14')`);
    const before=q(`SELECT * FROM fulfillments WHERE subscription_id=${sub} ORDER BY k`);
    assert.equal((await post(path,{action:'contact',reason:'Aún no contactado; solicitar otra forma de pago',version:'0'})).status,303);
    let member=q(`SELECT * FROM members WHERE id=${m.id}`)[0];assert.equal(member.suspended_on,null);assert.ok(member.payment_followup_on);
    assert.deepEqual(q(`SELECT * FROM fulfillments WHERE subscription_id=${sub} ORDER BY k`),before);
    assert.match(await get(`/socio/${m.id}`),/Contactar para nueva forma de pago/);
    assert.ok((await get('/envios?f=contactar')).includes(`id="envio-${sub}-3"`));
    assert.ok(!(await get('/envios?f=suspendidos')).includes(`id="envio-${sub}-3"`));
    assert.equal((await post(`/envio/${sub}/3/entregar`,{})).status,403);
    assert.equal((await post(`/envio/${sub}/2/estado`,{status:'needs_prep',version:String(q(`SELECT version FROM fulfillments WHERE subscription_id=${sub} AND k=2`)[0].version)})).status,303,'paid box remains available');
    assert.equal((await post(path,{action:'suspend',reason:'El cliente bloqueó el pago',version:'1'})).status,303);
    assert.equal((await post(`/envio/${sub}/2/estado`,{status:'ready',version:'1'})).status,403);
    assert.equal((await post(path,{action:'contact',reason:'Corregir clasificación: todavía no se contactó al socio',version:'2'})).status,303);
    member=q(`SELECT * FROM members WHERE id=${m.id}`)[0];assert.equal(member.suspended_on,null);assert.ok(member.payment_followup_on);
    assert.equal(q(`SELECT status FROM fulfillments WHERE subscription_id=${sub} AND k=1`)[0].status,'handed');
    assert.equal((await post(path,{action:'clear_contact',reason:'Seguimiento resuelto',version:'3'})).status,303);
    assert.equal(q(`SELECT payment_followup_on FROM members WHERE id=${m.id}`)[0].payment_followup_on,null);
  });

  await check('bulk calculated deliveries are disabled', async () => {
    const before = q('SELECT COUNT(*) n FROM fulfillments WHERE status IS NOT NULL')[0].n;
    assert.equal((await post(`/suscripcion/${subA}/historico`,{before:'2026-10-14'})).status,400);
    assert.equal(q('SELECT COUNT(*) n FROM fulfillments WHERE status IS NOT NULL')[0].n,before);
  });

  await check('member view, calendar and avisos render; quick log records one box with an audit and refuses repeats or future dates', async () => {
    const socios = await get('/socios?f=todos');
    assert.match(socios, /class="pills"/);
    assert.match(await get('/calendario'), /Semana del/);
    assert.match(await get('/avisos'), /<h1>Avisos<\/h1>/);
    const open = [...socios.matchAll(/action="\/envio\/(\d+)\/(\d+)\/rapido"/g)].map(m => [m[1], m[2]])
      .find(([s, k]) => !q(`SELECT status FROM fulfillments WHERE subscription_id=${s} AND k=${k} AND status IS NOT NULL`).length);
    assert.ok(open, 'an open box offers the quick form');
    const [s, k] = open, path = `/envio/${s}/${k}/rapido`;
    const version = String(q(`SELECT version FROM fulfillments WHERE subscription_id=${s} AND k=${k}`)[0]?.version || 0);
    assert.equal((await post(path, { version, como: 'pickup', done_on: '2099-01-01', back: '/socios' })).status, 400, 'future date refused');
    const r = await post(path, { version, como: 'pickup', done_on: '2026-10-10', order_ref: 'OV-RAPIDO', back: '/socios' });
    assert.equal(r.status, 303); assert.match(r.headers.get('location'), /^\/socios\?ok=\d+#e/);
    const f = q(`SELECT * FROM fulfillments WHERE subscription_id=${s} AND k=${k}`)[0];
    assert.equal(f.status, 'handed'); assert.equal(f.done_on, '2026-10-10'); assert.equal(f.order_ref, 'OV-RAPIDO'); assert.equal(f.method, 'pickup');
    assert.ok(q(`SELECT COUNT(*) n FROM audit_log WHERE entity='fulfillment' AND entity_id='${s}:${k}' AND action LIKE '%registro rápido%'`)[0].n >= 1);
    assert.equal((await post(path, { version: String(f.version), como: 'pickup', done_on: '2026-10-11', back: '/socios' })).status, 400, 'already recorded');
  });

  await check('a member who quit can come back on a chosen restart date; the old stage stays as history', async () => {
    const made = await post('/socios/nuevo', { name: 'Regreso Prueba', club_id: '2', start_date: '2026-01-05', delivery_pref: 'recoge' });
    const id = made.headers.get('location').match(/\/socio\/(\d+)/)[1];
    const oldSub = q(`SELECT id FROM subscriptions WHERE member_id=${id}`)[0].id;
    assert.equal((await post(`/socio/${id}/regreso`, { club_id: '3', start_date: '2026-10-20' })).status, 400, 'refused while the membership is active');
    assert.equal((await post(`/suscripcion/${oldSub}/terminar`, { ended_on: '2026-06-01' })).status, 303);
    assert.match(await get(`/socio/${id}`), /Registrar regreso/);
    assert.equal((await post(`/socio/${id}/regreso`, { club_id: '3', start_date: '2026-05-01' })).status, 400, 'restart before the old end is refused');
    const r = await post(`/socio/${id}/regreso`, { club_id: '3', start_date: '2026-10-20', note: 'pagó en tienda' });
    assert.equal(r.status, 303); assert.equal(r.headers.get('location'), `/socio/${id}?regreso=2026-10-20`);
    const subs = q(`SELECT * FROM subscriptions WHERE member_id=${id} ORDER BY id`);
    assert.equal(subs.length, 2); assert.equal(subs[0].status, 'manual_ended'); assert.equal(subs[1].start_date, '2026-10-20'); assert.equal(subs[1].club_id_override, 3);
    assert.ok(q(`SELECT COUNT(*) n FROM audit_log WHERE action='regreso al club' AND entity_id='${id}'`)[0].n === 1);
    const page = await get(`/socio/${id}`);
    assert.match(page, /Etapa actual/); assert.match(page, /Etapa anterior/); assert.match(page, /Regresó/); assert.doesNotMatch(page, /Registrar regreso/);
    assert.match(await get('/socios?f=todos&q=regreso'), /Regresó/);
    assert.equal((await post(`/socio/${id}/regreso`, { club_id: '3', start_date: '2026-10-25' })).status, 400, 'no second active stage');
  });

  await check('each box records the signed-in person, and Actividad lists it by person', async () => {
    const socios = await get('/socios?f=todos');
    const open = [...socios.matchAll(/action="\/envio\/(\d+)\/(\d+)\/rapido"/g)].map(m => [m[1], m[2]])
      .find(([s, k]) => !q(`SELECT status FROM fulfillments WHERE subscription_id=${s} AND k=${k} AND status IS NOT NULL`).length);
    const [s, k] = open;
    const version = String(q(`SELECT version FROM fulfillments WHERE subscription_id=${s} AND k=${k}`)[0]?.version || 0);
    const r = await fetch(B + `/envio/${s}/${k}/rapido`, { method: 'POST', redirect: 'manual', headers: { ...O, cookie: 'devuser=michael@dosbuhos.com', 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ version, como: 'courier', done_on: '2026-10-12', back: '/socios' }) });
    await r.text(); assert.equal(r.status, 303);
    assert.equal(q(`SELECT updated_by FROM fulfillments WHERE subscription_id=${s} AND k=${k}`)[0].updated_by, 'michael@dosbuhos.com');
    assert.equal(q(`SELECT who FROM audit_log WHERE entity='fulfillment' AND entity_id='${s}:${k}' ORDER BY id DESC LIMIT 1`)[0].who, 'michael@dosbuhos.com');
    const act = await get('/actividad?quien=michael%40dosbuhos.com');
    assert.match(act, /michael@dosbuhos\.com/); assert.match(act, /Marcó la caja #\d+ como “enviado”/);
    assert.match(await get('/socios?f=todos'), /Registró<\/dt><dd>michael@dosbuhos\.com/);
  });

  await check('lists carry one button per open box; handing over through /estado still opens the reviewed form', async () => {
    const html = await get('/');
    const m = html.match(/data-u="\/envio\/(\d+)\/(\d+)\/actualizar" data-v="(\d+)" data-back="\/" data-mode="full"/);
    assert.ok(m, 'open boxes carry the answer sheet'); assert.doesNotMatch(html, /<select name="status"/, 'no status dropdowns on the list');
    const r = await post(`/envio/${m[1]}/${m[2]}/estado`, { version: m[3], status: 'handed', back: '/' });
    assert.equal(r.status, 303); assert.equal(r.headers.get('location'), `/envio/${m[1]}/${m[2]}/entregar?como=handed&back=%2F`);
  });

  // ---------- socio que regresó (new Stripe customer after suspension) ----------
  const mock = (path) => fetch('http://127.0.0.1:8788' + path, { headers: { connection: 'close' } }).then(r => r.text());
  const asStaff = { cookie: 'devuser=michael@dosbuhos.com' };
  const getAs = async (path, headers = {}) => { const r = await fetch(B + path, { headers: { connection: 'close', ...headers }, redirect: 'manual' }); return { status: r.status, headers: r.headers, text: await r.text() }; };
  const postAs = async (path, body, headers = {}) => { const r = await fetch(B + path, { method: 'POST', headers: { ...O, ...headers, 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(body), redirect: 'manual' }); return { status: r.status, headers: r.headers, text: await r.text() }; };
  const returnForm = (html) => {
    const fm = {};
    for (const m of html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)) fm[m[1]] = m[2].replace(/&amp;/g, '&');
    for (const m of html.matchAll(/name="(choice_\d+_\d+)"[^>]*>\s*<option value="([^"]+)"/g)) fm[m[1]] = m[2];
    for (const n of ['restart', 'deliver_on']) { const v = html.match(new RegExp(`name="${n}" value="([^"]*)"`)); if (v) fm[n] = v[1]; }
    return fm;
  };
  let rosa, joel;
  await check('a member who comes back under a new Stripe customer is attached, and the next sync does not recreate the duplicate', async () => {
    await mock('/__stage?n=1'); await post('/sync', {});
    rosa = q("SELECT id, membership_version FROM members WHERE stripe_customer_id='cus_R1'")[0];
    joel = q("SELECT id, membership_version FROM members WHERE stripe_customer_id='cus_J1'")[0];
    for (const m of [rosa, joel]) assert.equal((await post(`/socio/${m.id}/membresia`, { action: 'suspend', reason: 'Canceló y dejó de pagar', version: String(m.membership_version) })).status, 303);
    q(`UPDATE members SET suspended_on='2026-10-01' WHERE id IN (${rosa.id},${joel.id})`);
    // Joel's second record exists from before customer matching (like production #28).
    q("INSERT INTO members (stripe_customer_id, name, email) VALUES ('cus_J2','joel prueba tapia ','joel.nuevo@example.com')");
    const before = q('SELECT COUNT(*) n FROM members')[0].n;
    await mock('/__stage?n=2'); await post('/sync', {});
    assert.equal(q('SELECT COUNT(*) n FROM members')[0].n, before, 'no member created for the new customer');
    assert.equal(q("SELECT member_id FROM subscriptions WHERE stripe_subscription_id='sub_R2'")[0].member_id, rosa.id);
    assert.deepEqual(q("SELECT member_id, matched_by FROM member_customers WHERE stripe_customer_id='cus_R2'")[0], { member_id: rosa.id, matched_by: 'name' });
    assert.equal(q(`SELECT COUNT(*) n FROM audit_log WHERE action='socio reconocido en Stripe' AND entity_id='${rosa.id}'`)[0].n, 1);
    await post('/sync', {});
    assert.equal(q('SELECT COUNT(*) n FROM members')[0].n, before, 'the next sync does not recreate it');
    assert.equal(q("SELECT member_id FROM subscriptions WHERE stripe_subscription_id='sub_R2'")[0].member_id, rosa.id);
    assert.equal(q('SELECT COUNT(*) n FROM member_customers')[0].n, 1);
    assert.ok(q("SELECT f.paid_on FROM fulfillments f JOIN subscriptions s ON s.id=f.subscription_id WHERE s.stripe_subscription_id='sub_R2' AND f.k=1")[0].paid_on);
  });

  await check('the member page shows the return banner and a plain-words Stripe history; only managers get the dashboard link', async () => {
    const page = (await getAs(`/socio/${rosa.id}`, asStaff)).text;
    assert.match(page, /Volvió a suscribirse el 10 oct 2026 · pagado en Stripe/);
    assert.match(page, /href="\/socio\/\d+\/reactivar">Reactivar y programar envíos/);
    assert.match(page, /Historial en Stripe/); assert.match(page, /Al corriente · último pago 10 oct 2026 · \$3,170/);
    for (const row of [/Se suscribió de nuevo/, /Pagó \$3,170/, /Pago falló/, /Suscripción anterior cancelada/]) assert.match(page, row);
    assert.doesNotMatch(page, /dashboard\.stripe\.com\/(subscriptions|customers)/); assert.doesNotMatch(page, /Abrir en Stripe|Revisar suscripción en Stripe/);
    assert.match(await get(`/socio/${rosa.id}`), /Abrir en Stripe/);
  });

  await check('staff complete an evidence-backed return on one screen; without Stripe proof they are refused', async () => {
    const pedro = q("SELECT id, membership_version FROM members WHERE stripe_customer_id='cus_D'")[0];
    assert.equal((await post(`/socio/${pedro.id}/membresia`, { action: 'suspend', reason: 'Sin pago', version: String(pedro.membership_version) })).status, 303);
    assert.doesNotMatch((await getAs(`/socio/${pedro.id}`, asStaff)).text, /Volvió a suscribirse/);
    assert.equal((await getAs(`/socio/${pedro.id}/reactivar`, asStaff)).status, 403);
    const screen = await getAs(`/socio/${rosa.id}/reactivar`, asStaff);
    assert.equal(screen.status, 200);
    assert.match(screen.text, /name="restart" value="2026-10-10"/); assert.match(screen.text, /Próxima caja · Envío #1/); assert.match(screen.text, /Al corriente/);
    assert.doesNotMatch(screen.text, /value="exception"/, 'exceptions stay with managers');
    const fm = returnForm(screen.text);
    assert.equal((await postAs(`/socio/${pedro.id}/reactivar`, { ...fm, version: String(pedro.membership_version + 1) }, asStaff)).status, 403, 'forged evidence is re-checked against Stripe');
    assert.equal((await postAs(`/socio/${pedro.id}/reactivar`, { billing_reviewed: '1', reason: 'x', review: 'x', version: String(pedro.membership_version + 1) }, asStaff)).status, 403, 'manual reactivation stays manager-only');
    assert.ok(q(`SELECT suspended_on FROM members WHERE id=${pedro.id}`)[0].suspended_on);
    assert.equal((await postAs(`/socio/${rosa.id}/reactivar`, { ...fm, deliver_on: '2026-10-05' }, asStaff)).status, 400, 'box date before its due date');
    const r = await postAs(`/socio/${rosa.id}/reactivar`, { ...fm, deliver_on: '2026-10-24' }, asStaff);
    assert.equal(r.status, 303, r.text); assert.equal(r.headers.get('location'), `/socio/${rosa.id}?regreso=2026-10-10#calendario`);
    assert.equal(q(`SELECT suspended_on FROM members WHERE id=${rosa.id}`)[0].suspended_on, null);
    const f1 = q("SELECT f.* FROM fulfillments f JOIN subscriptions s ON s.id=f.subscription_id WHERE s.stripe_subscription_id='sub_R2' AND f.k=1")[0];
    assert.equal(f1.delayed_until, '2026-10-24'); assert.ok(f1.paid_on); assert.equal(f1.updated_by, 'michael@dosbuhos.com');
    const a = q(`SELECT who, after_json FROM audit_log WHERE entity='member' AND entity_id='${rosa.id}' AND action='reactivar membresía' ORDER BY id DESC LIMIT 1`)[0];
    assert.equal(a.who, 'michael@dosbuhos.com'); assert.match(a.after_json, /"mode":"stripe"/); assert.match(a.after_json, /"stripe_subscription_id":"sub_R2"/); assert.match(a.after_json, /"by_role":"staff"/);
    const after = (await getAs(r.headers.get("location").split("#")[0], asStaff)).text;
    assert.match(after, /Regreso registrado/); assert.doesNotMatch(after, /Volvió a suscribirse el/); assert.doesNotMatch(after, /Suspendido por falta de pago/);
    assert.equal((await postAs(`/socio/${rosa.id}/reactivar`, fm, asStaff)).status, 403, 'a second submit finds nothing to prove');
  });

  await check('the return flow absorbs an existing duplicate record softly and audits it', async () => {
    const dup = q("SELECT id FROM members WHERE stripe_customer_id='cus_J2'")[0].id;
    const page = (await getAs(`/socio/${joel.id}`, asStaff)).text;
    assert.match(page, new RegExp(`href="/socio/${dup}">#${dup} joel prueba tapia</a> · Se une a esta ficha al reactivar`));
    assert.match(page, /Volvió a suscribirse el 12 oct 2026 · pagado en Stripe/);
    const screen = await getAs(`/socio/${joel.id}/reactivar`, asStaff);
    assert.match(screen.text, /es este mismo socio/);
    const r = await postAs(`/socio/${joel.id}/reactivar`, returnForm(screen.text), asStaff);
    assert.equal(r.status, 303, r.text);
    assert.equal(q("SELECT member_id FROM subscriptions WHERE stripe_subscription_id='sub_J2'")[0].member_id, joel.id);
    assert.equal(q(`SELECT merged_into FROM members WHERE id=${dup}`)[0].merged_into, joel.id);
    assert.equal(q("SELECT member_id FROM member_customers WHERE stripe_customer_id='cus_J2'")[0].member_id, joel.id);
    assert.equal(q(`SELECT COUNT(*) n FROM audit_log WHERE action='unir registro duplicado' AND entity_id='${joel.id}' AND who='michael@dosbuhos.com'`)[0].n, 1);
    assert.equal(q(`SELECT suspended_on FROM members WHERE id=${joel.id}`)[0].suspended_on, null);
    const hidden = await getAs(`/socio/${dup}`, asStaff);
    assert.equal(hidden.status, 303); assert.equal(hidden.headers.get('location'), `/socio/${joel.id}`);
    assert.doesNotMatch(await get('/socios/lista'), new RegExp(`href="/socio/${dup}"`));
    assert.match((await getAs(`/socio/${joel.id}`, asStaff)).text, /Etapa actual/);
    const n = q('SELECT COUNT(*) n FROM members')[0].n; await post('/sync', {});
    assert.equal(q('SELECT COUNT(*) n FROM members')[0].n, n);
    assert.equal(q("SELECT member_id FROM subscriptions WHERE stripe_subscription_id='sub_J2'")[0].member_id, joel.id);
  });

  await check('the Stripe history falls back to synced data when Stripe errors', async () => {
    await mock('/__fail?on=1');
    try {
      const lucia = q("SELECT id FROM members WHERE stripe_customer_id='cus_C'")[0].id;
      const page = await get(`/socio/${lucia}`);
      assert.match(page, /Historial en Stripe/); assert.match(page, /Datos de la última sincronización/);
      assert.match(page, /Pagó \$3,170/); assert.match(page, /Al corriente · último pago 12 feb 2026/);
    } finally { await mock('/__fail?on=0'); }
  });

  await check('the answer sheet: still pending with a reason, held at the winery, gone, undo, and a note on an unpaid box', async () => {
    const html = await get('/');
    const boxes = [...html.matchAll(/data-u="\/envio\/(\d+)\/(\d+)\/actualizar" data-v="(\d+)" data-back="\/" data-mode="(full|nota)"[^>]*data-held="(\d)"/g)].map(m => ({ s: m[1], k: m[2], v: m[3], mode: m[4], held: m[5] }));
    const full = boxes.find(b => b.mode === 'full' && b.held === '0');
    assert.ok(full, 'a paid box whose date passed is waiting for an answer');
    const path = `/envio/${full.s}/${full.k}`, row = () => q(`SELECT * FROM fulfillments WHERE subscription_id=${full.s} AND k=${full.k}`)[0];
    const act = (fields) => post(path + '/actualizar', { back: '/', ...fields });
    assert.equal((await act({ version: full.v, que: '' })).status, 400);
    assert.equal((await act({ version: full.v, que: 'pendiente', note: '' })).status, 400, 'a reason is required');
    let r = await act({ version: full.v, que: 'pendiente', note: 'Viene por ella el sábado' });
    assert.equal(r.status, 303); assert.match(r.headers.get('location'), /^\/\?ok=\d+#e\d+-\d+$/);
    let f = row();
    assert.deepEqual([f.status, f.note, f.note_by, f.done_on], ['needs_prep', 'Viene por ella el sábado', 'staff@example.com', null]); assert.ok(f.note_at);
    assert.match(await get('/'), /Viene por ella el sábado <i>/);
    assert.equal((await act({ version: full.v, que: 'bodega' })).status, 409, 'a stale sheet cannot overwrite');
    assert.equal((await act({ version: String(f.version), que: 'bodega', hold_until: '2026-02-30' })).status, 400);
    assert.equal((await act({ version: String(f.version), que: 'bodega', hold_until: '2026-11-01', note: 'Pidió que se la guardemos' })).status, 303);
    f = row();
    assert.deepEqual([f.status, f.hold_until, f.hold_reason, f.done_on], ['held', '2026-11-01', 'Pidió que se la guardemos', null]);
    assert.match(await get('/'), /id="bodega"[^]*Pidió que se la guardemos/);
    assert.equal((await act({ version: String(f.version), que: 'salio', como: 'pickup', done_on: '2027-01-01' })).status, 400, 'no future dates');
    assert.equal((await act({ version: String(f.version), que: 'salio', como: 'pickup' })).status, 400, 'a real date is required');
    r = await act({ version: String(f.version), que: 'salio', como: 'courier', done_on: '2026-10-13', tracking: 'PX-1' });
    assert.equal(r.status, 303);
    f = row();
    assert.deepEqual([f.status, f.done_on, f.method, f.tracking, f.handled_by], ['shipped', '2026-10-13', 'courier', 'PX-1', 'staff@example.com']);
    const undo = r.headers.get('location').match(/ok=(\d+)/)[1];
    assert.match(await get('/?ok=' + undo), new RegExp(`action="/deshacer/${undo}"`));
    assert.equal((await post('/deshacer/' + undo, {})).status, 303);
    f = row();
    assert.deepEqual([f.status, f.done_on, f.tracking, f.hold_reason], ['held', null, null, 'Pidió que se la guardemos'], 'undo puts the box back on hold');
    const unpaid = boxes.find(b => b.mode === 'nota');
    if (unpaid) {
      const before = q(`SELECT status, done_on FROM fulfillments WHERE subscription_id=${unpaid.s} AND k=${unpaid.k}`)[0] || { status: null, done_on: null };
      assert.equal((await post(`/envio/${unpaid.s}/${unpaid.k}/actualizar`, { back: '/', version: unpaid.v, que: 'nota', note: 'Está de viaje; al volver arregla su tarjeta' })).status, 303);
      const g = q(`SELECT status, done_on, note, note_by FROM fulfillments WHERE subscription_id=${unpaid.s} AND k=${unpaid.k}`)[0];
      assert.deepEqual([g.status, g.done_on, g.note, g.note_by], [before.status, before.done_on, 'Está de viaje; al volver arregla su tarjeta', 'staff@example.com'], 'a note changes nothing else');
      assert.match(await get('/'), /id="sinpago"[^]*Está de viaje; al volver arregla su tarjeta/);
    }
  });

  await check('Más and Equipo: who opened the app and who recorded boxes', async () => {
    assert.match(await get('/mas'), /Por resolver/);
    const eq = await get('/equipo');
    assert.match(eq, /<h1>Equipo<\/h1>/); assert.match(eq, /Última visita: /); assert.match(eq, /Último registro: /);
    assert.ok(q("SELECT hits FROM visits WHERE who='staff@example.com'")[0].hits > 10, 'page views are counted per person and day');
  });

  await check('the club question: the app places what is clear, the team answers the rest from the home, with undo', async () => {
    await mock('/__stage?n=3'); await post('/sync', {});
    const prod = (id) => q(`SELECT club_id, relevance, mapped_by FROM stripe_products WHERE product_id='${id}'`)[0];
    const paidBoxes = (sid) => q(`SELECT f.k, f.stripe_invoice_id FROM fulfillments f JOIN subscriptions s ON s.id=f.subscription_id WHERE s.stripe_subscription_id='${sid}' AND f.stripe_invoice_id IS NOT NULL`);
    const cardOf = (html) => html.includes('id="fuera"') ? html.split('id="fuera"')[1].split('</section>')[0] : '';
    // Named Oro and billed monthly like Oro: nobody is asked, and the payment is on the box.
    assert.deepEqual(prod('prod_oro'), { club_id: 4, relevance: 'club', mapped_by: 'auto' });
    assert.deepEqual(paidBoxes('sub_O'), [{ k: 1, stripe_invoice_id: 'in_O1' }]);
    assert.deepEqual([prod('prod_cava').club_id, prod('prod_plata_mes').club_id], [null, null], 'a name that says nothing, or a name the billing contradicts, is not decided by the app');
    let home = (await getAs('/', asStaff)).text, card = cardOf(home);
    assert.match(home, /Omar Oro<\/span><span class="bx-meta">Caja 1 · Círculo Oro<\/span><span class="bx-tags"><span class="tag paid">/);
    assert.doesNotMatch(card, /Omar Oro/);
    assert.match(card, /<p class="ask-who">Nora Nueva<\/p>[^]*?Suscripción en Stripe: <b>Membresía Cava<\/b>, \$2,800 MXN con cobro mensual\.[^]*?El nombre del producto no dice de qué club es\./);
    assert.match(card, /<p class="ask-who">Quique Mensual<\/p>[^]*?El nombre dice Círculo Plata, pero el cobro mensual no coincide: ese club es trimestral\./);
    assert.match(card, /action="\/conciliar\/prod_plata_mes">[^]*?<b>Círculo Plata<\/b><small>12 botellas · trimestral<\/small><\/span><i class="tag plain">Lo dice el nombre<\/i>/);
    assert.doesNotMatch(card, /href="\/conciliar/, 'staff answer on the home, not on the admin screen');
    // Staff answer the open question; "not a club product" and "review again" stay with managers.
    assert.equal((await postAs('/conciliar/prod_cava', { ignore: '1' }, asStaff)).status, 403);
    assert.equal((await postAs('/conciliar/prod_oro', { reset: '1' }, asStaff)).status, 403);
    assert.equal((await postAs('/conciliar/prod_oro', { club_id: '2', back: '/' }, asStaff)).status, 403, 'an answer that exists is not theirs to change');
    assert.equal((await postAs('/conciliar/prod_cava', { club_id: '99', back: '/' }, asStaff)).status, 400);
    assert.deepEqual([prod('prod_cava').club_id, prod('prod_oro').club_id], [null, 4]);
    const r = await postAs('/conciliar/prod_cava', { club_id: '2', back: '/' }, asStaff);
    assert.equal(r.status, 303); assert.match(r.headers.get('location'), /^\/\?club=\d+$/);
    assert.deepEqual(prod('prod_cava'), { club_id: 2, relevance: 'club', mapped_by: 'michael@dosbuhos.com' });
    assert.deepEqual(paidBoxes('sub_N'), [{ k: 1, stripe_invoice_id: 'in_N1' }], 'the payment Stripe already had is attached before the page comes back');
    home = (await getAs(r.headers.get('location'), asStaff)).text;
    const toast = r.headers.get('location').match(/club=(\d+)/)[1];
    assert.match(home, new RegExp(`<b>Nora Nueva:</b> Círculo Bronce\\. Sus cajas ya están en la lista\\.</span>\\s*<form method="post" action="/deshacer/${toast}">`));
    assert.match(home, /Nora Nueva<\/span><span class="bx-meta">Caja 1 · Círculo Bronce<\/span><span class="bx-tags"><span class="tag paid">/);
    assert.doesNotMatch(cardOf(home), /Nora Nueva/);
    assert.doesNotMatch((await get('/?club=' + toast)), /action="\/deshacer\//, 'the toast is only for the person who answered');
    // Undo puts the question back, as one a person has to answer.
    assert.equal((await postAs('/deshacer/' + toast, {}, asStaff)).status, 303);
    assert.deepEqual(prod('prod_cava'), { club_id: null, relevance: 'review', mapped_by: 'michael@dosbuhos.com' });
    assert.match(cardOf((await getAs('/', asStaff)).text), /Nora Nueva/);
    assert.equal((await postAs('/deshacer/' + toast, {}, asStaff)).status, 200, 'nothing left to undo'); assert.equal(prod('prod_cava').club_id, null);
    assert.equal((await postAs('/conciliar/prod_cava', { club_id: '2', back: '/' }, asStaff)).status, 303);
    // The admin screen: staff can confirm an open product there too; only managers see "No es del club".
    const adminAsStaff = (await getAs('/conciliar', asStaff)).text, admin = await get('/conciliar');
    assert.match(adminAsStaff, /action="\/conciliar\/prod_plata_mes"><input type="hidden" name="club_id" value="3"><button class="btn sm">Confirmar: Círculo Plata/);
    assert.doesNotMatch(adminAsStaff, /name="ignore"/); assert.match(admin, /name="ignore"/);
    assert.match(admin, /id="p-prod_oro">[^]*?Asignado por la app: el nombre del producto y el cobro coinciden con este club\./);
    // A manager sends an app-placed product back to review: the app asks from then on and never re-decides it.
    assert.equal((await post('/conciliar/prod_oro', { reset: '1' })).status, 303);
    await post('/sync', {});
    assert.deepEqual([prod('prod_oro').club_id, prod('prod_oro').relevance], [null, 'review']);
    card = cardOf((await getAs('/', asStaff)).text);
    assert.match(card, /<p class="ask-who">Omar Oro<\/p>[^]*?Está marcado para que lo decida una persona\.[^]*?<b>Círculo Oro<\/b><small>6 botellas · mensual<\/small><\/span><i class="tag plain">Lo dice el nombre<\/i>/);
    // A product nobody answered for that is clear is settled the moment anyone opens the home, without waiting for the sync.
    q("UPDATE stripe_products SET relevance=NULL, mapped_by=NULL WHERE product_id='prod_oro'");
    const autos = q("SELECT COUNT(*) n FROM audit_log WHERE who='auto' AND entity='stripe_product' AND entity_id='prod_oro'")[0].n;
    home = (await getAs('/', asStaff)).text;
    assert.deepEqual(prod('prod_oro'), { club_id: 4, relevance: 'club', mapped_by: 'auto' });
    assert.equal(q("SELECT COUNT(*) n FROM audit_log WHERE who='auto' AND entity='stripe_product' AND entity_id='prod_oro'")[0].n, autos + 1);
    assert.doesNotMatch(cardOf(home), /Omar Oro/); assert.match(home, /Omar Oro<\/span><span class="bx-meta">Caja 1 · Círculo Oro</);
    assert.match(await get('/avisos'), /1 socio sin club asignado[^]*?Quique Mensual/); assert.match(await get('/avisos'), /href="\/#fuera"/);
  });

  console.log(`\n${passed} integration checks passed${failed ? `, ${failed} failed` : ''}`);
} catch (e) {
  console.error('FAILED:', e.stack, e.cause?.code || e.cause?.message || ''); process.exitCode = 1;
} finally {
  for (const child of [dev, stripe]) if (child?.pid) {
    try { if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); else process.kill(-child.pid); } catch { /* already gone */ }
  }
  rmSync(persist, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); rmSync(cfg, { force: true });
}
