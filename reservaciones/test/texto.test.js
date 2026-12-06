import { test } from 'node:test';
import assert from 'node:assert/strict';
import { nombrePropio, notaLimpia } from '../src/texto.js';

test('names are capitalised the way a person writes them, and a name typed with care is left alone', () => {
  const casos = [['maggie bolin', 'Maggie Bolin'], ['JOHN SMITH', 'John Smith'], ['juan de la o', 'Juan de la O'], ['MARÍA DE LOS ÁNGELES GARCÍA-LÓPEZ', 'María de los Ángeles García-López'],
    ["o'brien patrick", "O'Brien Patrick"], ['mcdonald ronald', 'McDonald Ronald'], ['Juan PEREZ', 'Juan Perez'], ['BNI San Miguel', 'BNI San Miguel'], ['LaToya Jackson', 'LaToya Jackson'],
    ['ricardo moreno ,', 'Ricardo Moreno'], [' ana  maria ', 'Ana Maria'], ['henry viii', 'Henry VIII'], ['juan@correo.com', 'juan@correo.com'], ['', ''], [null, '']];
  for (const [a, b] of casos) assert.equal(nombrePropio(a), b, a);
});

test('notes get tidy spacing and a capital to start each sentence, nothing invented', () => {
  assert.equal(notaLimpia('aniversario.Mesa junto a la ventana'), 'Aniversario. Mesa junto a la ventana');
  assert.equal(notaLimpia('CUMPLEAÑOS DE MI ESPOSA, TRAEMOS PASTEL'), 'Cumpleaños de mi esposa, traemos pastel');
  assert.equal(notaLimpia('alergia a nueces ,sin gluten'), 'Alergia a nueces, sin gluten');
  assert.equal(notaLimpia('we are celebrating our anniversary .table by the window please'), 'We are celebrating our anniversary. Table by the window please');
  assert.equal(notaLimpia('llegamos a las 2 p.m. venimos con un perro'), 'Llegamos a las 2 p.m. venimos con un perro');
  assert.equal(notaLimpia('precio 1,500 pesos'), 'Precio 1,500 pesos');
  assert.equal(notaLimpia('¿pueden tener silla para bebé ?'), '¿Pueden tener silla para bebé?');
});
