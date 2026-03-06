/* ============================================
   ArcticSwap — sorteo.js
   Lógica completa de la pantalla de sorteo
   ============================================ */

const AVATARS  = ['🧝','🧝‍♀️','🦌','🎅','⭐','🍪','🎶','🔔','🌟','🎀'];
const CONFETTI = ['#C8232C','#165B33','#D4AC0D','#F5F0E8','#A9CCE3','#ff6b6b','#51cf66'];

let drawResults = null;

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// ══ ANIMACIÓN DEL SORTEO ══
function startDraw() {
  var btn   = document.getElementById('btnSortear');
  var santa = document.getElementById('santaEmoji');
  var sub   = document.getElementById('sorteoSub');
  var rou   = document.getElementById('roulette');

  btn.disabled = true;
  santa.classList.add('sorting');
  sub.textContent = 'Santa está revolviendo el saco...';
  rou.classList.add('active');

  var people = getFullParticipantList();
  var tick = 0;

  var rouletteInterval = setInterval(function() {
    var name   = people[tick % people.length];
    var nameEl = document.getElementById('rouletteName');
    nameEl.style.animation = 'none';
    nameEl.offsetHeight;
    nameEl.style.animation = '';
    nameEl.textContent = name;
    tick++;
  }, 120);

  setTimeout(function() {
    clearInterval(rouletteInterval);

    var results = runDraw();

    santa.classList.remove('sorting');
    rou.classList.remove('active');

    if (!results) {
      sub.textContent = '¡Ups! Algo salió mal...';
      document.getElementById('errorMsg').classList.add('visible');
      btn.disabled = false;
      return;
    }

    drawResults = results;
    saveDraw(results);

    santa.style.animation = 'none';
    santa.textContent = '🎊';
    sub.textContent = '¡Las misiones han sido asignadas!';

    setTimeout(function() { showResults(results); }, 600);

  }, 2500);
}

// ══ MOSTRAR RESULTADOS ══
function showResults(results) {
  document.getElementById('phaseSort').style.display  = 'none';
  document.getElementById('phaseResults').classList.add('visible');
  document.getElementById('navFooter').style.display  = 'none';

  var ev = getField('eventDetails', null);
  if (ev && ev.eventName) {
    document.getElementById('resultEventName').textContent =
      ev.eventName + ' — ¡El sorteo ha hablado!';
  }

  const drawDate = getField('drawDate', null);
  if (drawDate) {
    const formatted = new Date(drawDate).toLocaleDateString('es-MX', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });

    document.getElementById('resultDate').textContent =
      'Realizado el ' + formatted;
  }

  var list   = document.getElementById('resultsList');
  list.innerHTML = '';
  var people = getFullParticipantList();

  results.forEach(function(pair, i) {
    var giverIdx    = people.indexOf(pair.giver);
    var receiverIdx = people.indexOf(pair.receiver);
    var giverAvatar    = AVATARS[giverIdx    >= 0 ? giverIdx    % AVATARS.length : i            % AVATARS.length];
    var receiverAvatar = AVATARS[receiverIdx >= 0 ? receiverIdx % AVATARS.length : (i + 1)      % AVATARS.length];

    var card = document.createElement('div');
    card.className = 'result-card';

    var fromDiv = document.createElement('div');
    fromDiv.className = 'rc-from';
    fromDiv.innerHTML = '<span class="rc-avatar">' + giverAvatar + '</span>' +
                        '<span class="rc-name">'   + escapeHtml(pair.giver) + '</span>';

    var arrowDiv = document.createElement('div');
    arrowDiv.className = 'rc-arrow';
    arrowDiv.innerHTML = '<span class="rc-gift">🎁</span><span class="rc-line">→</span>';

    var toDiv = document.createElement('div');
    toDiv.className = 'rc-to';
    toDiv.innerHTML = '<span class="rc-avatar">' + receiverAvatar + '</span>' +
                      '<span class="rc-name">'   + escapeHtml(pair.receiver) + '</span>';

    card.appendChild(fromDiv);
    card.appendChild(arrowDiv);
    card.appendChild(toDiv);
    list.appendChild(card);

    setTimeout(function() { card.classList.add('revealed'); }, 200 + i * 180);
  });

  var excl    = getField('exclusions', {});
  var hasExcl = Object.values(excl).some(function(arr) { return arr.length > 0; });
  if (hasExcl) {
    document.getElementById('exclBadge').style.display = 'block';
  }

  setTimeout(launchConfetti, 800);
}

// ══ CONFETTI ══
function launchConfetti() {
  for (var i = 0; i < 80; i++) {
    setTimeout(createConfettiPiece, i * 30);
  }
}

