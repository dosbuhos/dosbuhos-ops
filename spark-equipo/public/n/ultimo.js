// The contact saved last in this visit (who, day, account, note, next step), so the screen it lands on can offer to correct it.
let u = null;
export const ponUltimo = (c) => { u = c; };
export const ultimo = () => u;
