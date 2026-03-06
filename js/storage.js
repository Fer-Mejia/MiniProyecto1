/* ============================================
   ArcticSwap — storage.js
   Funciones centralizadas de localStorage
   ============================================ */

const STORAGE_KEY = 'arcticswap_data';

/* ── Obtener todos los datos guardados ── */
function getData() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return {};
  try { return JSON.parse(raw); }
  catch { return {}; }
}

/* ── Guardar un campo específico ── */
function saveField(key, value) {
  const data = getData();
  data[key] = value;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

/* ── Leer un campo específico ── */
function getField(key, fallback = null) {
  const data = getData();
  return data[key] !== undefined ? data[key] : fallback;
}

/* ── Guardar organizador ── */
function saveOrganizer(name, participates) {
  saveField('organizer', { name, participates });
}

/* ── Guardar participantes ── */
function saveParticipants(list) {
  saveField('participants', list);
}

/* ── Guardar exclusiones ── */
// exclusions = { "Gina": ["Angelica", "Lalo"], "Liz": [] ... }
function saveExclusions(exclusions) {
  saveField('exclusions', exclusions);
}

/* ── Guardar detalles del evento ── */
function saveEventDetails({ eventType, eventName, eventDate, budget }) {
  saveField('eventDetails', { eventType, eventName, eventDate, budget });
}

/* ── Guardar resultados del sorteo ── */
function saveDraw(results) {
  // results = [{ giver: "Gina", receiver: "Lalo" }, ...]
  saveField('drawResults', results);
  saveField('drawDate', new Date().toISOString());
}

/* ── Limpiar todo (nuevo intercambio) ── */
function clearAll() {
  localStorage.removeItem(STORAGE_KEY);
}

/* ── Construir lista completa de participantes
      (incluye al organizador si participates === true) ── */
function getFullParticipantList() {
  const org = getField('organizer', { name: '', participates: false });
  const parts = getField('participants', []);
  const list = [...parts];
  if (org.participates && org.name) {
    // El organizador va primero
    list.unshift(org.name);
  }
  return [...new Set(list.filter(Boolean))]; // sin duplicados ni vacíos
}

/* ── Toast helper (se puede llamar desde cualquier página) ── */
function showToast(msg, type = 'green') {
  let toast = document.getElementById('globalToast');
  if (!toast) {
    toast = document.createElement('div');
    toast.id = 'globalToast';
    toast.className = 'toast-arctic';
    document.body.appendChild(toast);
  }
  // colores
  const colors = {
    green: 'rgba(22,91,51,0.95)',
    red:   'rgba(160,24,32,0.95)',
    gold:  'rgba(160,128,8,0.95)',
  };
  toast.style.background = colors[type] || colors.green;
  toast.textContent = msg;
  toast.classList.add('show');
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove('show'), 2800);
}

/* ── Genera copos de nieve animados ── */
function initSnow(count = 35) {
  const layer = document.querySelector('.snow-layer');
  if (!layer) return;
  const symbols = ['❄', '❅', '❆', '·', '*', '•'];
  for (let i = 0; i < count; i++) {
    const f = document.createElement('div');
    f.className = 'flake';
    f.textContent = symbols[Math.floor(Math.random() * symbols.length)];
    f.style.left = Math.random() * 100 + '%';
    f.style.fontSize = (0.6 + Math.random() * 1.1) + 'em';
    f.style.animationDuration = (5 + Math.random() * 10) + 's';
    f.style.animationDelay   = (Math.random() * 10) + 's';
    layer.appendChild(f);
  }
}

/* ── Algoritmo de sorteo (derangement con exclusiones) ──
   Garantiza:
   - Nadie se regala a sí mismo
   - Se respetan las exclusiones
   - Si no es posible, retorna null (muy raro con +3 personas)
── */
function runDraw() {
  const people = getFullParticipantList();
  const exclusions = getField('exclusions', {});

  if (people.length < 2) return null;

  const MAX_ATTEMPTS = 500;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const receivers = [...people];

    // Fisher-Yates shuffle
    for (let i = receivers.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [receivers[i], receivers[j]] = [receivers[j], receivers[i]];
    }

    let valid = true;
    for (let i = 0; i < people.length; i++) {
      const giver    = people[i];
      const receiver = receivers[i];
      const blocked  = exclusions[giver] || [];

      // No puede regalarse a sí mismo ni a alguien bloqueado
      if (giver === receiver || blocked.includes(receiver)) {
        valid = false;
        break;
      }
    }

    if (valid) {
      return people.map((giver, i) => ({
        giver,
        receiver: receivers[i],
      }));
    }
  }

  return null; // no se pudo encontrar combinación válida
}