function createConfettiPiece() {
  var el = document.createElement('div');
  el.className = 'confetti-piece';
  el.style.left               = (Math.random() * 100) + 'vw';
  el.style.background         = CONFETTI[Math.floor(Math.random() * CONFETTI.length)];
  el.style.width              = (6 + Math.random() * 8) + 'px';
  el.style.height             = (6 + Math.random() * 8) + 'px';
  el.style.borderRadius       = Math.random() > 0.5 ? '50%' : '2px';
  el.style.animationDuration  = (2 + Math.random() * 3) + 's';
  el.style.animationDelay     = (Math.random() * 0.5) + 's';
  document.body.appendChild(el);
  setTimeout(function() { el.remove(); }, 5000);
}

// ══ IMPRIMIR ══
function printResults() {
  if (!drawResults) return;
  var ev    = getField('eventDetails', null);
  var org   = getField('organizer', { name: '' });
  var title = ev ? ev.eventName : 'ArcticSwap';
  var date  = '';
  if (ev && ev.eventDate) {
    date = new Date(ev.eventDate + 'T12:00:00').toLocaleDateString('es-MX', {
      weekday: 'long', year: 'numeric', month: 'long', day: 'numeric'
    });
  }

  var rows = drawResults.map(function(p) {
    return '<tr>' +
      '<td style="padding:10px 16px;border-bottom:1px solid #eee;">' + p.giver    + '</td>' +
      '<td style="padding:10px 16px;border-bottom:1px solid #eee;text-align:center;">le regala a</td>' +
      '<td style="padding:10px 16px;border-bottom:1px solid #eee;font-weight:700;color:#165B33;">' + p.receiver + '</td>' +
    '</tr>';
  }).join('');

  var css =
    'body{font-family:Georgia,serif;max-width:600px;margin:40px auto;color:#2C1810;}' +
    'h1{color:#C8232C;font-size:28px;margin-bottom:4px;}' +
    'p{color:#888;font-style:italic;margin-bottom:24px;}' +
    'table{width:100%;border-collapse:collapse;}' +
    'th{background:#165B33;color:white;padding:10px 16px;text-align:left;}' +
    '.footer{margin-top:32px;text-align:center;color:#ccc;font-size:12px;}';

  var bodyHtml =
    '<h1>ArcticSwap &mdash; ' + title + '</h1>' +
    '<p>Organizado por ' + org.name + ' &middot; ' + date + '</p>' +
    '<table><tr><th>Le regala...</th><th></th><th>...a</th></tr>' + rows + '</table>' +
    '<div class="footer">Generado con ArcticSwap</div>';

  var win = window.open('', '_blank');
  win.document.open();
  win.document.write(
    '<!DOCTYPE html>' +
    '<html><head>' +
    '<meta charset="UTF-8">' +
    '<title>' + title + '</title>' +
    '<style>' + css + '<\/style>' +
    '<\/head>' +
    '<body>' + bodyHtml + '<\/body>' +
    '<\/html>'
  );
  win.document.close();
  win.print();
}

// ══ COPIAR RESULTADOS ══
function copyResults() {
  if (!drawResults) return;
  var ev    = getField('eventDetails', null);
  var title = ev ? ev.eventName : 'ArcticSwap';
  var lines = drawResults.map(function(p) { return p.giver + '  ->  ' + p.receiver; });
  var text  = 'ArcticSwap - ' + title + '\n' +
              '------------------------------\n' +
              lines.join('\n') + '\n\nGenerado con ArcticSwap';

  navigator.clipboard.writeText(text)
    .then(function()  { showToast('Resultados copiados al portapapeles', 'green'); })
    .catch(function() { showToast('No se pudo copiar', 'red'); });
}

// ══ SORTEAR DE NUEVO ══
function resetAndRedraw() {
  drawResults = null;
  document.getElementById('phaseResults').classList.remove('visible');
  document.getElementById('phaseSort').style.display  = 'flex';
  document.getElementById('navFooter').style.display  = 'flex';
  document.getElementById('resultsList').innerHTML    = '';
  document.getElementById('errorMsg').classList.remove('visible');
  document.getElementById('exclBadge').style.display  = 'none';

  var santa = document.getElementById('santaEmoji');
  santa.textContent    = '🎅';
  santa.style.animation = '';

  document.getElementById('btnSortear').disabled  = false;
  document.getElementById('sorteoSub').textContent = 'Santa está listo para repartir las misiones secretas';
}

// ══ INIT ══
document.addEventListener('DOMContentLoaded', function() {
  initSnow(30);

  var saved = getField('drawResults', null);
  if (saved && saved.length > 0) {
    drawResults = saved;
    var reusar = confirm(
      'Ya existe un sorteo guardado.\n' +
      'Quieres ver los resultados anteriores?\n\n' +
      '(Cancelar = hacer nuevo sorteo)'
    );
    if (reusar) {
      showResults(saved);
      return;
    }
  }

  var people = getFullParticipantList();
  if (people.length < 2) {
    showToast('Necesitas al menos 2 participantes', 'red');
    setTimeout(function() { window.location.href = 'registro.html'; }, 1500);
  }
});