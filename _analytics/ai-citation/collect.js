async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const label = e => (e.getAttribute('aria-label') || e.innerText || '').trim();
  const find = t => [...document.querySelectorAll('button,[role="menuitem"]')].filter(e => label(e) === t).pop();
  const fire = el => ['pointerdown','mousedown','pointerup','mouseup','click'].forEach(t => el.dispatchEvent(new (t.startsWith('pointer') ? PointerEvent : MouseEvent)(t, {bubbles:true, button:0, pointerType:'mouse'})));
  const host = u => { try { return new URL(u).hostname.replace(/^www\./,''); } catch { return u; } };
  const isGpt = location.hostname.includes('chatgpt');
  let last = '', same = 0;
  for (let i = 0; i < 100 && same < 8; i++) { await sleep(1000); const t = document.querySelector('main')?.innerText || ''; same = (t === last && t.length > 150 && !/ウェブを検索中|検索しています/.test(t)) ? same + 1 : 0; last = t; }
  const main = document.querySelector('main');
  const out = { engine: isGpt ? 'chatgpt' : 'perplexity', answer: main.innerText.slice(0, 350).replace(/\s+/g, ' '), vigorlabInAnswer: false, sources: [] };
  const ext = root => [...root.querySelectorAll('a[href^="http"]')].map(a => a.href).filter(h => !/mapbox|openstreetmap|chatgpt\.com\/|perplexity\.ai/.test(h));
  const inline = ext(main);
  out.inlineHosts = [...new Set(inline.map(host))];
  if (isGpt) {
    let direct = find('ソースを表示');
    if (!direct) { const more = find('その他のアクション'); if (more) { fire(more); await sleep(1500); direct = find('ソースを表示'); } }
    if (direct) { fire(direct); await sleep(3500); }
    const dlg = [...document.querySelectorAll('[role="dialog"]')].find(d => d.innerText.trim().startsWith('情報源'));
    out.sourceDialog = !!dlg;
    out.sources = dlg ? [...new Set(ext(dlg))] : [];
    out.chips = [...main.querySelectorAll('button')].map(label).filter(t => /\+\d/.test(t));
  } else {
    const tab = [...document.querySelectorAll('[role="tab"],button,a')].find(e => e.innerText.trim() === 'リンク');
    if (tab) { fire(tab); await sleep(5000); }
    out.sourceDialog = !!tab;
    out.sources = [...new Set(ext(document.querySelector('main')))];
  }
  out.vigorlabInAnswer = inline.some(u => u.includes('vigorlab')) || /vigorlab/i.test(out.answer);
  out.vigorlabRank = out.sources.findIndex(u => u.includes('vigorlab')) + 1;
  out.vigorlabUrls = out.sources.filter(u => u.includes('vigorlab'));
  out.nSources = out.sources.length;
  out.sources = [...new Set(out.sources.map(host))].slice(0, 12);
  return out;
}
