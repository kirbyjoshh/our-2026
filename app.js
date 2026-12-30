{
const S = window.SCRAPBOOK, $ = id => document.getElementById(id);
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
const day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const since = day(S.since);
const nightsTo = d => Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(since.getFullYear(), since.getMonth(), since.getDate())) / 864e5);
const longDate = d => d.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });

/* Moon phase: 0 new, 0.5 full. Counted from the new moon of 6 January 2000. */
const phaseOf = d => { const p = (Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), 12) - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853; return p - Math.floor(p); };
const phaseName = p => ['New moon', 'Waxing crescent', 'First quarter', 'Waxing gibbous', 'Full moon', 'Waning gibbous', 'Last quarter', 'Waning crescent'][Math.round(p * 8) % 8];
const litPath = (p, r) => {
  const k = Math.cos(2 * Math.PI * p), waxing = p < .5;
  return `M0 ${-r}A${r} ${r} 0 0 ${waxing ? 1 : 0} 0 ${r}A${Math.abs(k) * r} ${r} 0 0 ${waxing === (k > 0) ? 0 : 1} 0 ${-r}Z`;
};
const craters = [[-38, -30, 20], [14, -52, 12], [30, -8, 24], [-20, 28, 15], [22, 46, 17], [-58, 14, 9], [60, 30, 8], [-6, -10, 7], [-34, 60, 10], [52, -44, 9]];
const moonArt = (p, r, id) => `<defs><clipPath id="${id}"><path d="${litPath(p, r)}"/></clipPath></defs><circle r="${r}" fill="#ffffff1c"/><g clip-path="url(#${id})"><circle r="${r}" fill="#f7eee5"/>${craters.map(([x, y, c]) => `<circle cx="${x * r / 100}" cy="${y * r / 100}" r="${c * r / 100}" fill="#e6cbc4"/>`).join('')}</g>`;

/* Envelope */
$('open').onclick = () => { document.body.classList.remove('sealed'); book.focus({ preventScroll: true }); };

/* Turning pages */
const book = $('book'), pages = [...book.querySelectorAll('.page')];
let at = -1;
const go = i => { i = Math.max(0, Math.min(pages.length - 1, i)); book.scrollTo({ left: i * book.clientWidth, behavior: calm ? 'auto' : 'smooth' }); };
const mark = () => {
  const i = Math.round(book.scrollLeft / book.clientWidth);
  if (i === at) return;
  at = i; $('where').textContent = pages[i].dataset.name;
  $('prev').disabled = i === 0; $('next').disabled = i === pages.length - 1;
  pages.forEach((p, n) => p.inert = n !== i);
  if (pages[i].classList.contains('end') && over()) launch(5);
  if (pages[i].contains($('letter'))) write();
  if (pages[i].contains(stage)) { stage.classList.add('in'); if (!calm) start(); } else if (auto) stop();
};
book.addEventListener('scroll', mark, { passive: true });
$('prev').onclick = () => go(at - 1);
$('next').onclick = $('read').onclick = () => go(at + 1);
addEventListener('keydown', e => {
  if ($('viewer').open || document.body.classList.contains('sealed') || ['cal', 'seek'].includes(e.target.id)) return;
  if (e.key === 'ArrowRight') { e.preventDefault(); go(at + 1); }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(at - 1); }
});

/* Counters */
const fill = (box, parts) => {
  if (!box.children.length) box.append(...parts.map(() => { const d = el('div'); d.append(el('b'), el('span')); return d; }));
  parts.forEach(([n, w], i) => { const [b, s] = box.children[i].children; b.textContent = n; s.textContent = n === 1 ? w : w + 's'; });
};
const together = now => {
  let months = (now.getFullYear() - since.getFullYear()) * 12 + now.getMonth() - since.getMonth();
  if (now.getDate() < since.getDate()) months--;
  const from = new Date(since.getFullYear(), since.getMonth() + months, since.getDate());
  const a = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), b = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  fill($('together'), [[Math.floor(months / 12), 'year'], [months % 12, 'month'], [Math.round((a - b) / 864e5), 'day'], [now.getHours(), 'hour'], [now.getMinutes(), 'minute'], [now.getSeconds(), 'second']]);
};
const midnight = new Date(2027, 0, 1);
const over = () => Date.now() >= midnight;
let celebrated = false;
const tick = () => {
  const now = new Date(); together(now);
  if (over()) {
    if (celebrated) return;
    celebrated = true; $('countdown').hidden = true; $('countdown').style.display = 'none';
    $('endTitle').textContent = `Happy New Year, ${S.her}`;
    $('endText').textContent = 'Welcome to 2027, Babe. Here is to every moon ahead of us.';
    if (pages[at]?.classList.contains('end')) launch(8);
    return;
  }
  const s = Math.floor((midnight - now) / 1000);
  fill($('countdown'), [[Math.floor(s / 86400), 'day'], [Math.floor(s / 3600) % 24, 'hour'], [Math.floor(s / 60) % 60, 'minute'], [s % 60, 'second']]);
};

