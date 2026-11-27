/* Blackline preview v2 (2026-11-27): the page's own parts (the film is film-engine.js, theme + header are site.js).
   Everything with a price, a term or a car fact is rendered from data/fleet.json (one source). A null there renders
   as [to confirm]; nothing is ever filled with a guess.
   Motion: every scroll-driven part (portal, Light Box pin, stacked panels, the thread, the closing word) runs from ONE
   rAF loop, only while its block is near the screen (IntersectionObserver), reads all layout first and writes after,
   and only ever writes transform, opacity, stroke-dashoffset or a clip. Reduced motion: everything drawn and still. */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const deskQ = matchMedia('(min-width: 761px) and (min-height: 561px)');
  const phoneSetQ = matchMedia('(max-aspect-ratio: 1/1)');   // the engine's phone frame set (data-phone on the film): upright screens only; sideways phones get the wide film
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  document.documentElement.classList.add('js');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const TBC = '<span class="tbc">[to confirm]</span>';
  const money = (n) => '$' + Number(n).toLocaleString('en-CA');
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  let D = null;

  // ---------- kinetic headlines: blurred to sharp word by word, one calm violet streak ----------
  const kinIO = !reduce && 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add('on'); kinIO.unobserve(e.target); }
  }), { rootMargin: '0px 0px -4% 0px', threshold: 0.01 }) : null;
  const kinetic = (h) => {
    if (h.dataset.kin) return; h.dataset.kin = '1';
    const plain = h.innerHTML;
    const walk = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) frag.appendChild(document.createTextNode(part));
            else { const s = document.createElement('span'); s.className = 'w'; s.textContent = part; frag.appendChild(s); }
          });
          node.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') walk(n);
      });
    };
    if (!reduce) {
      walk(h);
      const kw = document.createElement('span'); kw.className = 'kw'; kw.setAttribute('data-motion', '');
      while (h.firstChild) kw.appendChild(h.firstChild);
      h.appendChild(kw);
      const ws = $$('.w', h), step = Math.min(0.045, 0.16 / Math.max(1, ws.length - 1));
      ws.forEach((w, i) => w.style.setProperty('--d', (i * step).toFixed(3) + 's'));
      const st = document.createElement('span'); st.className = 'streak'; st.setAttribute('aria-hidden', 'true'); st.innerHTML = plain;
      h.appendChild(st);
      if (kinIO) kinIO.observe(h); else h.classList.add('on');
    }
  };
  const kinAll = () => $$('.kin').forEach(kinetic);

  // ---------- shared text for prices: km and deposit always sit next to a price (rules page) ----------
  const lines = (T) => ({
    km: T.km_per_day === null ? TBC + ', extra km rate ' + TBC : esc(T.km_per_day) + ' km' + (T.km_extra_rate !== null ? ', then ' + money(T.km_extra_rate) + '/km' : ', extra km rate ' + TBC),
    age: T.min_age + '+ with a ' + esc(T.licence) + ' licence' + (T.min_age_confirmed ? '' : ' ' + TBC),
    release: T.deposit_release === null ? TBC : esc(T.deposit_release),
    allin: T.mandatory_fees_confirmed ? 'Per ' + esc(T.rental_day) + ' day, all-in + HST' : 'Per ' + esc(T.rental_day) + ' day + HST. Mandatory fees ' + TBC,
    card: T.deposit_card === null ? TBC : esc(T.deposit_card),
    insUnit: T.insurance_unit ? ' ' + esc(T.insurance_unit) : ' (per day or per rental ' + TBC + ')',
  });

  // ---------- render from fleet.json ----------
  const render = () => {
    const T = D.terms, B = D.business, L = lines(T);
    const tl = $('[data-terms-line]');
    if (tl) tl.innerHTML = `${L.allin}. Deposit ${money(T.deposit)} (${money(T.reserve_today)} to reserve, held and refunded on return). Card: ${L.card}. Km per day: ${L.km}. Insurance from ${money(T.insurance_from)}${L.insUnit}, or use your own.`;

    D.cars.forEach((c) => {
      const sec = $(`[data-car="${c.id}"]`); if (!sec) return;
      const head = $('[data-car-head]', sec);
      head.classList.add('car-head');
      head.innerHTML = `<span class="num">${c.num} / ${String(D.cars.length).padStart(2, '0')}</span><span class="make">${esc(c.make)}</span><h2 class="kin" id="h-${c.id}">${esc(c.model)}</h2><span class="stage">${esc(c.stage)}</span><p class="lede">${esc(c.line)}</p>`;
      const sheet = `<div class="plate plate-bleed sheet"><h3>Build sheet</h3><ul>${c.build.map((b, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span>${esc(b)}</li>`).join('')}</ul>
          <p class="spec"><span>Body <b>${esc(c.body)}</b></span><span>Tune <b>${esc(c.stage)}</b></span></p></div>`;
      const price = `<div class="plate plate-bleed price beam"><h3>${esc(c.short)} · day rate</h3>
          <p class="rate"><b>${money(c.rate)}</b><span>/ day</span></p>
          <p class="allin">${L.allin}.</p>
          <dl>
            <dt>Deposit</dt><dd>${money(T.deposit)}. ${money(T.reserve_today)} to reserve, held and refunded on return. Release time: ${L.release}. Card: ${L.card}</dd>
            <dt>Km per day</dt><dd>${L.km}</dd>
            <dt>Insurance</dt><dd>From ${money(T.insurance_from)}${L.insUnit}, or your own</dd>
            <dt>Driver</dt><dd>${L.age}</dd>
          </dl>
          <a class="btn btn-accent" href="#reserve" data-pick="${c.id}">Reserve the ${esc(c.short)}</a>
          <button class="btn btn-ghost btn-photos" type="button" data-photos="${c.id}">See the photos</button></div>`;
      // a car with two clips (E63: front, then cabin) splits its plates over the two holds
      const s1 = $('[data-car-body="sheet"]', sec), s2 = $('[data-car-body="price"]', sec), both = $('[data-car-body=""]', sec);
      if (s1) s1.innerHTML = sheet; if (s2) s2.innerHTML = price; if (both) both.innerHTML = sheet + price;
    });

    const steps = $('[data-steps]');
    if (steps) steps.innerHTML = [
      ['01', 'Reserve', money(T.reserve_today), `Pay ${money(T.reserve_today)} to hold your car and dates. It is part of the ${money(T.deposit)} deposit.`],
      ['02', 'Pick up', money(T.deposit_at_pickup), `Pay the other ${money(T.deposit_at_pickup)} of the deposit at Unit 20, 140 Regina Rd, show your licence, take the keys.`],
      ['03', 'Return', money(T.deposit), `Bring it back on time and the deposit is refunded. Release time: ${L.release}.`],
    ].map(([n, h, a, p]) => `<li><span class="s-dot" aria-hidden="true"></span><span class="s-num">${n}</span><h3>${h}</h3><p class="s-amt">${a}</p><p>${p}</p></li>`).join('');
    const rt = $('[data-rating]');
    if (rt) rt.innerHTML = `${B.rating} on Google from about ${B.reviews_about} reviews. <a href="${B.maps}" target="_blank" rel="noopener">Read them on Google Maps</a>`;

    const faq = $('[data-faq]');
    if (faq) faq.innerHTML = [
      ['What do I need to rent?', `<p>You must be ${L.age}. Bring your licence. Card for the deposit: ${L.card}.</p>`],
      ['How does the deposit work?', `<p>The deposit is ${money(T.deposit)}. You pay ${money(T.reserve_today)} when you reserve, which holds the car and your dates and counts toward the deposit. You pay the other ${money(T.deposit_at_pickup)} at pickup. It is held while you have the car and refunded on return. Release time: ${L.release}.</p>`],
      ['Is insurance included?', `<p>Not in the day rate. Use your own coverage, or tick the box when you reserve and add Blackline's from ${money(T.insurance_from)}.</p>`],
      ['How many km can I drive?', `<p>Km per day: ${L.km}.</p>`],
      ['What has been done to the cars?', D.cars.map((c) => `<p><b>${esc(c.make)} ${esc(c.model)}:</b> ${c.build.map(esc).join(', ')}.</p>`).join('')],
      ['Where do I pick up?', `<p>${esc(B.street)}, ${esc(B.city)} ${esc(B.postal)}. ${esc(B.hours)}. <a href="${B.maps}" target="_blank" rel="noopener">Open in Google Maps</a>.</p>`],
    ].map(([q, a]) => `<details><summary>${q}</summary><div class="a">${a}</div></details>`).join('');

    // pick-your-car bays over the last film still (E63 S left, M4 centre, RS5 right, as in the overhead shot)
    const bays = $('[data-bays]');
    if (bays) bays.innerHTML = ['e63', 'm4', 'rs5'].map((id) => D.cars.find((c) => c.id === id)).filter(Boolean)
      .map((c) => `<button class="bay" type="button" data-bay="${c.id}" aria-pressed="false" aria-label="Pick the ${esc(c.make)} ${esc(c.model)}, ${money(c.rate)} a day"><span class="bay-glow" aria-hidden="true"></span><span class="bay-tag"><b>${esc(c.short)}</b><small>${money(c.rate)} / day</small><i>Book</i></span></button>`).join('');

    const sel = $('[data-car-select]');
    if (sel) sel.innerHTML = D.cars.map((c) => `<option value="${c.id}">${esc(c.make)} ${esc(c.model)} · ${esc(c.stage)} · ${money(c.rate)}/day</option>`).join('');
    const il = $('[data-ins-label]');
    if (il) il.textContent = `I need insurance (from ${money(T.insurance_from)})`;
  };

  // ---------- THE BOOKING SHEET (funnel) ----------
  // One question per step: dates, who is driving, two checks, review. The price rides in the bar the whole way.
  // send() is the one place the live site talks to the client's CRM: called when the contact step is done (a lead
  // even if they stop there) and on the final send. Preview: a stub, nothing leaves the browser.
  const send = (stage, data) => { void stage; void data; };
  const STEPS = ['dates', 'you', 'check', 'review'];
  const BK = { car: null, i: 0, picked: '' };
  const isoDay = (d) => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const addDays = (iso, n) => { const d = new Date(iso + 'T12:00'); d.setDate(d.getDate() + n); return isoDay(d); };
  const niceDay = (iso) => new Date(iso + 'T12:00').toLocaleDateString('en-CA', { weekday: 'short', month: 'short', day: 'numeric' });
  const syncBays = () => $$('.bay').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.bay === BK.picked)));
  const book = () => {
    const dlg = $('[data-book]'), f = $('[data-bk]'); if (!dlg || !f || !dlg.showModal) return;
    const T = D.terms, L = lines(T), err = $('[data-bk-err]', f), body = $('[data-bk-body]', f);
    const step = (k) => $(`[data-step="${k}"]`, f);
    const today = isoDay(new Date());
    f.from.min = today; f.to.min = addDays(today, 1);
    $('[data-bk-time]', f).innerHTML = ['12:00', '13:00', '14:00', '15:00', '16:00', '17:00', '18:00', '19:00']
      .map((t) => `<option value="${t}">${Number(t.slice(0, 2)) > 12 ? Number(t.slice(0, 2)) - 12 : 12}:00 pm</option>`).join('');
    $('[data-bk-driver]', f).innerHTML = `<b>I'm ${T.min_age} or older</b>with a ${esc(T.licence)} licence${T.min_age_confirmed ? '' : ' ' + TBC}`;
    $('[data-bk-ins-add]', f).textContent = `Add Blackline's, from ${money(T.insurance_from)}`;
    const days = () => { const a = f.from.value, b = f.to.value; if (!a || !b) return null; const n = Math.round((new Date(b + 'T12:00') - new Date(a + 'T12:00')) / 864e5); return n > 0 ? n : null; };
    const car = () => D.cars.find((c) => c.id === BK.car) || D.cars[0];
    const drawCar = () => {
      const c = car(), ph = c.slides.find((s) => s.own) || c.slides[0];
      $('[data-bk-car]', f).innerHTML = `<img src="${ph.m}" alt="${esc(ph.alt)}" width="640" height="800">
        <div class="bk-car-t"><span>${esc(c.make)} · ${esc(c.stage)}</span><b>${esc(c.model)}</b><small>${money(c.rate)} / day + HST</small></div>
        <div class="bk-swap" role="group" aria-label="Change car">${D.cars.map((x) => `<button type="button" data-swap="${x.id}" aria-pressed="${x.id === c.id}">${esc(x.short)}</button>`).join('')}</div>`;
    };
    const drawSum = () => {
      const c = car(), d = days();
      $('[data-bk-sum]', f).innerHTML = d ? `<b>${money(c.rate * d)}</b> + HST<small>${esc(c.short)} · ${d} day${d > 1 ? 's' : ''}</small>` : `<b>${money(c.rate)}</b> / day<small>${esc(c.short)} · pick your dates</small>`;
      $$('[data-len]', f).forEach((b) => b.setAttribute('aria-pressed', String(d !== null && Number(b.dataset.len) === d)));
    };
    const drawReview = () => {
      const c = car(), d = days(), ins = f.ins.value === 'add';
      $('[data-bk-review]', f).innerHTML = `<dl>
        <dt>Car</dt><dd>${esc(c.make)} ${esc(c.model)}</dd>
        <dt>Pick-up</dt><dd>${niceDay(f.from.value)}, ${f.time.selectedOptions[0].text}</dd>
        <dt>Return</dt><dd>${niceDay(f.to.value)}</dd>
        <dt>Driver</dt><dd>${esc(f.name.value.trim())}<br>${esc(f.phone.value.trim())}</dd>
        <dt>Rental</dt><dd>${money(c.rate)} x ${d} = ${money(c.rate * d)} + HST</dd>
        <dt>Insurance</dt><dd>${ins ? "Blackline's, from " + money(T.insurance_from) + L.insUnit : 'Your own'}</dd>
        <dt>Mandatory fees</dt><dd>${T.mandatory_fees_confirmed ? 'None' : TBC}</dd>
        <dt>Km per day</dt><dd>${L.km}</dd>
        <dt>Deposit</dt><dd>${money(T.deposit)}, refunded on return</dd>
        <div class="due" style="display:contents"><dt>Due when confirmed</dt><dd>${money(T.reserve_today)}</dd></div>
        <dt>At pickup</dt><dd>${money(T.deposit_at_pickup)}</dd></dl>`;
    };
    const go = (i, back) => {
      BK.i = i; err.textContent = '';
      const k = i < STEPS.length ? STEPS[i] : 'done';
      $$('[data-step]', f).forEach((s) => { s.hidden = s.dataset.step !== k; s.classList.remove('in', 'back'); });
      const s = step(k); void s.offsetWidth; s.classList.add('in'); if (back) s.classList.add('back');
      if (k === 'review') drawReview();
      const done = k === 'done';
      f.classList.toggle('is-done', done);
      $('[data-bk-prog]', f).style.transform = `scaleX(${done ? 1 : (i + 1) / STEPS.length})`;
      $('[data-bk-count]', f).textContent = done ? 'Request ready' : `Step ${i + 1} of ${STEPS.length}`;
      $('[data-bk-back]', f).hidden = i === 0 || done;
      $('[data-bk-next]', f).textContent = done ? 'Done' : k === 'review' ? 'Send request' : 'Next';
      body.scrollTop = 0;
      const q = $('.bk-q', s); if (q) q.focus({ preventScroll: true });
    };
    const fail = (msg, el) => { err.textContent = msg; if (el) el.focus(); return false; };
    const ok = () => {
      const k = STEPS[BK.i];
      if (k === 'dates') {
        if (!f.from.value) return fail('Pick your pick-up date.', f.from);
        if (!days()) return fail('Pick a return date after the pick-up date.', f.to);
      }
      if (k === 'you') {
        if (f.name.value.trim().length < 2) return fail('Add your full name.', f.name);
        if (f.phone.value.replace(/\D/g, '').length < 10) return fail('Add a mobile number Blackline can text.', f.phone);
        if (f.email.value.trim() && !/^\S+@\S+\.\S+$/.test(f.email.value.trim())) return fail('That email does not look right. Fix it or leave it empty.', f.email);
      }
      if (k === 'check' && !f.driver.checked) return fail(`Blackline rents to drivers ${T.min_age}+ with a ${T.licence} licence. Tick the box to go on.`, f.driver);
      return true;
    };
    const data = () => ({ car: BK.car, from: f.from.value, to: f.to.value, time: f.time.value, name: f.name.value.trim(), phone: f.phone.value.trim(), email: f.email.value.trim(), insurance: f.ins.value, optin: f.optin.checked });
    f.addEventListener('submit', (e) => {
      e.preventDefault();
      if (BK.i >= STEPS.length) { dlg.close(); return; }
      if (!ok()) return;
      if (STEPS[BK.i] === 'you') send('lead', data());
      if (STEPS[BK.i] === 'review') {
        send('request', data());
        const c = car();
        $('[data-bk-done]', f).textContent = `${f.name.value.trim().split(' ')[0]}, your ${c.make} ${c.model} request for ${niceDay(f.from.value)} is ready. Blackline texts ${f.phone.value.trim()} to confirm.`;
      }
      go(BK.i + 1);
    });
    $('[data-bk-back]', f).addEventListener('click', () => go(Math.max(0, BK.i - 1), true));
    $('[data-bk-close]', f).addEventListener('click', () => dlg.close());
    dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
    const fresh = () => { f.reset(); f.to.min = addDays(today, 1); BK.i = 0; };
    dlg.addEventListener('close', () => { document.documentElement.classList.remove('bk-lock'); if (BK.i >= STEPS.length) { fresh(); go(0); drawSum(); } });
    f.addEventListener('click', (e) => {
      const sw = e.target.closest('[data-swap]');
      if (sw) { BK.car = BK.picked = sw.dataset.swap; drawCar(); drawSum(); syncBays(); if (STEPS[BK.i] === 'review') drawReview(); return; }
      const ln = e.target.closest('[data-len]');
      if (ln) { if (!f.from.value) f.from.value = addDays(today, 1); f.to.value = addDays(f.from.value, Number(ln.dataset.len)); err.textContent = ''; drawSum(); }
    });
    f.from.addEventListener('change', () => { if (f.from.value) { f.to.min = addDays(f.from.value, 1); if (!f.to.value || f.to.value <= f.from.value) f.to.value = addDays(f.from.value, 1); } drawSum(); });
    f.to.addEventListener('change', drawSum);
    BK.open = (id) => {
      BK.car = D.cars.some((c) => c.id === id) ? id : (BK.car || D.cars[0].id); BK.picked = BK.car;
      if (BK.i >= STEPS.length) fresh();
      drawCar(); drawSum(); syncBays();
      document.documentElement.classList.add('bk-lock');
      dlg.showModal(); go(BK.i);
    };
    const rc = $('[data-reserve-cars]');
    if (rc) rc.innerHTML = D.cars.map((c) => { const ph = c.slides.find((s) => s.own) || c.slides[0]; return `<button class="rc" type="button" data-book-car="${c.id}"><img src="${ph.m}" alt="" width="640" height="800" loading="lazy"><span class="rc-t"><small>${esc(c.make)} · ${esc(c.stage)}</small><b>${esc(c.model)}</b><span>${money(c.rate)} / day</span></span><span class="rc-go" aria-hidden="true">Book</span></button>`; }).join('');
    // footer: fleet rows and the open-now pill, from the same fleet data
    const ff = $('[data-foot-fleet]');
    if (ff) ff.innerHTML = D.cars.map((c) => `<li><a href="#${c.id}"><span class="ff-n">${esc(c.num)}</span><span class="ff-m">${esc(c.make)} ${esc(c.model)}<small>${esc(c.stage)}</small></span><span class="ff-r">${money(c.rate)}<small>/ day</small></span></a></li>`).join('');
    const op = $('[data-open]'), B = D.business || {};
    if (op && B.open_from != null && B.open_until != null) {
      const ampm = (h) => (h % 12 || 12) + (h < 12 ? ' am' : ' pm');
      const tick = () => {
        let h = new Date().getHours() + new Date().getMinutes() / 60;
        try { const p = new Intl.DateTimeFormat('en-CA', { timeZone: B.timezone || 'America/Toronto', hour: 'numeric', minute: 'numeric', hourCycle: 'h23' }).formatToParts(new Date());
          h = +p.find((x) => x.type === 'hour').value + +p.find((x) => x.type === 'minute').value / 60; } catch (e) {}
        const open = h >= B.open_from && h < B.open_until;
        op.classList.toggle('is-open', open);
        op.lastElementChild.textContent = open ? `Open now · until ${ampm(B.open_until)}` : `Closed · opens ${ampm(B.open_from)}${h >= B.open_until ? ' tomorrow' : ''}`;
      };
      tick(); setInterval(tick, 60000);
    }
    document.addEventListener('click', (e) => {
      const t = e.target.closest('[data-bay], [data-pick], [data-book-car], a[href="#reserve"]'); if (!t || dlg.contains(t)) return;
      e.preventDefault();
      BK.open(t.dataset.bay || t.dataset.pick || t.dataset.bookCar || BK.car);
    });
    go(0);
  };

  // ---------- THE LIGHT BOX ----------
  const LB = { cur: -1, car: -1, slides: [], els: [], desk: false, pinned: false };
  const lightbox = () => {
    LB.slides = D.cars.flatMap((c, ci) => c.slides.map((s, si) => ({ ...s, c, ci, si })));   // the viewer needs these even with no Light Box
    const root = $('[data-lightbox]'); if (!root) return;
    const T = D.terms;
    LB.root = root; LB.pin = $('[data-lb-pin]', root); LB.box = $('[data-lb-slides]', root);
    LB.slides = D.cars.flatMap((c, ci) => c.slides.map((s, si) => ({ ...s, c, ci, si })));
    LB.box.innerHTML = LB.slides.map((s, i) => `<figure class="lb-s" data-i="${i}"><picture><source media="(max-width: 760px), (max-height: 560px)" srcset="${s.m}" width="640" height="800"><img src="${s.d}" alt="${esc(s.alt)}" width="960" height="1200" loading="lazy" decoding="async"></picture></figure>`).join('');
    LB.els = $$('.lb-s', LB.box);
    $('[data-lb-rows]', root).innerHTML = D.cars.map((c, ci) => `<li><button type="button" data-lb-car="${ci}"><span class="r-num">${c.num}</span><span class="r-name">${esc(c.model)}<small>${esc(c.make)} · ${esc(c.stage)}</small></span><span class="r-rate">${money(c.rate)}<small>/ day</small></span></button></li>`).join('');
    $('[data-lb-chips]', root).innerHTML = D.cars.map((c, ci) => `<button type="button" data-lb-car="${ci}" aria-pressed="false">${esc(c.short)}</button>`).join('');
    $('[data-lb-ghosts]', root).innerHTML = D.cars.map((c) => `<span>${c.num}</span>`).join('');
    const sweep = $('.lb-sweep', root); sweep.innerHTML = '<i></i>';
    const chip = $('[data-lb-chip]', root), cap = $('[data-lb-cap]', root), count = $('[data-lb-count]', root);
    const total = LB.slides.length, pad = (n) => String(n).padStart(2, '0');

    const set = (i, force) => {
      i = clamp(i, 0, total - 1) | 0;
      if (i === LB.cur && !force) return;
      const prev = LB.cur; LB.cur = i;
      const s = LB.slides[i];
      if (LB.desk) {
        const a = LB.els[prev], b = LB.els[i];
        if (a && a !== b && !force) { a.classList.remove('cur', 'in'); a.classList.add('out'); clearTimeout(a._t); a._t = setTimeout(() => a.classList.remove('out'), 620); }
        b.classList.remove('out', 'in'); b.classList.add('cur');
        if (!reduce && prev !== -1 && !force) { void b.offsetWidth; b.classList.add('in'); }
      }
      cap.textContent = s.own ? `Blackline's own ${s.c.model}` : 'AI illustration';
      count.textContent = `${pad(i + 1)} / ${pad(total)}`;
      if (s.ci !== LB.car || force) {
        const carChanged = LB.car !== -1 && s.ci !== LB.car;
        LB.car = s.ci; const c = s.c;
        chip.innerHTML = `<span class="c-name">${c.num} · ${esc(c.make)} ${esc(c.model)} · ${esc(c.stage)}</span><p class="c-rate"><b>${money(c.rate)}</b> / day + HST</p><small>Mandatory fees ${T.mandatory_fees_confirmed ? 'included' : TBC} · Deposit ${money(T.deposit)}, ${money(T.reserve_today)} to reserve · Km per day: ${T.km_per_day === null ? TBC : esc(T.km_per_day) + ' km'}</small><a class="btn btn-accent" href="#reserve" data-pick="${c.id}">Reserve this car</a>`;
        $$('[data-lb-rows] button', root).forEach((b, k) => b.setAttribute('aria-current', String(k === s.ci)));
        $$('[data-lb-chips] button', root).forEach((b, k) => b.setAttribute('aria-pressed', String(k === s.ci)));
        $$('[data-lb-ghosts] span', root).forEach((g, k) => g.classList.toggle('on', k === s.ci));
        if (carChanged && LB.desk && !reduce && sweep.firstChild.animate) sweep.firstChild.animate([{ transform: 'translateX(-130%) skewX(-18deg)' }, { transform: 'translateX(340%) skewX(-18deg)' }], { duration: 1100, easing: 'cubic-bezier(.45,.05,.25,1)' });
      }
    };
    LB.set = set;

    const slideY = (i) => { const top = LB.pin.getBoundingClientRect().top + scrollY, span = LB.pin.offsetHeight - innerHeight; return top + ((i + 0.5) / total) * span; };
    const goCar = (ci) => {
      const i = ci * 3;
      if (LB.pinned) scrollTo({ top: slideY(i), behavior: reduce ? 'auto' : 'smooth' });
      else if (LB.desk) set(i);
      else LB.box.scrollTo({ left: i * LB.box.clientWidth, behavior: reduce ? 'auto' : 'smooth' });
    };
    root.addEventListener('click', (e) => { const b = e.target.closest('[data-lb-car]'); if (b) goCar(+b.dataset.lbCar); });
    // desk hover: a short dwell, so sweeping the mouse over the list does not throw the page around
    let dwell = 0;
    const rows = $('[data-lb-rows]', root);
    rows.addEventListener('pointerover', (e) => {
      const b = e.target.closest('[data-lb-car]'); if (!b || e.pointerType !== 'mouse') return;
      clearTimeout(dwell); dwell = setTimeout(() => { if (+b.dataset.lbCar !== LB.car) goCar(+b.dataset.lbCar); }, 220);
    });
    rows.addEventListener('pointerleave', () => clearTimeout(dwell));
    LB.box.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openViewer(); return; }
      const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return;
      e.preventDefault();
      const i = clamp(LB.cur + d, 0, total - 1);
      if (LB.pinned) scrollTo({ top: slideY(i), behavior: 'auto' }); else if (LB.desk) set(i); else LB.box.scrollTo({ left: i * LB.box.clientWidth });
    });
    LB.box.addEventListener('click', () => openViewer());

    // phone: the swipe row tells us which slide is showing
    const vis = 'IntersectionObserver' in window ? new IntersectionObserver((es) => es.forEach((e) => {
      const on = e.isIntersecting && e.intersectionRatio > 0.55;
      e.target.classList.toggle('vis', on && !LB.desk);
      if (!LB.desk && on) set(+e.target.dataset.i);
    }), { root: LB.box, threshold: [0, 0.6] }) : null;
    if (vis) LB.els.forEach((el) => vis.observe(el));

    const mode = () => {
      const desk = deskQ.matches, pinned = desk && !reduce;
      if (desk === LB.desk && pinned === LB.pinned && LB.cur !== -1) return;
      LB.desk = desk; LB.pinned = pinned;
      LB.els.forEach((el) => el.classList.remove('cur', 'out', 'in', 'vis'));
      const keep = Math.max(0, LB.cur); LB.cur = -1; LB.car = -1; set(keep, true);
      if (!desk) LB.box.scrollLeft = keep * LB.box.clientWidth;
    };
    mode(); if (deskQ.addEventListener) deskQ.addEventListener('change', mode); else deskQ.addListener(mode);
    if ('IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => root.classList.toggle('live', e.isIntersecting))).observe(root);
  };

  // ---------- full-screen viewer: the current car's three slides ----------
  // opened from the Light Box (current slide) or from a car's "See the photos" button (that car, first photo)
  const openViewer = (ci, si) => {
    const v = $('[data-viewer]'); if (!v || !v.showModal) return;
    if (ci === undefined) { if (LB.cur < 0) return; ci = LB.slides[LB.cur].ci; si = LB.slides[LB.cur].si; }
    const group = LB.slides.filter((x) => x.ci === ci); if (!group.length) return;
    const s = group[si || 0];
    const row = $('[data-v-row]', v), cap = $('[data-v-cap]', v);
    row.innerHTML = group.map((x) => `<img src="${x.d}" alt="${esc(x.alt)}" width="960" height="1200" decoding="async">`).join('');
    const say = (k) => { const x = group[k]; cap.textContent = `${x.own ? "Blackline's own " + x.c.model : 'AI illustration'} · ${k + 1} of ${group.length}`; };
    v.showModal(); row.scrollLeft = s.si * row.clientWidth; say(s.si);
    row.onscroll = () => say(clamp(Math.round(row.scrollLeft / row.clientWidth), 0, group.length - 1));
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-photos]'); if (!b) return;
    openViewer(D.cars.findIndex((c) => c.id === b.dataset.photos), 0);
  });
  const vw = $('[data-viewer]');
  if (vw) { $('[data-v-close]', vw).addEventListener('click', () => vw.close()); vw.addEventListener('click', (e) => { if (e.target === vw) vw.close(); }); }

  // ---------- the scroll modules (one loop) ----------
  const mods = [];
  const mod = (el, measure) => { if (el) mods.push({ el, measure, on: false }); };

  const setup = () => {
    // portal: violet frames grow from the centre as the film settles, the fill follows; the garage then rises over it
    const pz = $('[data-portal-zone]'), portal = $('[data-portal]'), fill = $('[data-portal-fill]');
    mod(pz, () => {
      const vh = innerHeight, top = pz.getBoundingClientRect().top;
      const p = clamp((0.42 * vh - top) / (0.78 * vh)), e = p * p;
      return () => {
        portal.style.transform = `scale(${(0.18 + 1.55 * e).toFixed(4)})`;
        portal.style.opacity = (clamp(p * 2.4) * (1 - clamp((p - 0.85) / 0.15) * 0.6)).toFixed(3);
        fill.style.opacity = Math.pow(p, 1.5).toFixed(3);
      };
    });

    // Light Box pin: scroll progress picks 1 of 9 slides
    mod(LB.pin, () => {
      if (!LB.pinned) return null;
      const r = LB.pin.getBoundingClientRect(), span = r.height - innerHeight;
      const i = Math.floor(clamp(-r.top / span, 0, 0.9999) * LB.slides.length);
      return () => LB.set(i);
    });

    // stacked panels: the one under the next scales to 0.94 and dims
    const panels = $$('[data-panel]');
    panels.forEach((pn, k) => {
      const next = panels[k + 1]; if (!next) return;
      const inner = $('.panel-in', pn);
      mod(pn, () => {
        const q = clamp(1 - next.getBoundingClientRect().top / innerHeight);
        return () => { inner.style.transform = q > 0 ? `scale(${(1 - 0.06 * q).toFixed(4)})` : ''; pn.style.setProperty('--dim', (0.55 * q).toFixed(3)); };
      });
    });

    // the thread: each svg draws between data-t-start and data-t-end (shares of the screen for its top edge);
    // each path draws over its own data-seg part of that
    $$('[data-thread]').forEach((svg) => {
      const s0 = parseFloat(svg.dataset.tStart), s1 = parseFloat(svg.dataset.tEnd);
      const paths = $$('path', svg).map((p) => { const [a, b] = p.dataset.seg.split(',').map(Number); return { p, a, b, k: '' }; });
      const dots = svg.classList.contains('road') ? $$('.s-dot', svg.parentNode) : [];
      const horiz = svg.classList.contains('road-x');
      mod(svg, () => {
        const r = svg.getBoundingClientRect(); if (!r.width || !r.height) return null;
        const vh = innerHeight, p = clamp((s0 * vh - r.top) / ((s0 - s1) * vh));
        const dotAt = dots.map((d) => { const dr = d.getBoundingClientRect(); return horiz ? (dr.left + dr.width / 2 - r.left) / r.width : (dr.top + dr.height / 2 - r.top) / r.height; });
        return () => {
          for (const x of paths) { const v = (1 - clamp((p - x.a) / (x.b - x.a))).toFixed(4); if (v !== x.k) { x.k = v; x.p.style.strokeDashoffset = v; } }
          dots.forEach((d, k) => d.classList.toggle('lit', p >= dotAt[k] - 0.01));
        };
      });
    });

    // the closing word fills left to right as you arrive
    const closer = $('[data-closer]');
    if (closer && 'IntersectionObserver' in window) new IntersectionObserver((es) => es.forEach((e) => closer.classList.toggle('on', e.isIntersecting))).observe(closer);
    mod(closer, () => {
      const r = closer.getBoundingClientRect(), vh = innerHeight;
      const f = clamp((vh * 0.98 - r.top) / (vh * 0.55));
      return () => closer.style.setProperty('--f', f.toFixed(4));
    });
  };

  let raf = 0;
  const tick = () => {
    raf = 0;
    const writes = [];
    for (const m of mods) if (m.on) { const w = m.measure(); if (w) writes.push(w); }
    for (const w of writes) w();
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(tick); };

  // ---------- sizes that depend on the screen (measured once per resize, never per frame) ----------
  const fit = (el, maxW, maxPx) => { el.style.fontSize = '100px'; const w = el.scrollWidth || 1; el.style.fontSize = Math.min(maxPx, (100 * maxW) / w).toFixed(2) + 'px'; };
  // the bay spots: CSS gives them as shares of the 16:9 film frame (--bay-<id>-fx/fy/fw/fh); the film is drawn
  // cover-fit, so they are mapped to the screen here. Phone frame sets get chips instead (the bays do not fit the crop).
  const placeBays = () => {
    const el = $('[data-bays]'); if (!el) return;
    // phone frame set: the last clip rolls 90 deg (film.json phone_roll), so the bays stand one above the other in a
    // 9:16 frame; spots = --bay-<id>-px/py/pw/ph, measured on film/v3/m/f0336.webp
    const phone = phoneSetQ.matches; el.classList.toggle('bays-tall', phone);
    const cs = getComputedStyle(document.documentElement), w = innerWidth, h = el.offsetHeight || innerHeight;
    const [aw, ah, pre] = phone ? [9, 16, 'p'] : [16, 9, 'f'];
    const s = Math.max(w / aw, h / ah), W = aw * s, H = ah * s, ox = (w - W) / 2, oy = (h - H) / 2;
    ['e63', 'm4', 'rs5'].forEach((id) => {
      const g = (k) => parseFloat(cs.getPropertyValue(`--bay-${id}-${k.replace('f', pre)}`));
      el.style.setProperty(`--bay-${id}-x`, (ox + g('fx') * W).toFixed(1) + 'px');
      el.style.setProperty(`--bay-${id}-y`, (oy + g('fy') * H).toFixed(1) + 'px');
      el.style.setProperty(`--bay-${id}-w`, (g('fw') * W).toFixed(1) + 'px');
      el.style.setProperty(`--bay-${id}-h`, (g('fh') * H).toFixed(1) + 'px');
    });
  };
  const sizes = () => {
    const vw = document.documentElement.clientWidth, vh = innerHeight;
    $$('[data-thread]').forEach((svg) => {
      const r = svg.getBoundingClientRect(), vb = svg.viewBox.baseVal;
      if (svg.classList.contains('road')) svg.style.setProperty('--sw', '2');
      else if (r.width) svg.style.setProperty('--sw', ((vb.width / r.width) * (vw < 761 ? 1.8 : 1.6)).toFixed(3));
    });
    $$('[data-ghost]').forEach((g) => fit(g, vw * 0.9, Math.min(vw * 0.36, vh * 0.42)));
    const cw = $('.closer-word');
    if (cw) { cw.style.setProperty('--cw', '100px'); const w = cw.scrollWidth || 1, padL = parseFloat(getComputedStyle($('.closer')).paddingLeft); cw.style.setProperty('--cw', ((100 * (Math.min(vw, 1600) - 2 * padL)) / w).toFixed(2) + 'px'); }
    // tall panels stick by their bottom edge, so all of each is seen before the next slides over
    $$('[data-panel]').forEach((p) => p.style.setProperty('--stick', Math.min(0, vh - p.offsetHeight) + 'px'));
    placeBays();
    ask();
  };

  // ---------- beams: only on screen, never more than two at once ----------
  const beams = () => {
    const ratio = new Map();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => ratio.set(e.target, e.isIntersecting ? e.intersectionRatio : 0));
      const top = [...ratio].filter(([, r]) => r > 0).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([el]) => el);
      ratio.forEach((_, el) => el.classList.toggle('in-view', top.includes(el)));
    }, { threshold: [0, 0.15, 0.35, 0.6, 0.85, 1] });
    $$('.beam').forEach((b) => io.observe(b));
  };

  const start = () => {
    $$('[data-ghost]').forEach((g) => { const w = esc(g.dataset.ghost); g.innerHTML = `<span class="g-line">${w}</span><span class="g-fill">${w}</span>`; });
    lightbox();
    book();
    kinAll();
    // phones: the toolbar showing or hiding on a scroll back up changes only the height; re-measuring then moved the
    // sticky panels and the bays under the reader's thumb (Nishan 2026-11-27 "I lose my positioning"). Width changes
    // and real rotations still re-measure.
    let lastW = innerWidth, lastH = innerHeight;
    addEventListener('resize', () => {
      const dw = Math.abs(innerWidth - lastW), dh = Math.abs(innerHeight - lastH);
      if (!dw && dh < 160 && matchMedia('(pointer: coarse)').matches) return;
      lastW = innerWidth; lastH = innerHeight; sizes();
    });
    if (!('IntersectionObserver' in window)) { sizes(); return; }
    const gio = new IntersectionObserver((es) => es.forEach((e) => e.target.classList.toggle('lit', e.isIntersecting)), { rootMargin: '-25% 0px -25% 0px' });
    $$('[data-ghost-scope]').forEach((el) => gio.observe(el));
    beams();
    // the bays are pinned to the screen (position: fixed, like the film), never scrolled with the page, so they sit on
    // the cars at any scroll position (Nishan 2026-11-27: on his iPhone they slid off the cars once he scrolled a
    // little). They show only while the film is on its last frames and the pick section fills the screen.
    const bz = $('[data-bays]'), pick = bz && bz.closest('section');
    if (bz && pick) {
      let near = false, rq = 0;
      const look = () => {
        rq = 0; const F = window.ScrollFilm, r = pick.getBoundingClientRect(), vh = innerHeight;
        const on = !!F && F.cur >= F.n - 3 && r.bottom > vh * 0.5 && r.top < vh * 0.5;
        if (on !== bz.classList.contains('on')) { bz.classList.toggle('on', on); bz.classList.toggle('live', on); }
        if (near) rq = requestAnimationFrame(look);
      };
      new IntersectionObserver((es) => es.forEach((e) => { near = e.isIntersecting; if (near && !rq) rq = requestAnimationFrame(look); if (!near) { bz.classList.remove('on', 'live'); } }), { rootMargin: '20% 0px 20% 0px' }).observe(pick);
    }
    if (reduce) {
      $$('[data-thread]').forEach((s) => s.classList.add('drawn'));
      $$('.s-dot').forEach((d) => d.classList.add('lit'));
      sizes();
      return;
    }
    setup();
    const mio = new IntersectionObserver((es) => { es.forEach((e) => { const m = mods.find((x) => x.el === e.target); if (m) m.on = e.isIntersecting; }); ask(); }, { rootMargin: '30% 0px 30% 0px' });
    mods.forEach((m) => mio.observe(m.el));
    addEventListener('scroll', ask, { passive: true });
    $$('[data-faq] details').forEach((d) => d.addEventListener('toggle', sizes));
    sizes();
  };

  fetch('data/fleet.json').then((r) => r.json()).then((data) => {
    D = data;
    render();
    start();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(sizes);
    // the engine measured the page before the cars were rendered: tell it the layout changed
    dispatchEvent(new Event('resize'));
    if (location.hash) { const t = document.getElementById(location.hash.slice(1)); if (t) t.scrollIntoView(); }
  }).catch(() => { kinAll(); });
  kinAll();
  // footer: columns rise in on arrival, the headlight streak only runs while it is on screen
  const ft = $('[data-foot]');
  if (ft && 'IntersectionObserver' in window) {
    if (ft.getBoundingClientRect().top > innerHeight) ft.classList.add('pre');
    new IntersectionObserver((es) => es.forEach((e) => { ft.classList.toggle('in', e.isIntersecting); if (e.isIntersecting) ft.classList.remove('pre'); }), { rootMargin: '0px 0px -12% 0px' }).observe(ft);
  }
})();
