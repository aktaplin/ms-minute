// Shared plumbing for the design-direction prototypes in /explore.
// Pulls the same /api/teams + /api/report the real app uses (the mock server
// in dev), normalises it the way MsMinute.jsx does, and exposes semantic
// components. Each direction supplies its own CSS and its own page assembly.
// Disposable: delete client/public/explore/ when a direction is chosen.

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// Backend prose may carry <em>; nothing else is ever rendered as markup.
const emHtml = t => (t ?? '').split(/<em>(.*?)<\/em>/gs).map((p, i) => (i % 2 ? `<em>${esc(p)}</em>` : esc(p))).join('');

const BASE_CSS = `
*{box-sizing:border-box;margin:0;padding:0}
body{padding-bottom:64px;-webkit-text-size-adjust:100%}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
button{font:inherit;color:inherit;cursor:pointer}
:focus-visible{outline:2px solid var(--focus,var(--teal));outline-offset:2px}
em{font-style:normal;font-weight:700}
table{border-collapse:collapse;width:100%}
.tabs{display:flex;gap:4px}
.tabs button{min-height:44px;padding:0 14px;background:none;border:0}
.tabs button[aria-selected=false]{color:var(--muted)}
.tabs button[aria-selected=true]{color:var(--navy-ink,var(--navy));box-shadow:inset 0 -2px 0 currentColor}
[hidden]{display:none!important}
.bar{position:relative;height:8px;background:var(--track,rgba(0,0,0,.08))}
.bar i{display:block;height:100%;background:var(--bar,var(--teal))}
.bar u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--tick,var(--navy));text-decoration:none}
.d{display:inline-flex;align-items:center;gap:3px;font-weight:700;font-variant-numeric:tabular-nums}
.d::before{content:"";width:8px;height:7px;background:currentColor}
.d.up::before{clip-path:polygon(50% 0,100% 100%,0 100%)}
.d.down::before{clip-path:polygon(0 0,100% 0,50% 100%)}
.d.flat::before{display:none}
.spark{display:block;width:100%;height:32px}
.proto{position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:50;display:flex;gap:6px;align-items:center;
 background:#111;color:#eee;font:600 12px/1 system-ui,sans-serif;padding:6px 8px;border-radius:999px;box-shadow:0 4px 18px rgba(0,0,0,.35);white-space:nowrap}
.proto a{color:#eee;text-decoration:none;padding:8px 10px;border-radius:999px;min-height:32px;display:inline-flex;align-items:center}
.proto a[aria-current=page]{background:#fff;color:#111}
.proto .sw{width:20px;height:20px;border-radius:50%;border:2px solid #444;padding:0;display:inline-block}
.proto .sw[aria-current=true]{border-color:#fff}
.proto hr{width:1px;height:18px;border:0;background:#444}
`;

export function applyTheme(t) {
  const r = document.documentElement.style;
  r.setProperty('--navy', t.navy);
  r.setProperty('--teal', t.teal);
  r.setProperty('--lteal', t.lteal);
}

const fmtDay = (d, o) => new Date(d + 'T12:00:00').toLocaleDateString('en-US', { ...o, timeZone: 'America/Los_Angeles' });