/* Photo slideshow: one long strip slides through the frame */
const shots = S.photos, strip = $('photos'), stage = $('window'); let shown = 0, auto = 0;
const frames = shots.map((p, i) => {
  const b = el('button', 'print' + (p.wide ? ' wide' : '')), img = el('img');
  img.src = p.src; img.alt = p.caption; img.draggable = false; if (p.pos) img.style.objectPosition = `50% ${p.pos}`;
  b.append(img); b.setAttribute('aria-label', p.caption); b.onclick = () => { if (dragged) return; stop(); i === shown ? view() : show(i); };
  strip.append(b); return b;
});
const place = (dx = 0) => { const f = frames[shown]; strip.style.transform = `translateX(${stage.clientWidth / 2 - f.offsetLeft - f.offsetWidth / 2 + dx}px)`; };
const words = box => { const p = shots[shown]; box.replaceChildren(el('span', '', p.caption)); if (p.note) box.append(el('span', 'extra', p.note)); };
const show = i => {
  shown = (i + shots.length) % shots.length;
  frames.forEach((f, n) => { f.classList.toggle('now', n === shown); f.tabIndex = n === shown ? 0 : -1; });
  words($('caption')); $('num').textContent = `${shown + 1} of ${shots.length}`; place();
  if ($('viewer').open) fillViewer();
};
const stop = () => { clearInterval(auto); auto = 0; $('auto').textContent = 'Play'; };
const start = () => { clearInterval(auto); auto = setInterval(() => show(shown + 1), 4200); $('auto').textContent = 'Pause'; };
$('auto').onclick = () => auto ? stop() : (show(shown + 1), start());
$('pPrev').onclick = () => { stop(); show(shown - 1); }; $('pNext').onclick = () => { stop(); show(shown + 1); };
stage.closest('.booth').addEventListener('keydown', e => { const k = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (k) { e.preventDefault(); e.stopPropagation(); stop(); show(shown + k); } });
let x0 = null, dx = 0, dragged = false;
stage.onpointerdown = e => { x0 = e.clientX; dx = 0; dragged = false; };
addEventListener('pointermove', e => { if (x0 === null) return; dx = e.clientX - x0; if (Math.abs(dx) > 8) { dragged = true; stop(); strip.classList.add('drag'); place(dx); } });
const drop = () => { if (x0 === null) return; x0 = null; strip.classList.remove('drag'); show(shown + (dx < -45 ? 1 : dx > 45 ? -1 : 0)); };
addEventListener('pointerup', drop); addEventListener('pointercancel', drop);
new ResizeObserver(() => { strip.classList.add('drag'); place(); strip.offsetWidth; strip.classList.remove('drag'); }).observe(stage);
const fillViewer = () => { $('vImg').src = shots[shown].src; $('vImg').alt = shots[shown].caption; words($('vCap')); };
const view = () => { fillViewer(); $('viewer').showModal(); };
$('vPrev').onclick = () => show(shown - 1); $('vNext').onclick = () => show(shown + 1); $('vClose').onclick = () => $('viewer').close();
$('viewer').onclick = e => { if (e.target === $('viewer')) $('viewer').close(); };
$('viewer').onkeydown = e => { if (e.key === 'ArrowLeft') show(shown - 1); if (e.key === 'ArrowRight') show(shown + 1); };

