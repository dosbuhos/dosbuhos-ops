// Reservations and visits for Google Ads' enhanced conversions for leads (Eric, 22 Dec 2026). Pulso hashes them
// (reservaciones/src/conversiones-google.js); Growth only passes them to its Google Ads script, which uploads them as an
// offline-conversion file, and passes back which ones it uploaded. Nothing is stored here.
export interface ConversionRow { id: string; accion: string; em: string; ph: string; at: string; valor: number }
export interface ConversionReader {
  pendientes(): Promise<ConversionRow[]>;
  marcar(ids: string[]): Promise<{ marcados: number }>;
}
