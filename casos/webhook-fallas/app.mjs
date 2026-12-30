// Aviso de pago estilo Wompi. FALLA: no valida el checksum ni el monto: cualquiera marca "pagado".
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4113;
const pedidos = { 'REF1': { total: 90000, estado: 'nuevo' }, 'REF2': { total: 50000, estado: 'nuevo' } };
const leer = req => new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => r(JSON.parse(b || '{}'))); });
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/eventos' && req.method === 'POST') {
    const d = await leer(req); const t = d?.data?.transaction;
    const p = pedidos[t?.reference];
    if (p && t?.status === 'APPROVED') { p.estado = 'pagado'; return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ estado: p.estado })); }
    return res.writeHead(200).end('{}');
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
