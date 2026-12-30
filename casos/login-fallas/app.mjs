// Entrada con tres fallas: clave en texto plano, sin freno a los intentos, y delata si el usuario existe.
import { createServer } from 'node:http';
const PORT = +process.argv[2] || 4101;
const usuarios = { ana: 'ana123', beto: 'beto123' }; // FALLA: claves en texto plano
const leer = req => new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => r(new URLSearchParams(b))); });
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (u.pathname === '/entrar' && req.method === 'POST') {
    const d = await leer(req), usuario = d.get('usuario'), clave = d.get('clave');
    if (!(usuario in usuarios)) return res.writeHead(404).end('ese usuario no existe');   // FALLA: delata al usuario
    if (usuarios[usuario] !== clave) return res.writeHead(401).end('clave incorrecta');    // FALLA: sin límite de intentos
    return res.writeHead(200).end('bienvenida ' + usuario);
  }
  res.writeHead(404).end('no');
}).listen(PORT, '127.0.0.1', () => console.log('listo', PORT));