function normalize(r, team) {
  const sp = r.boxScore.startingPitcher;
  const notes = r.playerNotes ?? [];
  const clean = s => (s ?? '').replace(/<[^>]+>/g, '').trim().toLowerCase();
  const noteFor = n => {
    const t = clean(n), last = t.split(' ').pop();
    return (notes.find(x => clean(x.name) === t) ?? notes.find(x => clean(x.name).split(' ').pop() === last))?.note ?? '';
  };
  const g = r.lastGame;
  return {
    team, abbr: r.teamAbbr, teamName: r.teamName, teamId: r.teamId, divisionName: r.divisionName,
    headline: r.headline, narrative: r.narrative, yt: r.ytVideoId || new URLSearchParams(location.search).get('yt'),
    g: {
      mScore: g.teamScore, oScore: g.opponentScore, oppAbbr: g.opponentAbbr, oppName: g.opponentName, venue: g.venue,
      date: fmtDay(g.date, { weekday: 'long', month: 'long', day: 'numeric' }), won: g.win, ls: g.lineScore ?? null,
      sp: sp ? { name: sp.name, ip: sp.inningsPitched, k: sp.strikeOuts, er: sp.earnedRuns } : null,
    },
    offense: r.boxScore.offense.map(b => ({
      name: b.name, pos: b.position, note: noteFor(b.name),
      stats: [{ v: `${b.hits}/${b.atBats}`, l: 'H/AB' }, ...(b.homeRuns > 0 ? [{ v: b.homeRuns, l: 'HR' }] : []), ...(b.rbi > 0 ? [{ v: b.rbi, l: 'RBI' }] : [])].slice(0, 3),
    })),
    lineup: (r.boxScore.lineup ?? []).map(b => ({ order: b.order, name: b.name, pos: b.position, ab: b.atBats, h: b.hits, hr: b.homeRuns, rbi: b.rbi, r: b.runs })),
    pitching: r.pitching, onThisDay: r.onThisDay, stat: r.statOfGame, odds: r.titleOdds, trend: r.titleOddsTrend ?? [],
    standings: [...r.standings].sort((a, b) => a.divisionRank - b.divisionRank).map(x => ({ name: x.team, isM: x.teamId === r.teamId, w: x.wins, l: x.losses, gb: x.gb })),
    wildCard: (r.wildCard ?? []).map(x => ({ name: x.team, isM: x.teamId === r.teamId, w: x.wins, l: x.losses, gb: x.gb, rank: x.wildCardRank, trend: x.trend ?? null })),
    next: r.nextGame ? {
      oppAbbr: r.nextGame.opponentAbbr, oppName: r.nextGame.opponentName, venue: r.nextGame.venue,
      day: fmtDay(r.nextGame.date, { weekday: 'long', month: 'short', day: 'numeric' }), time: r.nextGame.gameTime, pitcher: r.nextGame.probablePitcher,
    } : null,
  };
}

const TUP = { 1: '#6E8F76', 2: '#3F7550', 3: '#245C3B' };
const TDN = { 1: '#8E5C5C', 2: '#A03A3A', 3: '#8B1A1A' }; // tier-1 darkened: 3:1+ on paper (critique F12)

function trend(tr) {
  if (!tr) return '<span class="tr-none" aria-hidden="true">·</span>';
  const { tier, wins, losses, streakType, streakNumber } = tr;
  const streak = streakType && streakNumber >= 2 ? `${streakType === 'wins' ? 'W' : 'L'}${streakNumber}` : '';
  const label = `${wins}-${losses} over their last ${tr.games}${streak ? `, ${streakType === 'wins' ? 'won' : 'lost'} ${streakNumber} straight` : ''}`;
  let glyph = '<span aria-hidden="true" class="tr-flat">–</span>';
  if (tier !== 0) {
    const up = tier > 0, mag = Math.abs(tier), col = (up ? TUP : TDN)[mag], w = mag === 1 ? 7 : 9, h = w * 0.8, two = mag === 3, H = two ? h * 2 + 3 : h;
    const head = y => (up ? `${w / 2},${y} ${w},${y + h} 0,${y + h}` : `0,${y} ${w},${y} ${w / 2},${y + h}`);
    glyph = `<svg width="${w}" height="${H}" viewBox="0 0 ${w} ${H}" aria-hidden="true"><polygon points="${head(0)}" fill="${col}"/>${two ? `<polygon points="${head(h + 3)}" fill="${col}"/>` : ''}</svg>`;
  }
  return `<span class="trend" title="${esc(label)}">${glyph}<span class="tr-rec">${wins}-${losses}</span>${streak ? `<span class="tr-st">${streak}</span>` : ''}<span class="sr">${esc(label)}</span></span>`;
}

