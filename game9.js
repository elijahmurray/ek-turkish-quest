/* ================= conversation rank: every reply you write earns 1–3 stars; the whole chat gets a letter ================= */
const myScores = D => (D.msgs || []).filter(m => m.who === 'me' && m.score).map(m => m.score);
/* lines you said from the reply ideas don't count against you: the rank is only about lines in your own words */
const ownScores = D => (D.msgs || []).filter(m => m.who === 'me' && m.score && !m.copied).map(m => m.score);
/* simple and readable: two thumbs up great, one up good, one down shaky, two down rough (pixel icons, never emoji) */
/* never a thumbs-down: a beginner who's trying is doing it right. Low scores read as growth, echoed lines as a nudge. */
const THUMB = { uu: ['Harika!', 'Like a local'], u: ['Güzel!', 'Good — they understood you'], grow: ['Gelişiyorsun', 'You’re getting there — every try counts'], echo: ['İlk adım', 'Next time, try one line in your own words — even one word counts'] };
function talkRank(D) {
  const s = ownScores(D); if (!s.length) return myScores(D).length ? 'echo' : '';
  const a = s.reduce((x, y) => x + y, 0) / s.length;
  return a >= 2.7 ? 'uu' : a >= 2 ? 'u' : 'grow';
}
const rankXP = D => ({ uu: 25, u: 10 })[talkRank(D)] || 0;
function rankCard(D) {
  const r = talkRank(D); if (!r) return '';
  const icon = ({ uu: thumbUp(22) + thumbUp(22), u: thumbUp(22), grow: sproutIcon(22), echo: sproutIcon(22) })[r], n = ownScores(D).length;
  return `<div class="rank r${r}"><b>${icon}</b><div><span>${THUMB[r][0]} <small class="en">${THUMB[r][1]}</small></span><small>${n ? `${n} repl${n > 1 ? 'ies' : 'y'} in your own words` : ''}${rankXP(D) ? `${n ? ' · ' : ''}+${rankXP(D)} XP bonus` : ''}</small></div></div>`;
}
function byeChat() {
  const D = DLG; if (!D) return;
  if (D.busy) { D.busy = false; D.tok = (D.tok || 0) + 1; D.err = ''; } /* a hung reply never traps you: leave now, ignore it if it comes */
  if (!['quest', 'chat'].includes(D.kind) || !myScores(D).length) { const who = D.n ? D.n.name : ''; closeDlg(); if (who) toast(`${who}: Güle güle!`); say('Güle güle!'); return; }
  if (D.q && questState(D.q) === 'open') markStuck(D.q);
  D.rbonus = rankXP(D); if (D.rbonus) addXP(D.rbonus);
  D.kind = 'bye'; D.showLog = 0; D.idiom = null; dlgRender(); sfx('bye'); say('Güle güle!');
}
function dlgBye(D) {
  if (D.kind !== 'bye') return '';
  const open = D.q && !D.q.chat && !D.q.daily && !qDone(D.q.id);
  if (D.out) return `${dhead(D.n)}${line('Sonra konuşalım!', 'Let’s talk later!', true)}<div class="qdone"><p class="qd-t">Out of patience</p><p class="story" style="margin:4px 0">Practice your notes at Nermin’s desk, ask the villagers for what you’re missing, then come back.</p>${rankCard(D)}</div><div class="row end"><button class="btn alt" data-act="g-close">Tamam</button><button class="btn co" data-act="g-trstart">Practice now ▶</button></div>`;
  return `${dhead(D.n)}${(b => line(storyTok(b[0]), storyTok(b[1]), true))(vline(D.n, 'bye', ['Güle güle! Yine bekleriz.', 'Bye! Come again.']))}<div class="qdone"><p class="qd-t">Conversation</p>${rankCard(D)}<div class="qd-r">${D.rbonus ? `<span>+${D.rbonus} XP</span>` : ''}${open ? '<span>Quest still open — come back anytime</span>' : ''}</div></div><div class="row end"><button class="btn co" data-act="g-close">Devam ▶</button></div>`;
}
