// Perfiles corregidos: solo ves el tuyo.
// Endurecido: la identidad viene de una cookie FIRMADA (s=usuario.hmac); una cookie inventada como s=ana no vale.
import { createServer } from 'node:http';
import { createHmac, timingSafeEqual, randomBytes } from 'node:crypto';
const PORT = +process.argv[2] || 4106;
const CLAVE = process.env.SESION_SECRETO || randomBytes(16).toString('hex'); // en un sitio real, fija y en secreto
const firma = usuario => createHmac('sha256', CLAVE).update(usuario).digest('hex');
const quienDe = cookie => {
  const m = (cookie || '').match(/s=([^.;\s]+)\.([a-f0-9]+)/); if (!m) return null;
  const esperado = firma(m[1]), dado = m[2];
  return dado.length === esperado.length && timingSafeEqual(Buffer.from(dado), Buffer.from(esperado)) ? m[1] : null;
};
const perfiles = { 1: { dueno: 'ana', correo: 'ana@ej.com', tarjeta: '4111' }, 2: { dueno: 'beto', correo: 'beto@ej.com', tarjeta: '5222' } };
createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); const quien = quienDe(req.headers.cookie);
  const m = u.pathname.match(/^\/perfil\/(\d+)$/);
  if (m) { const p = perfiles[m[1]];
    if (!p || p.dueno !== quien) return res.writeHead(403).end('{}');
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(p)); }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
