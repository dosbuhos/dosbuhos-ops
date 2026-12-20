// Wrangler's entry point: the Worker (src/worker.js) plus the background job that makes flyers (src/flyer-flujo.js).
// They are kept apart so the tests can load worker.js without the Workers-only modules the job needs.
export { default } from './worker.js';
export { FlyerFlujo } from './flyer-flujo.js';
