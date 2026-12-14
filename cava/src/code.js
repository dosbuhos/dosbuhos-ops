// A short code for the rack map from a new wine's name and vintage: 'Pouilly-Fuissé' 2023 → PF23, unique.
export function makeCode(name, vintage, taken) {
  const words = String(name).normalize('NFD').replace(/[̀-ͯ]/g, '').toUpperCase().replace(/[^A-Z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
  let base = (words.length > 1 ? words.slice(0, 3).map((w) => w[0]).join('') : (words[0] || 'W').slice(0, 3)) || 'W';
  const yy = (String(vintage).match(/\d{4}/) || [''])[0].slice(2);
  let code = base + yy, n = 2;
  while (taken.has(code)) code = base + yy + '-' + n++;
  return code;
}

