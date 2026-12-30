// Notas corregidas: el texto se muestra como texto, nunca como código.
// Endurecido: cuerpo con límite de tamaño.
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4104;
const LIMITE = 1e6;
const notas = [];
const esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const leer = (req, res) => new Promise(r => {
  let b = '', cortado = false;
  req.on('data', c => { if (cortado) return; b += c; if (b.length > LIMITE) { cortado = true; res.writeHead(413).end('petición demasiado grande'); req.resume(); r(undefined); } });
  req.on('end', () => { if (!cortado) r(new URLSearchParams(b)); });
});
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/nota' && req.method === 'POST') {
    const d = await leer(req, res);
    if (d === undefined) return;
    notas.push(d.get('texto') || ''); return res.writeHead(302, { location: '/' }).end();
  }
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'content-security-policy': "default-src 'self'" });
  res.end('<h1>Notas</h1>' + notas.map(n => `<p>${esc(n)}</p>`).join(''));
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
