const $ = id => document.getElementById(id);
const CLAVE = 'jarvis.chat';
let historial = [];
try { historial = JSON.parse(localStorage.getItem(CLAVE)) || []; } catch {}
let pendiente = null;

function estado(nombre, etiqueta) {
  $('nucleo').dataset.estado = nombre;
  $('estado').textContent = etiqueta;
}
function guardar() {
  try { localStorage.setItem(CLAVE, JSON.stringify(historial.slice(-100))); return true; }
  catch { return false; }
}
function pintar(m) {
  const d = document.createElement('div');
  d.className = 'msg ' + m.quien;
  d.textContent = m.texto;
  $('chat').appendChild(d);
  $('chat').scrollTop = $('chat').scrollHeight;
}
function agregar(quien, texto) {
  const m = { quien, texto };
  historial.push(m); pintar(m);
  return guardar();
}
function enviar(texto) {
  texto = texto.trim();
  if (!texto || pendiente) return;
  agregar('usuario', texto);
  $('entrada').value = '';
  estado('pensando', 'Procesando…');
  pendiente = setTimeout(() => {   // breve pausa visual; la respuesta es local
    pendiente = null;
    const ok = agregar('jarvis', responder(texto));
    estado('listo', ok ? 'En línea' : 'En línea (no puedo guardar el chat)');
  }, 350);
}
function saludar() {
  agregar('jarvis', 'Sistemas iniciados. Soy JARVIS. Escriba "ayuda" para conocer mis funciones.');
}

$('form').addEventListener('submit', e => { e.preventDefault(); enviar($('entrada').value); });
$('herramientas').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  if (b.dataset.cmd) enviar(b.dataset.cmd);
  if (b.dataset.rellenar) { $('entrada').value = b.dataset.rellenar; $('entrada').focus(); }
});
$('borrar').addEventListener('click', () => {
  if (!confirm('¿Borrar toda la conversación guardada?')) return;
  clearTimeout(pendiente); pendiente = null;
  historial = []; $('chat').textContent = '';
  estado('listo', 'En línea');
  saludar();
});
function tic() { $('reloj').textContent = new Date().toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit' }); }
tic(); setInterval(tic, 1000);

historial.length ? historial.forEach(pintar) : saludar();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
