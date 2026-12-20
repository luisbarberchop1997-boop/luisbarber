// ===== Configuración (edita aquí) =====
const WHATSAPP = '51903404152'; // código de país + número
const CALENDAR_BOOKING_URL = 'https://calendar.app.google/ihG14SafprjF8eAs7'; // Enlace público de reservas de Luis.
const SERVICES = [
  { id: 'clasico', name: 'Corte clásico', price: 25, desc: 'El de siempre, limpio y prolijo, con acabado a navaja en los bordes.' },
  { id: 'corte', name: 'Corte', price: 30, desc: 'Fade, crop o el estilo que traigas en foto. Lo adaptamos a ti.' },
  { id: 'barba', name: 'Corte + barba', price: 40, desc: 'Corte completo y barba perfilada con máquina y navaja.' },
  { id: 'full', name: 'Corte + barba + mascarilla negra', price: 50, desc: 'El servicio completo: corte, barba y mascarilla negra para la piel.', featured: true },
];
const HOURS = [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20]; // Inicios cada hora; la última cita puede terminar a las 9 p. m.
const DAYS_AHEAD = 14;
const CLOSED_WEEKDAYS = []; // p. ej. [0] para cerrar los domingos

// ===== Utilidades =====
const $ = (s) => document.querySelector(s);
const waUrl = (text) => `https://wa.me/${WHATSAPP}` + (text ? `?text=${encodeURIComponent(text)}` : '');
const fmtHour = (h) => `${((h + 11) % 12) + 1}:00 ${h < 12 ? 'a. m.' : 'p. m.'}`;
const DOW = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const MON = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
const fmtLong = (d) => d.toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long' }).replace(/^./, (c) => c.toUpperCase());

// Enlaces de WhatsApp
document.querySelectorAll('.wa-link').forEach((a) => (a.href = waUrl('Hola Luis, quiero hacer una consulta.')));

const calendarPlaceholder = $('#calendarBookingPlaceholder');
const calendarFrame = $('#calendarBookingFrame');
const calendarOpenLink = $('#calendarBookingLink');
if (CALENDAR_BOOKING_URL) {
  try {
    const bookingUrl = new URL(CALENDAR_BOOKING_URL);
    if (bookingUrl.protocol !== 'https:' || !['calendar.google.com', 'calendar.app.google'].includes(bookingUrl.hostname)) {
      throw new Error('El enlace debe ser una URL segura de Google Calendar.');
    }
    calendarOpenLink.href = bookingUrl.href;
    calendarOpenLink.textContent = 'Reservar en Google Calendar';
    calendarOpenLink.hidden = false;
    calendarPlaceholder.hidden = true;
    if (bookingUrl.hostname === 'calendar.google.com' && /\/embed\/?$/.test(bookingUrl.pathname)) {
      calendarFrame.src = bookingUrl.href;
      calendarFrame.hidden = false;
    }
  } catch (error) {
    calendarPlaceholder.textContent = 'No se pudo cargar el enlace de Google Calendar. Escríbele a Luis por WhatsApp.';
  }
}

// Menú móvil
const menuBtn = $('#menuBtn'), links = $('#links');
menuBtn.addEventListener('click', () => {
  const open = links.classList.toggle('open');
  menuBtn.setAttribute('aria-expanded', open);
});
links.addEventListener('click', (e) => { if (e.target.tagName === 'A') { links.classList.remove('open'); menuBtn.setAttribute('aria-expanded', false); } });

// Si falta una foto (p. ej. las de Meta AI aún no descargadas), usa una de la galería
const G = window.GALLERY || [];
document.querySelectorAll('.hero-photo img, .portrait img').forEach((img, k) => {
  img.addEventListener('error', () => { if (G[k]) img.src = G[k].src; }, { once: true });
  if (img.complete && !img.naturalWidth && G[k]) img.src = G[k].src;
});
document.querySelectorAll('.hero-bg, .hero-logo, .brand img, .foot img').forEach((img) => {
  const hide = () => (img.style.display = 'none');
  img.addEventListener('error', hide, { once: true });
  if (img.complete && !img.naturalWidth) hide();
});

