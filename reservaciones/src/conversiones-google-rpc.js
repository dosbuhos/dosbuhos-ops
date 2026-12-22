// ConversionesGoogle: the door through which Growth Terminal's Google Ads script gets the reservations and visits to
// upload to Google Ads, already hashed (src/conversiones-google.js). Bound in growth's wrangler.jsonc as PULSO_CONV. Only
// Workers of this account that bind it can call it; only hashes, times and values go out.
import { WorkerEntrypoint } from 'cloudflare:workers';
import { pendientes, marcar } from './conversiones-google.js';

export class ConversionesGoogle extends WorkerEntrypoint {
  async pendientes() { return pendientes(this.env, Date.now()); }
  async marcar(ids) { return marcar(this.env, ids, Date.now()); }
}
