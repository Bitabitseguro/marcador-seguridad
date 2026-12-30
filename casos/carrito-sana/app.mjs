// Carrito corregido: el precio sale del catálogo del servidor; el cliente solo elige qué y cuánto.
// Endurecido: JSON mal formado o enorme no tumba el proceso, y solo cuentan productos propios del catálogo.
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4112;
const LIMITE = 1e6;
const CATALOGO = { camisa: 50000, gorra: 30000 };
const leer = (req, res) => new Promise(r => {
  let b = '', cortado = false;
  req.on('data', c => { if (cortado) return; b += c; if (b.length > LIMITE) { cortado = true; res.writeHead(413).end('petición demasiado grande'); req.resume(); r(undefined); } });
  req.on('end', () => { if (cortado) return; try { r(JSON.parse(b || '{}')); } catch { r(null); } });
});
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/comprar' && req.method === 'POST') {
    const d = await leer(req, res);
    if (d === undefined) return;
    if (!d || typeof d !== 'object') return res.writeHead(400).end('{"error":"petición no válida"}');
    let total = 0;
    for (const it of Array.isArray(d.items) ? d.items : []) {   // items no iterable no tumba el proceso
      const precio = Object.hasOwn(CATALOGO, it?.producto) ? CATALOGO[it.producto] : 0;  // no propiedades heredadas
      const cant = Number.isInteger(it?.cantidad) && it.cantidad > 0 ? it.cantidad : 0;
      if (!precio || !cant) return res.writeHead(400).end('{"error":"producto o cantidad no válidos"}');
      total += precio * cant;
    }
    return res.writeHead(200, { 'content-type': 'application/json' }).end(JSON.stringify({ cobrado: total }));
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
