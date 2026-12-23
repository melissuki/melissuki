// Weaves the last year of contributions into kilim.svg. Runs every night in GitHub Actions.
// Stripe = month, row = week, diamond = a day with commits, mirrored like a real kilim.
import fs from 'node:fs';
const user = process.argv[2] || 'melissuki', out = process.argv[3] || 'kilim.svg';
const res = await fetch(`https://github.com/users/${user}/contributions`);
if (!res.ok) throw new Error(`GitHub answered ${res.status}`);
const days = [...(await res.text()).matchAll(/<td[^>]*data-date="([\d-]+)"[^>]*>/g)].map((m) => ({ date: m[1], level: +(m[0].match(/data-level="(\d)"/)?.[1] ?? 0) })).sort((a, b) => (a.date < b.date ? -1 : 1));
if (days.length < 300) throw new Error(`Only ${days.length} days found, keeping the old rug`);
const weeks = []; for (const d of days) { const w = new Date(d.date + 'T00:00:00Z').getUTCDay(); if (!w || !weeks.length) weeks.push([]); weeks.at(-1)[w] = d; }
const W = 860, RH = 13, H = weeks.length * RH, C = W / 15;
const GROUND = ['#3a1230', '#7a1f3d', '#1f5a4a', '#3a1230', '#8f3a1c', '#2b3f78'], HOT = ['', '#ffb02e', '#ff6f91', '#f27a1a', '#c8203f'], MILK = '#fff6ea';
const month = (w) => +w.find(Boolean).date.slice(5, 7), ground = (w) => GROUND[month(w) % GROUND.length];
// A stepped diamond, built from flat bars the way a weaver would
const diamond = (x, y, r, c) => { let p = ''; for (let i = -r; i <= r; i++) { const h = (r + 1 - Math.abs(i)) * 7; p += `M${(x - h).toFixed(1)} ${y + i * 6 - 3}h${h * 2}v6h-${h * 2}z`; } return `<path d="${p}" fill="${c}"/>`; };
let bands = '', quiet = '', knots = '', seams = '';
weeks.forEach((w, i) => {
  const y = i * RH, mid = y + RH / 2, busy = w.reduce((s, d) => s + (d?.level || 0), 0);
  bands += `<rect y="${y}" width="${W}" height="${RH + 0.5}" fill="${ground(w)}"/>`;
  for (let k = 0; k < 15; k++) if ((i + k) % 4 === 0) quiet += `M${(k * C + C / 2 - 12).toFixed(1)} ${mid - 2}h24v4h-24z`;
  if (i && month(w) !== month(weeks[i - 1])) for (let k = 0; k < 43; k++) seams += `M${k * 20} ${y - 3 + (k % 2 ? 3 : -3)}h20v6h-20z`;
  if (busy) knots += diamond(W / 2, mid, Math.min(5, 1 + busy), MILK) + diamond(W / 2, mid, Math.min(3, busy - 1), '#c8203f');
  w.forEach((d, j) => { if (d?.level) for (const x of [C / 2 + j * C, W - C / 2 - j * C]) knots += diamond(x, mid, d.level + 1, MILK) + diamond(x, mid, d.level, HOT[d.level]) + diamond(x, mid, Math.max(0, d.level - 2), '#3a1230'); });
});
let weft = ''; for (let y = 3; y < H; y += 4) weft += `M0 ${y}H${W}`;
fs.writeFileSync(out, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img"><title>A year of commits woven into a kilim</title><defs><clipPath id="k"><path d="M0 0H${W}V${H}H0z"/></clipPath></defs><g clip-path="url(#k)">${bands}<path d="${quiet}" fill="${MILK}" opacity=".16"/><path d="${seams}" fill="#ffb02e"/>${knots}<path d="${weft}" stroke="#1d0716" stroke-width="1" opacity=".22" stroke-dasharray="7 2"/></g></svg>\n`);
console.log(`${weeks.length} weeks, ${days.filter((d) => d.level).length} days with commits`);
