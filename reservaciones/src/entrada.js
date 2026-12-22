// Wrangler's entry point: the Worker (src/worker.js), the background job that makes flyers (src/flyer-flujo.js) and
// the prepaid-income door Growth Terminal reads (src/prepagos-rpc.js).
// They are kept apart so the tests can load worker.js without the Workers-only modules the job needs.
export { default } from './worker.js';
export { FlyerFlujo } from './flyer-flujo.js';
// Growth Terminal reads the day's prepaid income through this, so both apps count it the same way.
export { PrepagosRead } from './prepagos-rpc.js';
export { ConversionesGoogle } from './conversiones-google-rpc.js';
