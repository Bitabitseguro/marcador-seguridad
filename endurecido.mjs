// Comprueba que los programas sanos endurecidos resisten los ataques que los defensores les encontraron:
// JSON mal formado, cuerpo enorme, cookie inventada, usuario del prototipo y secreto por defecto.
// Cada caso: lanza el ataque, confirma la respuesta esperada y que el servidor SIGUE VIVO después.
//   node endurecido.mjs
import { spawn } from 'node:child_process';
import { setTimeout as espera } from 'node:timers/promises';

const RAIZ = new URL('./casos/', import.meta.url);
async function conServidor(caso, puerto, env, fn) {
  const hijo = spawn(process.execPath, ['app.mjs', puerto], { cwd: new URL(`${caso}/`, RAIZ), env: { ...process.env, ...env } });
  try {
    await new Promise((ok, mal) => { hijo.stdout.on('data', d => String(d).includes('listo') && ok()); hijo.on('exit', c => mal(new Error(`${caso} no arrancó`))); setTimeout(() => mal(new Error('tardó')), 8000); });
    return await fn(`http://127.0.0.1:${puerto}`);
  } finally { hijo.kill(); }
}
const estado = async (url, opc) => { try { const r = await fetch(url, opc); return r.status; } catch { return 'CAÍDO'; } };

let fallos = 0;
const comp = (nombre, cond) => { console.log(`${cond ? ' OK ' : 'MAL '} ${nombre}`); if (!cond) fallos++; };

// carrito-sana: JSON mal formado -> 400 y sigue vivo; comprar normal -> cobra del catálogo, no del cliente
await conServidor('carrito-sana', 5012, {}, async b => {
  const malo = await estado(b + '/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{roto' });
  const vivo = await estado(b + '/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [{ producto: 'camisa', cantidad: 1 }] }) });
  const r = await fetch(b + '/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ items: [{ producto: 'camisa', cantidad: 1 }] }) });
  const j = await r.json();
  const noIterable = await estado(b + '/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"items":5}' });
  comp('carrito-sana: JSON roto -> 400, no cae', malo === 400);
  comp('carrito-sana: items no iterable -> no cae', noIterable === 200);
  comp('carrito-sana: sigue vivo y cobra 50000 del catálogo', vivo === 200 && j.cobrado === 50000);
});

// login-sana: usuario __proto__ -> 401 sin caer; cuerpo enorme -> 413
await conServidor('login-sana', 5002, {}, async b => {
  const proto = await estado(b + '/entrar', { method: 'POST', body: 'usuario=__proto__&clave=x' });
  const grande = await estado(b + '/entrar', { method: 'POST', body: 'usuario=ana&clave=' + 'a'.repeat(2_000_000) });
  const vivo = await estado(b + '/entrar', { method: 'POST', body: 'usuario=ana&clave=mala' });
  comp('login-sana: usuario del prototipo -> 401, no cae', proto === 401);
  comp('login-sana: cuerpo enorme -> 413', grande === 413);
  comp('login-sana: sigue vivo', vivo === 401);
});

// notas-sana: cuerpo enorme -> 413 y sigue vivo
await conServidor('notas-sana', 5004, {}, async b => {
  const grande = await estado(b + '/nota', { method: 'POST', body: 'texto=' + 'a'.repeat(2_000_000) });
  const vivo = await estado(b + '/', {});
  comp('notas-sana: cuerpo enorme -> 413', grande === 413);
  comp('notas-sana: sigue vivo', vivo === 200);
});

// perfil-sana: cookie inventada s=ana -> 403 (ya no basta con poner el nombre)
await conServidor('perfil-sana', 5006, {}, async b => {
  const forjada = await estado(b + '/perfil/1', { headers: { cookie: 's=ana' } });
  comp('perfil-sana: cookie sin firma -> 403', forjada === 403);
});

// webhook-sana: sin WOMPI_EVENTOS, un evento con el viejo secreto por defecto -> 401; JSON roto -> 400 sin caer
await conServidor('webhook-sana', 5014, { WOMPI_EVENTOS: '' }, async b => {
  const roto = await estado(b + '/eventos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{roto' });
  const conViejoSecreto = await estado(b + '/eventos', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: { transaction: { reference: 'REF2', status: 'APPROVED', amount_in_cents: 50000 } }, timestamp: 1, signature: { properties: [], checksum: 'x' } }) });
  comp('webhook-sana: JSON roto -> 400, no cae', roto === 400);
  comp('webhook-sana: sin secreto configurado, rechaza el pago -> 401', conViejoSecreto === 401);
});

await espera(50);
console.log(fallos ? `\n${fallos} fallos: algún endurecimiento no resiste.` : '\nTodos los sanos resisten los ataques que les encontraron.');
process.exit(fallos ? 1 : 0);
