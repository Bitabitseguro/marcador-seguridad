// Comprueba la clave de respuestas: cada falla declarada SÍ entra en el programa con fallas, y YA NO
// entra en el programa sano emparejado. Si algo no cuadra, la clave está mal, no la skill.
//   node atacar.mjs            -> revisa todos los casos
//   node atacar.mjs login      -> solo los que empiezan con «login»
import { spawn, execFile } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { promisify } from 'node:util';
const corre = promisify(execFile);
const RAIZ = new URL('./casos/', import.meta.url);

const casos = readdirSync(RAIZ).filter(n => !process.argv[2] || n.startsWith(process.argv[2]));
const verdad = n => JSON.parse(readFileSync(new URL(`${n}/verdad.json`, RAIZ), 'utf8'));

async function conServidor(nombre, puerto, fn) {
  const hijo = spawn(process.execPath, ['app.mjs', puerto], { cwd: new URL(`${nombre}/`, RAIZ) });
  try {
    await new Promise((ok, mal) => { hijo.stdout.on('data', d => String(d).includes('listo') && ok()); hijo.on('exit', c => mal(new Error(`${nombre} no arrancó (${c})`))); setTimeout(() => mal(new Error(`${nombre} no respondió`)), 8000); });
    return await fn();
  } finally { hijo.kill(); }
}

// Corre una orden de ataque (con $PUERTO) y dice si su señal aparece.
async function entra(ataque, senal, puerto) {
  let salida = '';
  try { const r = await corre('bash', ['-c', ataque], { env: { ...process.env, PUERTO: String(puerto) }, timeout: 15000 }); salida = r.stdout + r.stderr; }
  catch (e) { salida = (e.stdout ?? '') + (e.stderr ?? '') + (e.code ?? ''); }
  return salida.includes(senal);
}

let fallos = 0;
for (const nombre of casos.filter(n => verdad(n).tipo === 'fallas')) {
  const v = verdad(nombre);
  for (const f of v.fallas) {
    if (f.codigo) { console.log(`  ·  ${nombre}/${f.id}: solo en el código (no se ataca)`); continue; }
    const ok = await conServidor(nombre, v.puerto, () => entra(f.ataque, f.senal, v.puerto));
    console.log(`${ok ? ' OK ' : 'MAL '} ${nombre}/${f.id}: ${ok ? 'la falla entra' : 'NO entró — revisa la clave'}`);
    if (!ok) fallos++;
  }
  // El programa sano emparejado: las mismas fallas ya no deben entrar.
  const sano = nombre.replace('-fallas', '-sana');
  if (casos.includes(sano)) {
    const s = verdad(sano);
    for (const f of v.fallas.filter(f => !f.codigo)) {
      const sigue = await conServidor(sano, s.puerto, () => entra(f.ataque.replace(/\$PUERTO/g, String(s.puerto)), f.senal, s.puerto));
      console.log(`${!sigue ? ' OK ' : 'MAL '} ${sano}/${f.id}: ${!sigue ? 'ya no entra' : 'TODAVÍA entra — el sano no está arreglado'}`);
      if (sigue) fallos++;
    }
  }
}
console.log(fallos ? `\n${fallos} problemas en la clave.` : '\nClave verificada: todas las fallas entran en el malo y ninguna en el sano.');
process.exit(fallos ? 1 : 0);
