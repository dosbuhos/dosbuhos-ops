// What the kit reads from the app itself (see diseno/kit/datos.py): the outline of every state with its sales zone, and
// the public list of awards. Hand-written: in Node (the tests) the file is read from disk, in the browser it is fetched.
import { PREMIOS } from '../../marca.js';

const aqui = (rel) => new URL(rel, import.meta.url);
const leer = async (rel) => (typeof window === 'undefined'
  ? JSON.parse(await (await import('node:fs/promises')).readFile(aqui(rel), 'utf8'))
  : (await fetch(aqui(rel))).json());
const ESTADOS = await leer('../../estados.json');

export const estados = () => ESTADOS;
export const premios = () => PREMIOS;