/* 365 moons */
const cal = $('cal'), nights = Array.from({ length: 365 }, (_, i) => new Date(2026, 0, 1 + i));
const special = d => { const a = d.getMonth() === since.getMonth() && d.getDate() === since.getDate(); return a ? 'Our 3rd anniversary' : shots.find(p => p.date && +day(p.date) === +d)?.caption; };
let picked = nights.findIndex(d => special(d)), G;
const spot = d => { const m = d.getMonth(), n = d.getDate() - 1; return G.tall ? [m * G.cw + G.cw / 2, G.pad + n * G.ch + G.ch / 2] : [G.pad + n * G.cw + G.cw / 2, m * G.ch + G.ch / 2]; };
const draw = () => {
  const w = cal.clientWidth; if (!w) return;
  const tall = w < 620, pad = tall ? 26 : 44, cw = tall ? w / 12 : (w - pad) / 31, ch = tall ? 18 : Math.min(cw * 1.2, 34);
  const h = tall ? pad + 31 * ch : 12 * ch, q = devicePixelRatio || 1, c = cal.getContext('2d');
  G = { tall, pad, cw, ch }; cal.style.height = h + 'px'; cal.width = w * q; cal.height = h * q; c.scale(q, q);
  c.font = '14px Figtree,sans-serif'; c.fillStyle = '#ddaead'; c.textBaseline = 'middle'; c.textAlign = tall ? 'center' : 'left';
  for (let m = 0; m < 12; m++) { const t = new Date(2026, m).toLocaleDateString('en-US', { month: 'short' }); tall ? c.fillText(w < 380 ? t[0] : t, m * cw + cw / 2, 10) : c.fillText(t, 0, m * ch + ch / 2); }
  const r = Math.min(cw, ch) * .36;
  nights.forEach((d, i) => {
    const [x, y] = spot(d); c.save(); c.translate(x, y);
    c.fillStyle = '#ffffff26'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill();
    c.fillStyle = '#f7eee5'; c.fill(new Path2D(litPath(phaseOf(d), r)));
    if (special(d) || i === picked) { c.strokeStyle = i === picked ? '#f7eee5' : '#ddaead'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, r + 2.5, 0, 7); c.stroke(); }
    c.restore();
  });
};
const pick = i => {
  picked = Math.max(0, Math.min(364, i)); const d = nights[picked], p = phaseOf(d), s = special(d);
  $('nightMoon').innerHTML = moonArt(p, 50, 'nm');
  $('nightText').replaceChildren(el('strong', '', longDate(d)), el('div', '', s || phaseName(p)), el('div', '', `Night ${nightsTo(d).toLocaleString('en-US')} of us`));
  draw();
};
const hit = e => {
  const b = cal.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
  const m = Math.floor(G.tall ? x / G.cw : y / G.ch), n = Math.floor(G.tall ? (y - G.pad) / G.ch : (x - G.pad) / G.cw);
  const i = nights.findIndex(d => d.getMonth() === m && d.getDate() === n + 1); if (i >= 0 && i !== picked) pick(i);
};
cal.onclick = hit; cal.onpointermove = e => { if (e.pointerType === 'mouse') hit(e); };
cal.onkeydown = e => { const k = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (k) { e.preventDefault(); pick(picked + k); } };

/* Wishes fill the moon */
const lit = new Set();
const wishMoon = () => { $('wishMoon').innerHTML = moonArt(lit.size / S.wishes.length / 2, 100, 'wm'); };
S.wishes.forEach((w, i) => {
  const b = el('button', 'wish', w); b.setAttribute('aria-pressed', false);
  b.onclick = () => {
    lit.has(i) ? lit.delete(i) : lit.add(i); b.setAttribute('aria-pressed', lit.has(i)); wishMoon();
    $('wishHint').textContent = lit.size === S.wishes.length ? 'A full moon, for a full year ahead with you.' : 'Tap each wish to fill the moon.';
  };
  $('wishes').append(b);
});

