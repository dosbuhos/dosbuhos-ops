-- Staging tables for the sheet sync. The sync used to delete the sheet's copy and insert it again in batches of 90, so a
-- read in between saw part of the contacts. Now it fills these first and swaps them in with one batch (one transaction).
CREATE TABLE IF NOT EXISTS activity_nuevo (
  persona TEXT NOT NULL, fecha TEXT NOT NULL,
  zona TEXT, cuenta TEXT, tipo TEXT, distribuidor TEXT, actividad TEXT, medio TEXT, etapa TEXT,
  contacto TEXT, telefono TEXT, muestras TEXT, resultado TEXT, siguiente_paso TEXT, proximo TEXT, pedido TEXT,
  registrado TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS distribuidores_nuevo (
  nombre TEXT NOT NULL, plaza TEXT NOT NULL DEFAULT '', zona TEXT NOT NULL DEFAULT '', tipo TEXT NOT NULL DEFAULT '',
  estado TEXT NOT NULL DEFAULT '', contacto TEXT NOT NULL DEFAULT '', telefono TEXT NOT NULL DEFAULT '', email TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT '', avance TEXT NOT NULL DEFAULT '', siguiente TEXT NOT NULL DEFAULT '',
  ultimo TEXT NOT NULL DEFAULT '', proximo TEXT NOT NULL DEFAULT '', motivo TEXT NOT NULL DEFAULT '',
  linea TEXT NOT NULL DEFAULT '', responsable TEXT NOT NULL DEFAULT '', notas TEXT NOT NULL DEFAULT ''
);
