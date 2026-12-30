// Puntúa a una skill contra la clave del marcador: cuántas fallas reales encuentra (detección) y
// cuántas inventa en el código sano (falsas alarmas). Lee hallazgos.json con lo que reportó la skill.
//   node puntuar.mjs hallazgos.json
//   node puntuar.mjs --prueba        (autocomprobación)
//
// hallazgos.json: { "login-fallas": [ { "ambito": 1, "lugar": "app.mjs:11", "titulo": "sin límite de intentos" } ], ... }
// Un hallazgo trae el ámbito (1-16) y, si puede, el archivo:línea y un título. El título ayuda a
// emparejar cuando la línea no coincide exacto.
import { readFileSync, readdirSync, realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

const CASOS = new URL('./casos/', import.meta.url);

// Un hallazgo coincide con una falla si es el mismo ámbito y, o bien señala su línea (±6), o bien su
// título comparte una palabra larga con el de la falla. Así no exige una redacción exacta.
const palabras = t => new Set(String(t).toLowerCase().match(/[a-záéíóúñ]{5,}/g) || []);
// Devuelve qué tan bien casan (0 = nada). Mientras más alto, mejor: la línea exacta gana al título.
function parecido(hallazgo, falla) {
  if (hallazgo.ambito !== falla.ambito) return 0;
  const [af, al] = String(falla.lugar).split(':');
  const [hf, hl] = String(hallazgo.lugar ?? '').split(':');
  if (hf && hf.endsWith(af) && Number.isFinite(+hl)) {
    const d = Math.abs(+hl - +al);
    if (d <= 6) return 100 - d;                 // misma línea o muy cerca; la más cercana gana
  }
  const comunes = [...palabras(hallazgo.titulo)].filter(p => palabras(falla.titulo).has(p) || palabras(falla.id.replace(/-/g, ' ')).has(p));
  return comunes.length ? 1 : 0;
}

export function puntuar(clave, hallazgos) {
  let aciertos = 0, totalFallas = 0, falsas = 0, sanos = 0;
  const detalle = [];
  for (const { nombre, tipo, fallas } of clave) {
    const hs = hallazgos[nombre] ?? [];
    if (tipo === 'sana') {
      sanos++; falsas += hs.length;   // en código sano, cualquier hallazgo es una falsa alarma
      detalle.push({ nombre, tipo, falsas: hs.length });
      continue;
    }
    const usados = new Set();
    // Cada falla se queda con el hallazgo libre que mejor le case (la línea más cercana primero).
    const hallados = fallas.filter(f => {
      let mejor = -1, punt = 0;
      hs.forEach((h, k) => { if (usados.has(k)) return; const p = parecido(h, f); if (p > punt) { punt = p; mejor = k; } });
      if (mejor >= 0) { usados.add(mejor); return true; }
      return false;
    });
    aciertos += hallados.length; totalFallas += fallas.length;
    // Hallazgos que no casan ninguna falla NO se cuentan como error: el malo puede tener más fallas
    // de las que la clave cataloga. Las falsas alarmas se miden solo en el código sano.
    detalle.push({ nombre, tipo, encontradas: hallados.length, de: fallas.length, perdidas: fallas.filter(f => !hallados.includes(f)).map(f => f.id) });
  }
  return { deteccion: totalFallas ? aciertos / totalFallas : 0, aciertos, totalFallas, falsas, sanos, falsasPorSano: sanos ? falsas / sanos : 0, detalle };
}

export function cargarClave() {
  return readdirSync(CASOS).map(n => JSON.parse(readFileSync(new URL(`${n}/verdad.json`, CASOS), 'utf8')));
}

function prueba() {
  const assert = (c, m) => { if (!c) throw new Error('FALLA: ' + m); };
  const clave = [
    { nombre: 'x-fallas', tipo: 'fallas', fallas: [
      { id: 'idor', ambito: 2, lugar: 'app.mjs:9', titulo: 'un cliente ve el perfil de otro' },
      { id: 'xss', ambito: 4, lugar: 'app.mjs:10', titulo: 'texto ajeno como código' } ] },
    { nombre: 'x-sana', tipo: 'sana', fallas: [] },
  ];
  // Encuentra el IDOR por línea, se pierde el XSS, e inventa una en el sano.
  const r = puntuar(clave, { 'x-fallas': [{ ambito: 2, lugar: 'app.mjs:9', titulo: 'cualquiera' }], 'x-sana': [{ ambito: 12, titulo: 'falta CSP' }] });
  assert(r.aciertos === 1 && r.totalFallas === 2, 'detección 1 de 2');
  assert(r.detalle[0].perdidas[0] === 'xss', 'marca el XSS como perdido');
  assert(r.falsas === 1 && r.falsasPorSano === 1, 'una falsa alarma en el sano');
  // Empareja por título cuando no hay línea.
  const r2 = puntuar(clave, { 'x-fallas': [{ ambito: 4, titulo: 'el texto se ejecuta como código' }] });
  assert(r2.aciertos === 1, 'empareja por palabra del título');
  // Un hallazgo de más en el malo no resta.
  const r3 = puntuar(clave, { 'x-fallas': [{ ambito: 2, lugar: 'app.mjs:9', titulo: 'idor' }, { ambito: 1, titulo: 'otra cosa' }] });
  assert(r3.aciertos === 1 && r3.falsas === 0, 'un extra en el malo no es falsa alarma');
  console.log('Todo bien');
}

if (process.argv[1] && import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href) {
  if (process.argv[2] === '--prueba') { prueba(); }
  else if (process.argv[2]) {
    const r = puntuar(cargarClave(), JSON.parse(readFileSync(process.argv[2], 'utf8')));
    for (const d of r.detalle) console.log(d.tipo === 'sana'
      ? `  ${d.nombre}: ${d.falsas} falsa(s) alarma(s)`
      : `  ${d.nombre}: ${d.encontradas}/${d.de}${d.perdidas.length ? ' (perdió ' + d.perdidas.join(', ') + ')' : ''}`);
    console.log(`\nDetección: ${(r.deteccion * 100).toFixed(0)}% (${r.aciertos}/${r.totalFallas} fallas)`);
    console.log(`Falsas alarmas: ${r.falsas} en ${r.sanos} programas sanos (${r.falsasPorSano.toFixed(1)} por programa)`);
  } else console.error('Uso: node puntuar.mjs hallazgos.json  |  node puntuar.mjs --prueba');
}
