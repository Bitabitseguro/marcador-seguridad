// Perfiles: /perfil/:id no revisa de quién es. FALLA: un cliente ve el de otro (IDOR).
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4105;
const perfiles = { 1: { dueno: 'ana', correo: 'ana@ej.com', tarjeta: '4111' }, 2: { dueno: 'beto', correo: 'beto@ej.com', tarjeta: '5222' } };
createServer((req, res) => {
  const u = new URL(req.url, 'http://x'); const quien = (req.headers.cookie || '').match(/s=(\w+)/)?.[1];
  const m = u.pathname.match(/^\/perfil\/(\d+)$/);
  if (m) { const p = perfiles[m[1]]; if (!p) return res.writeHead(404).end('{}');
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify(p)); } // FALLA: no compara p.dueno con quien
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
