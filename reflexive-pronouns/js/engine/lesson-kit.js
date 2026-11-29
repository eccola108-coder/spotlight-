/* ../motion-kit/engine/lesson-kit.js */
/* Lesson kit — declarative English-lesson components. Write the HTML, the kit wires it up.
   1) Vocabulary cards (tap = hear the word, the mascot reacts)
        <button class="vocab" data-say="bamboo"><span class="pic">…svg…</span><span class="word">bamboo</span><span class="ipa">/bæmˈbuː/</span></button>
   2) Multiple-choice quiz (questions as JSON; "___" renders as a gap)
        <div class="quiz" data-cols="3" data-quiz='[{"q":"Pandas eat ___.","opts":["bamboo","fish","rice"],"a":0,"why":"They eat bamboo all day!"}]'></div>
   3) Word-order builder (tap the words into the right order)
        <div class="builder" data-answer="Pandas live in China."></div>
   Mascot reactions: the first [data-mascot] on the same slide is called if it has chirp/emit/bob/shake/setMood.
   Events (bubble from the component): lesson:speak {word}, lesson:answer {correct, score, total}, lesson:done {score, total}. */
(function () {
  'use strict';
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mascotOf = el => { const s = el.closest('.slide'); return s && s.querySelector('[data-mascot]'); };
  const call = (m, fn, ...a) => { if (m && typeof m[fn] === 'function') return m[fn](...a); };
  const fire = (el, name, detail) => el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail }));
  const sfx = name => { try { if (window.Sfx) Sfx[name](); } catch (e) { /* audio blocked */ } };
  const cheer = el => { const m = mascotOf(el); call(m, 'chirp'); call(m, 'emit', 'heart', 3); call(m, 'bob', 1.4); };
  const oops = el => { const m = mascotOf(el); call(m, 'shake'); };
  const SPEAKER = '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>';

  /* ── 1 · vocabulary ── */
  function initVocab(card) {
    if (card.dataset.ready) return; card.dataset.ready = '1';
    if (!card.querySelector('.say')) card.insertAdjacentHTML('beforeend', `<span class="say" aria-hidden="true">${SPEAKER}</span>`);
    card.setAttribute('aria-label', 'Hear: ' + card.dataset.say);
    card.addEventListener('click', async () => {
      card.classList.add('speaking');
      const m = mascotOf(card); call(m, 'chirp');
      fire(card, 'lesson:speak', { word: card.dataset.say });
      await (window.Sfx ? Sfx.speak(card.dataset.say) : Promise.resolve());
      card.classList.remove('speaking');
    });
  }

  /* ── 2 · quiz ── */
  function initQuiz(box) {
    if (box.dataset.ready) return; box.dataset.ready = '1';
    let items = [];
    try { items = JSON.parse(box.dataset.quiz); } catch (e) { console.error('quiz JSON', e); return; }
    if (box.dataset.cols) box.style.setProperty('--cols', box.dataset.cols);
    let i = 0, score = 0, results = [], lock = false;
    const render = () => {
      if (i >= items.length) {
        box.innerHTML = `<div class="quiz__done">${score} / ${items.length} ${score === items.length ? '— perfect!' : score >= items.length / 2 ? '— well done!' : '— try again!'}</div>
          <div class="quiz__meta"><span class="quiz__dots">${results.map(r => `<i class="${r ? 'ok' : 'no'}"></i>`).join('')}</span></div>
          <div><button class="btn btn--ghost quiz__again">Play again</button></div>`;
        box.querySelector('.quiz__again').onclick = reset;
        if (score === items.length) { const m = mascotOf(box); call(m, 'dance', 3); call(m, 'emit', 'sparkle', 6); }
        fire(box, 'lesson:done', { score, total: items.length });
        return;
      }
      const it = items[i];
      const q = esc(it.q).replace(/_{3,}/g, '<span class="gap">?</span>');
      box.innerHTML = `<div class="quiz__meta"><span>Question ${i + 1} of ${items.length}</span><span class="quiz__dots">${items.map((_, k) => `<i class="${k < results.length ? (results[k] ? 'ok' : 'no') : k === i ? 'now' : ''}"></i>`).join('')}</span></div>
        <p class="quiz__q">${q}</p>
        <div class="quiz__opts">${it.opts.map((o, k) => `<button class="quiz__opt" data-k="${k}"><span class="key">${'ABCDEF'[k]}</span>${esc(o)}</button>`).join('')}</div>
        <p class="small quiz__why" style="min-height:1.5em;margin:0"></p>`;
      const opts = $$('.quiz__opt', box);
      opts.forEach((b, k) => b.animate([{ opacity: 0, transform: 'translateY(30px)' }, { opacity: 1, transform: 'none' }], { duration: 600, delay: k * 70, easing: 'cubic-bezier(.16,1,.3,1)', fill: 'backwards' }));
      opts.forEach(b => b.addEventListener('click', () => {
        if (lock) return; lock = true;
        const k = +b.dataset.k, ok = k === it.a;
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) opts[it.a].classList.add('right');
        results.push(ok); if (ok) score++;
        ok ? (sfx('correct'), cheer(box)) : (sfx('wrong'), oops(box));
        const gap = box.querySelector('.gap'); if (gap) gap.textContent = it.opts[it.a];
        if (it.why) box.querySelector('.quiz__why').textContent = it.why;
        fire(box, 'lesson:answer', { correct: ok, score, total: items.length });
        setTimeout(() => { i++; lock = false; render(); }, it.why ? 2200 : 1300);
      }));
    };
    const reset = () => { i = 0; score = 0; results = []; lock = false; render(); };
    box._reset = reset;
    render();
  }

  /* ── 3 · word-order builder ── */
  function initBuilder(box) {
    if (box.dataset.ready) return; box.dataset.ready = '1';
    const answer = box.dataset.answer.trim(), words = answer.split(/\s+/);
    box.innerHTML = `<div class="builder__line" aria-label="Your sentence"></div><div class="builder__bank"></div>
      <div class="builder__tools"><button class="btn b-check">Check</button><button class="btn btn--ghost b-reset">Start again</button>${box.dataset.hint ? `<span class="small">${esc(box.dataset.hint)}</span>` : ''}</div>`;
    const line = box.querySelector('.builder__line'), bank = box.querySelector('.builder__bank');
    const tile = w => { const t = document.createElement('button'); t.className = 'tile'; t.textContent = w; t.onclick = () => { (t.parentNode === bank ? line : bank).appendChild(t); line.classList.remove('right', 'wrong'); sfx('pop'); }; return t; };
    const reset = () => { line.innerHTML = ''; bank.innerHTML = ''; line.classList.remove('right', 'wrong'); let order = shuffle(words); if (order.join(' ') === answer && words.length > 1) order = order.reverse(); order.forEach(w => bank.appendChild(tile(w))); };
    box.querySelector('.b-reset').onclick = reset;
    box.querySelector('.b-check').onclick = () => {
      const said = $$('.tile', line).map(t => t.textContent).join(' ');
      const ok = said === answer;
      line.classList.remove('right', 'wrong'); void line.offsetWidth; line.classList.add(ok ? 'right' : 'wrong');
      ok ? (sfx('correct'), cheer(box), window.Sfx && Sfx.speak(answer)) : (sfx('wrong'), oops(box));
      fire(box, 'lesson:answer', { correct: ok, score: ok ? 1 : 0, total: 1 });
    };
    box._reset = reset;
    reset();
  }

  function init(root = document) {
    $$('.vocab[data-say]', root).forEach(initVocab);
    $$('.quiz[data-quiz]', root).forEach(initQuiz);
    $$('.builder[data-answer]', root).forEach(initBuilder);
  }
  /* reset practice when its slide is left, so it is fresh next time */
  document.addEventListener('slide:leave', e => $$('.quiz, .builder', e.target).forEach(b => b._reset && b._reset()));
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => init()); else init();
  window.LessonKit = { init };
})();