function spark(points) {
  if (!points || points.length < 2) return '';
  const p = points.map(x => x.implied_prob), min = Math.min(...p), max = Math.max(...p), rg = max - min || 1;
  const pts = p.map((v, i) => `${((i / (p.length - 1)) * 298 + 1).toFixed(1)},${(30 - ((v - min) / rg) * 28).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 300 32" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}

export const C = {
  // Section flag: a full-width rule and a small-caps label. Kept in every direction.
  sec: (cls, label, body) => `<section class="sec ${cls}" id="s-${cls}"><div class="flag"><span>${label}</span></div>${body}</section>`,

  score(m) {
    const g = m.g, w = g.won;
    return `<section class="sec score" aria-label="Final score">
      <div class="score-main">
        <div class="score-num" role="img" aria-label="${esc(m.abbr)} ${g.mScore}, ${esc(g.oppAbbr)} ${g.oScore}"><span class="n">${g.mScore}</span><span class="dash">–</span><span class="n">${g.oScore}</span></div>
        <div class="score-sub">${esc(m.abbr)} vs. ${esc(g.oppAbbr)}</div>
        <div class="result ${w ? 'win' : 'loss'}">${w
          ? '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M1.5 6 4.5 9 10.5 2.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Win'
          : '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5 9.5 9.5M9.5 2.5 2.5 9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>Loss'}</div>
      </div>
      <div class="score-meta">
        <div class="opp">${esc(g.oppName)}</div><div>${esc(g.venue)}</div><div>${esc(g.date)}</div>
        ${g.sp ? `<div class="starter"><span>Starter</span> <b>${esc(g.sp.name)}</b> <span class="sl">${esc(g.sp.ip)} IP · ${g.sp.k} K · ${g.sp.er} ER</span></div>` : ''}
      </div>
      ${C.lineScore(m)}
    </section>`;
  },

  lineScore(m) {
    const ls = m.g.ls; if (!ls?.innings?.length) return '';
    const mine = { abbr: m.abbr, me: 1, ...ls.team, cells: ls.innings.map(i => i.team) };
    const opp = { abbr: m.g.oppAbbr, me: 0, ...ls.opponent, cells: ls.innings.map(i => i.opponent) };
    const rows = ls.teamIsHome ? [opp, mine] : [mine, opp];
    return `<div class="ls-wrap"><table class="ls"><caption class="sr">Line score</caption><thead><tr><th scope="col"><span class="sr">Team</span></th>${ls.innings.map(i => `<th scope="col">${i.num}</th>`).join('')}<th scope="col" class="tot first">R</th><th scope="col" class="tot">H</th><th scope="col" class="tot">E</th></tr></thead><tbody>${rows.map(r =>
      `<tr class="${r.me ? 'me' : ''}"><th scope="row">${esc(r.abbr)}</th>${r.cells.map(v => `<td class="${v == null ? 'x' : v > 0 ? 'on' : 'z'}">${v == null ? 'x' : v}</td>`).join('')}<td class="tot first">${r.runs ?? '—'}</td><td class="tot">${r.hits ?? '—'}</td><td class="tot">${r.errors ?? '—'}</td></tr>`).join('')}</tbody></table></div>`;
  },

  recap: (m, side) => C.sec('recap', 'Recap', side
    ? `<div class="recap-grid"><p class="prose">${emHtml(m.narrative)}</p><div class="recap-side">${side}</div></div>`
    : `<p class="prose">${emHtml(m.narrative)}</p>`),

  plate: m => C.sec('plate', 'At the Plate', `<ul class="plate-list">${m.offense.map(p => `<li><div class="p-head"><span class="p-name">${esc(p.name)} <small>${esc(p.pos)}</small></span><span class="chips">${p.stats.map(s => `<span class="chip"><b>${esc(s.v)}</b><i>${s.l}</i></span>`).join('')}</span></div>${p.note ? `<p class="p-note">${emHtml(p.note)}</p>` : ''}</li>`).join('')}</ul>`),

  // F2: one unbroken arsenal block, with the key the original never had.
  pitching(m) {
    const p = m.pitching, a = p?.arsenal?.pitches;
    const rows = a?.length ? `<div class="arsenal"><ol>${a.map(x => `<li><div class="a-top"><b>${esc(x.name)}</b>${x.avgVelo != null ? `<span>${x.avgVelo} mph avg${x.maxVelo > x.avgVelo ? ` · ${x.maxVelo} max` : ''}</span>` : ''}</div>
      <div class="bar" role="img" aria-label="${x.gamePct}% of pitches today${x.seasonPct != null ? `, ${x.seasonPct}% on the season` : ''}"><i style="width:${x.gamePct}%"></i>${x.seasonPct != null ? `<u style="left:calc(${Math.min(x.seasonPct, 100)}% - 1px)"></u>` : ''}</div>
      <div class="a-bot"><b>${x.gamePct}%</b> of pitches${x.seasonPct != null ? ` · season ${x.seasonPct}% <span class="d ${x.deltaPts > 0 ? 'up' : x.deltaPts < 0 ? 'down' : 'flat'}">${x.deltaPts > 0 ? '+' : x.deltaPts < 0 ? '−' : ''}${Math.abs(x.deltaPts) || '—'}</span>` : ''}${x.whiffs > 0 ? `<span class="wh"><i class="dot"> · </i>${x.whiffs} whiff${x.whiffs === 1 ? '' : 's'}</span>` : ''}</div></li>`).join('')}</ol>
      <p class="key"><span class="kt"></span> Tick marks the pitcher's season share. Triangles show today's points above or below it.</p></div>` : '';
    return C.sec('pitching', 'Pitching', `<div class="pitch-grid">
      <div class="pitch-prose">${p.starter ? `<p class="prose">${emHtml(p.starter)}</p>` : ''}${p.bullpen ? `<p class="prose">${emHtml(p.bullpen)}</p>` : ''}</div>${rows}</div>`);
  },

  // F10 rides along: no video id means a compact link, not a 300px empty slab.
  highlights(m, bodyOnly) {
    const q = encodeURIComponent(`${m.teamName} ${m.g.oppName} highlights`);
    const body = m.yt
      ? `<div class="video"><iframe src="https://www.youtube.com/embed/${esc(m.yt)}?rel=0&modestbranding=1" title="Game highlights" allowfullscreen allow="encrypted-media; picture-in-picture"></iframe></div>`
      : `<a class="hl-link" href="https://www.youtube.com/@MLB/search?query=${q}" target="_blank" rel="noreferrer"><svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="currentColor" opacity=".16"/><path d="M9.5 7.5v9l7-4.5z" fill="currentColor"/></svg><span><b>Watch the highlights</b><small>Official MLB channel on YouTube</small></span></a>`;
    return bodyOnly ? body : C.sec('highlights', 'Game Highlights', body);
  },

  stat(m) {
    const s = m.stat; if (!s) return '';
    return C.sec('stat', 'Stat of the Game', `<div class="stat-box">
      <div class="stat-head">${s.abbr ? `<span class="abbr">${esc(s.abbr)}</span>` : ''}${s.statName ? `<span class="sname">${esc(s.statName)}</span>` : ''}</div>
      ${s.value || s.player ? `<div class="stat-val">${s.value ? `<span class="val">${esc(s.value)}</span>` : ''}${s.player ? `<span class="who">${esc(s.player)}</span>` : ''}</div>` : ''}
      ${s.definition ? `<p class="stat-def">${esc(s.definition)}</p>` : ''}
      ${s.leagueContext ? `<p class="aside">${esc(s.leagueContext)}</p>` : ''}
      ${s.todayContext ? `<p class="stat-today">${esc(s.todayContext)}</p>` : ''}</div>`);
  },

  otd(m) {
    const d = m.onThisDay; if (!d) return '';
    const label = new Date(`2000-${d.monthDay}T12:00:00`).toLocaleDateString('en-US', { month: 'long', day: 'numeric' });
    return C.sec('otd', 'On This Day', `<div class="otd-box"><div class="otd-date">${label}, ${d.year}</div><h3>${esc(d.headline)}</h3><p>${esc(d.story)}</p></div>`);
  },

  standings(m) {
    const wc = m.wildCard, dv = m.standings;
    const wcT = `<table class="st"><thead><tr><th class="rk"><span class="sr">Rank</span></th><th class="nm" scope="col">Team</th><th scope="col" class="c">L10</th><th scope="col" class="n">W</th><th scope="col" class="n">L</th><th scope="col" class="n">GB</th></tr></thead><tbody>${wc.slice(0, 5).map(r =>
      `<tr class="${r.isM ? 'me' : ''}${r.rank === 3 ? ' cut' : ''}"><td class="rk">${r.rank}</td><td class="nm">${esc(r.name)}</td><td class="c">${trend(r.trend)}</td><td class="n">${r.w}</td><td class="n">${r.l}</td><td class="n gb">${esc(r.gb)}</td></tr>${r.rank === 3 ? '<tr class="cutline" aria-hidden="true"><td colspan="6"><span>Cut line</span></td></tr>' : ''}`).join('')}</tbody></table>`;
    const dvT = `<table class="st"><thead><tr><th class="rk"><span class="sr">Rank</span></th><th class="nm" scope="col">Team</th><th scope="col" class="n">W</th><th scope="col" class="n">L</th><th scope="col" class="n">GB</th></tr></thead><tbody>${dv.map((r, i) =>
      `<tr class="${r.isM ? 'me' : ''}"><td class="rk">${i + 1}</td><td class="nm">${esc(r.name)}</td><td class="n">${r.w}</td><td class="n">${r.l}</td><td class="n gb">${i === 0 ? '—' : '+' + esc(r.gb)}</td></tr>`).join('')}</tbody></table>`;
    return C.sec('standings', 'Standings', `<div class="tabs" role="tablist" aria-label="Standings view">
      <button role="tab" id="tab-wc" aria-controls="pnl-wc" aria-selected="true">Wild Card</button>
      <button role="tab" id="tab-dv" aria-controls="pnl-dv" aria-selected="false" tabindex="-1">Division</button></div>
      <div role="tabpanel" id="pnl-wc" aria-labelledby="tab-wc">${wcT}</div><div role="tabpanel" id="pnl-dv" aria-labelledby="tab-dv" hidden>${dvT}</div>`);
  },

  next(m) {
    const n = m.next; if (!n) return '';
    return C.sec('next', 'Next Game', `<div class="next-box"><div class="dateline">${esc(n.day)} · ${esc(n.time)}</div><div class="matchup">${esc(m.abbr)} vs. ${esc(n.oppAbbr)}</div><div class="n-opp">${esc(n.oppName)}</div><div class="n-venue">${esc(n.venue)}</div>${n.pitcher ? `<div class="n-pitcher"><span>Probable</span> ${esc(n.pitcher)}</div>` : ''}</div>`);
  },

  odds(m) {
    const o = m.odds; if (!o) return '';
    const pct = (o.impliedProb * 100).toFixed(1), tr = m.trend, ok = tr.length >= 2;
    const d = ok ? ((tr[tr.length - 1].implied_prob - tr[0].implied_prob) * 100).toFixed(1) : null;
    return C.sec('odds', 'WS Odds', `<div class="odds-box"><div class="o-fig"><span class="pct">${pct}%</span><span class="o-sub">to win the World Series</span></div>
      ${ok ? `<div class="o-spark">${spark(tr)}<div class="o-row"><span>Last ${tr.length} days</span><span class="d ${Number(d) >= 0 ? 'up' : 'down'}">${Number(d) >= 0 ? '+' : '−'}${Math.abs(d)} pp</span></div></div>` : ''}
      <div class="o-med"><span>Median</span> <b>${o.medianOdds > 0 ? '+' : ''}${o.medianOdds}</b> · ${o.bookmakerCount} US books</div></div>`);
  },
};

function wireTabs() {
  document.querySelectorAll('[role=tablist]').forEach(list => {
    const tabs = [...list.querySelectorAll('[role=tab]')];
    const pick = t => tabs.forEach(x => {
      const on = x === t;
      x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      document.getElementById(x.getAttribute('aria-controls')).hidden = !on;
    });
    tabs.forEach((t, i) => {
      t.addEventListener('click', () => pick(t));
      t.addEventListener('keydown', e => {
        const k = { ArrowRight: i + 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (k == null) return; e.preventDefault();
        const n = tabs[(k + tabs.length) % tabs.length]; n.focus(); pick(n);
      });
    });
  });
}

export async function boot({ id, assemble }) {
  const base = document.createElement('style'); base.textContent = BASE_CSS; document.head.prepend(base);
  const key = new URLSearchParams(location.search).get('team') || 'mariners';
  const [{ teams }, report] = await Promise.all([fetch('/api/teams').then(r => r.json()), fetch(`/api/report?team=${key}`).then(r => r.json())]);
  const team = teams.find(t => t.key === key) ?? teams[0];
  applyTheme(team.theme);
  document.title = team.brandTitle;
  const m = normalize(report, team);
  document.getElementById('app').innerHTML = assemble(m, C);
  wireTabs();
  const dirs = [['a', 'A Cards'], ['b', 'B Scoreboard'], ['c', 'C Print+']];
  const bar = document.createElement('nav'); bar.className = 'proto'; bar.setAttribute('aria-label', 'Prototype controls');
  bar.innerHTML = dirs.map(([k, l]) => `<a href="${k}.html?team=${key}" ${k === id ? 'aria-current="page"' : ''}>${l}</a>`).join('') + '<hr>' +
    teams.map(t => `<a class="sw" href="?team=${t.key}" aria-label="${esc(t.name)} edition" title="${esc(t.name)}" ${t.key === key ? 'aria-current="true"' : ''} style="background:linear-gradient(135deg,${t.theme.navy} 50%,${t.theme.teal} 50%)"></a>`).join('');
  document.body.append(bar);
}
