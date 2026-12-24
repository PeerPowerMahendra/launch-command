// Launch Command website: page switching, the live hero, the headline counter and the sample email plan.
// Nothing typed here is sent anywhere.
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const top = $('.top'), menu = $('#menu');

  // One view for each page. The address ends in the page's name, such as #about.
  const toggle = (open) => { top.classList.toggle('open', open); menu.setAttribute('aria-expanded', open); };
  const show = () => {
    const views = $$('[data-view]'), want = location.hash.slice(1);
    const view = views.find((v) => v.dataset.view === want) || views[0];
    views.forEach((v) => { v.hidden = v !== view; });
    $$('#links a').forEach((a) => (a.getAttribute('href') === '#' + view.dataset.view ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current')));
    document.title = view === views[0] ? 'Launch Command website' : view.dataset.title + ' | Launch Command';
    toggle(false);
    scrollTo(0, 0);
  };
  addEventListener('hashchange', show);
  menu.onclick = () => toggle(!top.classList.contains('open'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && top.classList.contains('open')) { toggle(false); menu.focus(); } });

  // Hero: every draft repeats what is typed.
  const fill = () => {
    const text = { name: $('#d-name').value.trim() || 'Your product', edge: $('#d-edge').value.trim() || 'What makes it different appears here.' };
    $$('[data-t]').forEach((el) => { el.textContent = text[el.dataset.t]; });
  };
  $('#d-name').oninput = $('#d-edge').oninput = fill;

  const ADS = [
    ['Hook', 'Stops the scroll with the problem', 'hook', "Your sunscreen shouldn't be the first thing people notice on your face. Invisible Shield is a transparent gel that leaves no visible white cast.", 'SPF 50 with no visible white cast', 'Shop now'],
    ['Story', 'Puts the buyer in a moment they know', 'story', "8:40 am. It's already humid, and you're deciding whether to skip sunscreen again. We made Invisible Shield for that morning.", 'For the mornings you skip sunscreen', 'Learn more'],
    ['Offer', 'Leads with the price and the terms', 'offer', '₹599 instead of ₹799. Invisible Shield is 25% off for seven days from launch.', '25% off for seven days: now ₹599', 'Shop now'],
  ];
  $('#ads').innerHTML = ADS.map(([name, why, img, text, head, cta]) => `<figure><div class="ad"><div class="who"><i></i><div><b>Solvéra Skin</b><small>Sponsored</small></div></div><p>${text}</p><img src="img/${img}.jpg" alt="Sample sunscreen picture"><div class="cta"><b>${head}</b><span>${cta}</span></div></div><figcaption><h3>${name}</h3><p>${why}</p></figcaption></figure>`).join('');

  // Google's limit for a headline is 30 characters, spaces included.
  const head = $('#d-head'), MAX = 30;
  const count = () => {
    const n = [...head.value].length, box = $('#counter');
    box.classList.toggle('bad', n > MAX);
    $('.meter i').style.width = Math.min(100, (n / MAX) * 100) + '%';
    $('.verdict').textContent = `${n} of ${MAX} characters. ` + (n > MAX ? `${n - MAX} too many.` : n ? 'It fits.' : 'Type a headline.');
  };
  head.oninput = count;
  $('#long').onclick = () => { head.value = 'The Best Sunscreen for Humid Weather'; count(); head.focus(); };

  // Same date rules as the app's src/schedule.js.
  const DAY = 864e5, ms = (d) => Date.parse(d + 'T00:00:00Z');
  const pad = (n) => String(n).padStart(2, '0');
  const later = (days) => { const d = new Date(); d.setDate(d.getDate() + days); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
  const promo = $('#d-promo'), launch = $('#d-launch');
  promo.value = promo.defaultValue = later(14); launch.value = launch.defaultValue = later(21);
  const plan = () => {
    if (!promo.value || !launch.value) { $('#plan').innerHTML = '<li>Choose both dates.</li>'; return; }
    const start = ms(promo.value), go = ms(launch.value), gap = Math.round((go - start) / DAY), one = gap >= 0 ? go : start, list = [];
    if (gap > 0) list.push([start, 'Teaser', 'Introduce the problem and say when it launches']);
    if (gap >= 6) list.push([start + Math.floor(gap / 2) * DAY, 'Preview', 'Show how the product works']);
    list.push([one, 'Announcement', gap >= 0 ? 'Say it is available today' : 'Open the promotion'], [one + 2 * DAY, 'Main benefit', 'Explain it in more depth'], [one + 6 * DAY, 'Last reminder', 'Mention a deadline only if it is real']);
    $('#plan').innerHTML = list.map(([d, name, why]) => `<li><time>${new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' })}</time><div><b>${name}</b><span>${why}</span></div></li>`).join('');
  };
  promo.oninput = launch.oninput = plan;

  const LOOKS = {
    bold: `<div class="lp bold"><div class="a"><img src="img/wide.jpg" alt="Sample sunscreen tube"><div><div class="h" style="position:static;width:auto">The sunscreen you won't see on your face</div><p>A transparent SPF 50 PA++++ gel for Indian skin tones and humid weather.</p><span class="buy">Buy for ₹599</span></div></div><div class="b"><img src="img/hook.jpg" alt="Clear gel beside the tube"><div><div class="s">Same mirror, same rush, no white cast</div></div></div></div>`,
    bright: `<div class="lp bright"><div class="a"><div><div class="h" style="padding:0">Sunscreen without white cast, made for Indian skin</div><p>A 50 ml pack is ₹599 for launch week.</p><span class="buy" style="background:#2a1a12">Buy for ₹599</span></div><img src="img/offer.jpg" alt="Sample sunscreen tube"></div><div class="f"><b>SPF 50 PA++++</b><b>No visible white cast</b><b>Fragrance-free</b></div><div class="b"><div class="s">You own a sunscreen. You just don't like wearing it.</div><p>Your face looks a shade paler than your neck, and by the end of the commute it feels sticky.</p></div></div>`,
    plainp: `<div class="lp"><div class="plainp"><div class="h">Wear sunscreen every day and still look like yourself</div><p>A transparent, lightweight gel with SPF 50 PA++++. No visible white cast and no greasy residue.</p><span class="buy">Get my sunscreen for ₹599</span><hr><div class="s">You own a sunscreen. You just don't like wearing it.</div><p>Many sunscreens leave a visible white cast and feel greasy in humid weather. So people skip them on most days.</p></div></div>`,
  };
  const look = (id) => { $('#look').innerHTML = LOOKS[id]; $$('#looks button').forEach((b) => b.setAttribute('aria-pressed', b.dataset.look === id)); };
  $('#looks').onclick = (e) => { const b = e.target.closest('button'); if (b) look(b.dataset.look); };

  // Forms check the boxes, then say plainly that nothing was sent.
  $$('form').forEach((form) => {
    const clear = (el) => { el.removeAttribute('aria-invalid'); el.removeAttribute('aria-describedby'); $('.err', el.closest('.field'))?.remove(); };
    form.addEventListener('input', (e) => { clear(e.target); $('.msg', form).hidden = true; });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const fields = $$('[required]', form);
      fields.forEach(clear);
      const wrong = fields.filter((el) => !el.value.trim() || !el.checkValidity());
      wrong.forEach((el) => {
        el.setAttribute('aria-invalid', 'true'); el.setAttribute('aria-describedby', el.id + '-err');
        el.insertAdjacentHTML('afterend', `<span class="err" id="${el.id}-err">${el.value.trim() ? 'Enter an email like name@example.com' : 'Fill this in'}</span>`);
      });
      $('.msg', form).hidden = wrong.length > 0;
      wrong[0]?.focus();
    });
  });
  $$('[data-show]').forEach((b) => { b.onclick = () => { const i = document.getElementById(b.dataset.show), on = i.type === 'password'; i.type = on ? 'text' : 'password'; b.textContent = on ? 'Hide' : 'Show'; }; });

  fill(); count(); plan(); look('bold'); show();
}