// ===== Precios =====
$('#prices').innerHTML = SERVICES.map((s) => `
  <article class="price${s.featured ? ' featured' : ''}">
    <h3>${s.name}</h3>
    <p>${s.desc}</p>
    <b>S/${s.price}</b>
    <a href="#agenda" class="btn btn-ghost" data-svc="${s.id}">Agendar</a>
  </article>`).join('');
$('#prices').addEventListener('click', (e) => { const id = e.target.dataset.svc; if (id) pick('svc', id); });

// ===== Agenda =====
const state = { svc: 'corte', day: null, hour: null };

$('#svcOpts').innerHTML = SERVICES.map((s) =>
  `<button type="button" class="chip" data-svc="${s.id}">${s.name}<small>S/${s.price}</small></button>`).join('');

const days = [];
const today = new Date(); today.setHours(0, 0, 0, 0);
for (let i = 0; days.length < DAYS_AHEAD && i < 60; i++) {
  const d = new Date(today); d.setDate(today.getDate() + i);
  if (!CLOSED_WEEKDAYS.includes(d.getDay())) days.push(d);
}
$('#days').innerHTML = days.map((d, i) =>
  `<button type="button" class="chip day" data-day="${i}"><small>${DOW[d.getDay()]}</small><b>${d.getDate()}</b><small>${MON[d.getMonth()]}</small></button>`).join('');

function renderHours() {
  const d = days[state.day];
  const now = new Date();
  const isToday = d && d.toDateString() === now.toDateString();
  $('#hours').innerHTML = HOURS.map((h) => {
    const past = isToday && h <= now.getHours();
    return `<button type="button" class="chip" data-hour="${h}" ${past ? 'disabled' : ''}>${fmtHour(h)}</button>`;
  }).join('');
  if (state.hour != null && isToday && state.hour <= now.getHours()) state.hour = null;
}

function pick(key, val) {
  state[key] = key === 'svc' ? val : Number(val);
  if (key === 'day') renderHours();
  sync();
}

function sync() {
  document.querySelectorAll('[data-svc].chip').forEach((b) => b.setAttribute('aria-pressed', b.dataset.svc === state.svc));
  document.querySelectorAll('[data-day]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.day) === state.day));
  document.querySelectorAll('[data-hour]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.hour) === state.hour));
  const s = SERVICES.find((x) => x.id === state.svc);
  $('#sSvc').textContent = s.name;
  $('#sPrice').textContent = 'S/' + s.price;
  $('#sDay').textContent = state.day != null ? fmtLong(days[state.day]) : 'Por elegir';
  $('#sHour').textContent = state.hour != null ? fmtHour(state.hour) : 'Por elegir';
}

$('#bookForm').addEventListener('click', (e) => {
  const b = e.target.closest('button.chip');
  if (!b || b.disabled) return;
  if (b.dataset.svc) pick('svc', b.dataset.svc);
  else if (b.dataset.day) pick('day', b.dataset.day);
  else if (b.dataset.hour) pick('hour', b.dataset.hour);
});

$('#bookForm').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = $('#fName').value.trim(), phone = $('#fPhone').value.trim(), note = $('#fNote').value.trim();
  const err = $('#err');
  if (state.day == null) return (err.textContent = 'Elige un día.');
  if (state.hour == null) return (err.textContent = 'Elige una hora.');
  if (!name) return (err.textContent = 'Escribe tu nombre.'), $('#fName').focus();
  if (phone.replace(/\D/g, '').length < 9) return (err.textContent = 'Escribe un número de WhatsApp válido.'), $('#fPhone').focus();
  err.textContent = '';
  const s = SERVICES.find((x) => x.id === state.svc);
  const msg = `Hola Luis, quiero solicitar una cita 💈\n\n` +
    `• Servicio: ${s.name} (S/${s.price})\n` +
    `• Día: ${fmtLong(days[state.day])}\n` +
    `• Hora: ${fmtHour(state.hour)}\n` +
    `• Nombre: ${name}\n` +
    `• WhatsApp: ${phone}` + (note ? `\n• Nota: ${note}` : '') +
    `\n\nEntiendo que Luis debe confirmar la disponibilidad por este medio.`;
  window.open(waUrl(msg), '_blank', 'noopener');
});

state.day = 0; renderHours(); sync();