/* Letter: laid out in full from the start, then revealed letter by letter */
const lines = S.letter.map(t => { const p = el('p'), seen = el('span'), rest = el('span', 'rest', t); p.append(seen, rest); $('letter').append(p); return { p, seen, rest, t }; });
$('letter').append(el('p', 'date', '01 . 01 . 2027'));
let typing = 0, follow = true;
const finish = () => { clearInterval(typing); typing = -1; lines.forEach(l => { l.seen.textContent = l.t; l.rest.textContent = ''; }); $('whole').style.visibility = 'hidden'; };
const write = () => {
  if (typing) return;
  if (calm) return finish();
  const page = $('letter').closest('.page'); let n = 0, c = 0;
  ['wheel', 'touchmove', 'pointerdown'].forEach(t => page.addEventListener(t, () => follow = false, { passive: true }));
  typing = setInterval(() => {
    const l = lines[n]; if (!l) return finish();
    c++; l.seen.textContent = l.t.slice(0, c); l.rest.textContent = l.t.slice(c);
    if (follow && c % 12 === 0) { const y = l.rest.getClientRects()[0]?.top || 0; if (y > innerHeight * .68) page.scrollBy({ top: 90, behavior: 'smooth' }); }
    if (c >= l.t.length) { n++; c = 0; }
  }, 34);
};
$('whole').onclick = $('letter').onclick = () => { if (typing > 0) finish(); };

/* Our song plays right here, and keeps playing as pages turn */
const audio = $('audio'), clock = t => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
if (S.cover) { const i = el('img'); i.src = S.cover; i.alt = ''; $('label').append(i); }
else $('label').innerHTML = `<svg viewBox="-100 -100 200 200" aria-hidden="true">${moonArt(.5, 100, 'cm')}</svg>`;
const toggle = () => { if (audio.paused) audio.play().catch(() => { $('songState').textContent = 'The song did not load. Refresh the page and tap again.'; }); else audio.pause(); };
const songState = () => {
  const on = !audio.paused; document.body.classList.toggle('playing', on);
  $('record').setAttribute('aria-pressed', on); $('record').setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' Libu-Libong Buwan');
  $('mini').setAttribute('aria-label', (on ? 'Pause' : 'Play') + ' our song');
  $('songState').textContent = on ? 'playing, just for you' : 'tap the record to play'; if (on) $('mini').hidden = false;
};
audio.onplay = audio.onpause = songState;
audio.ontimeupdate = () => { if (audio.duration) { $('seek').value = audio.currentTime / audio.duration * 1000; $('seek').setAttribute('aria-valuetext', `${clock(audio.currentTime)} of ${clock(audio.duration)}`); } };
$('seek').oninput = () => { if (audio.duration) audio.currentTime = $('seek').value / 1000 * audio.duration; };
$('record').onclick = $('mini').onclick = toggle;

/* Fireworks */
const sky = $('sky'), ctx = sky.getContext('2d'); let sparks = [], running = false;
const burst = () => {
  const x = sky.width * (.12 + Math.random() * .76), y = sky.height * (.1 + Math.random() * .45), color = ['#f7eee5', '#ddaead', '#ddaead'][Math.floor(Math.random() * 3)], q = devicePixelRatio || 1;
  for (let i = 0; i < 70; i++) { const a = Math.random() * 6.283, v = (1 + Math.random() * 4) * q; sparks.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, color, q }); }
  if (!running) { running = true; requestAnimationFrame(frame); }
};
const frame = () => {
  ctx.clearRect(0, 0, sky.width, sky.height);
  sparks = sparks.filter(s => (s.life -= .013) > 0);
  for (const s of sparks) { s.x += s.vx; s.y += s.vy; s.vy += .035 * s.q; s.vx *= .985; ctx.globalAlpha = s.life; ctx.fillStyle = s.color; ctx.beginPath(); ctx.arc(s.x, s.y, 2.2 * s.q, 0, 7); ctx.fill(); }
  ctx.globalAlpha = 1; running = sparks.length > 0; if (running) requestAnimationFrame(frame);
};
const launch = n => { if (calm) return; sky.width = sky.clientWidth * devicePixelRatio; sky.height = sky.clientHeight * devicePixelRatio; for (let i = 0; i < n; i++) setTimeout(burst, i * 380); };
$('fire').onclick = () => launch(6);

/* Go */
wishMoon(); pick(picked); show(0); stop(); mark(); tick(); setInterval(tick, 1000);
new ResizeObserver(draw).observe(cal);
let w0 = book.clientWidth;
addEventListener('resize', () => { if (book.clientWidth !== w0) { w0 = book.clientWidth; book.scrollTo({ left: at * w0, behavior: 'instant' }); } });
document.fonts?.ready.then(draw);
}
