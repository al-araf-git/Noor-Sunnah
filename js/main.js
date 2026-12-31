/* Page behaviour: language, wall, finder, rumals, tiles, prayer times.
   Edit the shop's details and product words in the block below. */
(function () {
  'use strict';

  const WHATSAPP = '8801723888523';

  const COLOURS = [
    { en: 'Black', bn: 'কালো', hex: '#1d2022', thread: '#d9b64a', second: '#b4bbb8' },
    { en: 'Bottle green', bn: 'গাঢ় সবুজ', hex: '#11503f', thread: '#ecd27a', second: '#e9efe6' },
    { en: 'Maroon', bn: 'মেরুন', hex: '#7a1a36', thread: '#f1e2c2', second: '#e0b04a' },
    { en: 'Navy', bn: 'নেভি ব্লু', hex: '#223768', thread: '#e4e8ee', second: '#d3a64a' },
    { en: 'White', bn: 'সাদা', hex: '#f1efe8', thread: '#b9a56b', second: '#7fa395' },
    { en: 'Camel', bn: 'বাদামি', hex: '#b58a58', thread: '#43281a', second: '#f3e6cc' },
    { en: 'Ash', bn: 'ছাই', hex: '#868c8c', thread: '#23292b', second: '#eceee9' },
    { en: 'Olive', bn: 'জলপাই', hex: '#6a6c35', thread: '#f0e6c0', second: '#2b2f18' }
  ];
  const SHAPES = {
    turkish: { en: 'Turkish', bn: 'তুর্কি', album: 304, set: '690470343235930', note: 'Tall velvet fez with a tassel. We also have one with the rumal already fixed round it, so there is nothing to tie.', noteBn: 'লম্বা মখমলের টুপি, সঙ্গে ঝালর। রুমাল আগে থেকেই বাঁধাই করা রেডিমেট টুপিও আছে, নিজে বাঁধতে হয় না।',
      shots: [['Maroon velvet Turkish topi with a tassel, worn', 'মেরুন মখমলের তুর্কি টুপি পরা অবস্থায়'], ['Green velvet Turkish topi from behind', 'সবুজ মখমলের তুর্কি টুপি, পেছন থেকে'], ['Red velvet Turkish topi from behind', 'লাল মখমলের তুর্কি টুপি, পেছন থেকে']] },
    pakistani: { en: 'Pakistani', bn: 'পাকিস্তানি', album: 1483, set: '660335419582756', note: 'Straight sides and a flat crown. Some are plain with a neat band, others are embroidered all the way round.', noteBn: 'সোজা দেয়াল, সমান মাথা। কোনোটা সাদামাটা, কোনোটায় চারপাশে নকশার কাজ।',
      shots: [['Camel Pakistani topi with a dark woven band, side view', 'গাঢ় নকশার বাদামি পাকিস্তানি টুপি, পাশ থেকে'], ['Bright blue Pakistani topi with a white line', 'সাদা দাগের নীল পাকিস্তানি টুপি'], ['White Pakistani topi with a checked band, worn', 'চেক নকশার সাদা পাকিস্তানি টুপি পরা অবস্থায়']] },
    yarn: { en: 'Yarn', bn: 'সুতার', album: 682, set: '625505766399055', note: 'Knitted caps that rise to a soft point and fold flat in a pocket. White, plain colours and raised patterns.', noteBn: 'সুতায় বোনা, মাথার দিকে হালকা চোখা, ভাঁজ করে পকেটে রাখা যায়। সাদা, এক রঙের ও উঁচু নকশার।',
      shots: [['Five yarn topis in camel, green, black, brown and mustard', 'পাঁচ রঙের সুতার টুপি'], ['Five yarn topis in white, blue, mustard, brown and grey', 'সাদা, নীল, হলুদ, বাদামি ও ধূসর সুতার টুপি'], ['White yarn topi with a raised diamond pattern', 'উঁচু নকশার সাদা সুতার টুপি']] }
  };
  const RUMALS = {
    palestinian: { en: 'Palestinian', bn: 'ফিলিস্তিনি', album: 218, set: '683699483913016', note: 'Net pattern in the middle, with a panel along two sides.', noteBn: 'মাঝে জালের নকশা, দুই পাশে চওড়া পাড়।',
      dyes: [['#f1efe8', '#b3283a', '#b3283a', 'White and red', 'সাদা-লাল'], ['#1d1f22', '#dcdcd6', '#dcdcd6', 'Black and white', 'কালো-সাদা'], ['#2b2c86', '#e2e4ee', '#e2e4ee', 'Blue and white', 'নীল-সাদা']],
      shots: [['White and red Palestinian rumal held open', 'সাদা-লাল ফিলিস্তিনি রুমাল'], ['Blue Palestinian rumal folded to a triangle', 'নীল ফিলিস্তিনি রুমাল'], ['Black and white Palestinian rumal held open', 'কালো-সাদা ফিলিস্তিনি রুমাল']] },
    kashmiri: { en: 'Kashmiri', bn: 'কাশ্মীরি', album: 282, set: '640256224924009', note: 'Plain cloth with a richly patterned border.', noteBn: 'এক রঙের কাপড়, পাড়ে ঘন নকশার কাজ।',
      dyes: [['#efe9da', '#3a2a33', '#b5333c', 'Ivory', 'অফ হোয়াইট'], ['#0b8a50', '#173b2c', '#dfe9dd', 'Green', 'সবুজ'], ['#b79b78', '#8a4a1c', '#1f3a35', 'Camel', 'বাদামি']],
      shots: [['Five Kashmiri rumals in green, camel, ivory, slate and brown', 'পাঁচ রঙের কাশ্মীরি রুমাল'], ['Green and camel Kashmiri rumals, folded', 'সবুজ ও বাদামি কাশ্মীরি রুমাল'], ['Camel Kashmiri rumal with an embroidered corner', 'কোণে নকশা করা বাদামি কাশ্মীরি রুমাল']] },
    china: { en: 'Chinese', bn: 'চায়না', album: 336, set: '664493169166981', note: 'Light cloth with a scrolled border and corner motif.', noteBn: 'হালকা কাপড়, পাড়ে প্যাঁচানো নকশা, কোণে ফুল।',
      dyes: [['#d9cabb', '#2c3354', '#5a76b8', 'Sand and blue', 'বালি-নীল'], ['#8a705a', '#26221c', '#d9cf3a', 'Brown and yellow', 'বাদামি-হলুদ'], ['#cfcdc3', '#2e2418', '#c9973f', 'Grey and gold', 'ধূসর-সোনালি']],
      shots: [['Sand Chinese rumal with a blue border', 'নীল পাড়ের বালি রঙের চায়না রুমাল'], ['Brown Chinese rumal with a yellow border', 'হলুদ পাড়ের বাদামি চায়না রুমাল'], ['Grey Chinese rumal with a gold border', 'সোনালি পাড়ের ধূসর চায়না রুমাল']] },
    afghan: { en: 'Afghan', bn: 'আফগান', album: 319, set: '693276249622006', note: 'An embroidered vine all round, with a leaf in the corner.', noteBn: 'চারপাশে সুতার লতাপাতা, কোণে পাতার নকশা।',
      dyes: [['#26272b', '#e08a2c', '#e8b93c', 'Black and gold', 'কালো-সোনালি'], ['#232428', '#eceae4', '#eceae4', 'Black and white', 'কালো-সাদা'], ['#c3c5c2', '#b5522f', '#a8903a', 'Grey and rust', 'ধূসর-মরিচা']],
      shots: [['Black Afghan rumal with gold embroidery', 'সোনালি কাজের কালো আফগান রুমাল'], ['Black Afghan rumal with white embroidery', 'সাদা কাজের কালো আফগান রুমাল'], ['Grey Afghan rumal with rust embroidery', 'মরিচা রঙের কাজের ধূসর আফগান রুমাল']] },
    pakistani: { en: 'Pakistani', bn: 'পাকিস্তানি', album: 185, set: '670794641870167', note: 'Wide enough to wear as a shawl, with fine lines and a fringe.', noteBn: 'চাদরের মতো গায়ে জড়ানো যায়, সরু দাগ ও ঝালর দেওয়া।',
      dyes: [['#6b1b35', '#e6d6cf', '#4a1024', 'Maroon', 'মেরুন'], ['#a8736b', '#f0e2d8', '#1f1d1d', 'Rose', 'গোলাপি'], ['#4a332c', '#e6ddd0', '#33211c', 'Brown', 'খয়েরি']],
      shots: [['Maroon Pakistani rumal worn round the shoulders', 'গায়ে জড়ানো মেরুন পাকিস্তানি রুমাল'], ['Rose Pakistani rumal with black tassels, worn', 'কালো ঝালরের গোলাপি পাকিস্তানি রুমাল'], ['Brown Pakistani rumal worn as a shawl', 'চাদরের মতো পরা খয়েরি পাকিস্তানি রুমাল']] }
  };
  const PAGRI = [['#f1efe8', 'White', 'সাদা'], ['#17181a', 'Black', 'কালো'], ['#17563f', 'Green', 'সবুজ'], ['#7a1a36', 'Maroon', 'মেরুন'], ['#b9905e', 'Camel', 'বাদামি']];
  const ABAYA = [['#17181a', '#d9ab3f', 'Black and gold', 'কালো-সোনালি'], ['#17181a', '#dcdde0', 'Black and silver', 'কালো-রুপালি'], ['#4d1730', '#e0b86a', 'Maroon', 'মেরুন'], ['#1d3357', '#cfd6e2', 'Navy', 'নেভি ব্লু'], ['#7a6a5c', '#f0e2c4', 'Mocha', 'মোকা']];
  const TASBIH = { album: 35, set: '765125005770463', shots: [['Wood-finish digital tasbih with a compass and red tassel', 'কম্পাস ও লাল ঝালরসহ কাঠের রঙের ডিজিটাল তাসবিহ'], ['Three small digital counters in blue, red and turquoise', 'নীল, লাল ও ফিরোজা রঙের তিনটি ছোট ডিজিটাল তাসবিহ'], ['Dark wood digital tasbih with a red tassel', 'লাল ঝালরসহ গাঢ় কাঠের রঙের ডিজিটাল তাসবিহ']] };
  const ASK = { attar: ['your attars', 'আতর'], surma: ['surma', 'সুরমা'], miswak: ['miswak', 'মেসওয়াক'], tasbih: ['your tasbihs', 'তাসবিহ'] };
  const album = o => `https://www.facebook.com/media/set/?set=a.${o.set}&type=3`;

  const $ = s => document.querySelector(s);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let bn = false;
  const L = (o, k = '') => bn ? o[k ? k + 'Bn' : 'bn'] : o[k || 'en'];
  const num = (n, o) => n.toLocaleString(bn ? 'bn-BD' : 'en-GB', o);
  const wa = text => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(text)}`;
  const el = (tag, props) => Object.assign(document.createElement(tag), props);

  /* ---------- Photographs ---------- */
  // Files are images/<name>-1.webp to -3.webp, with a -small copy of each.
  function photos(box, name, item) {
    const key = name + bn; if (box.dataset.key === key) return;
    const swap = box.dataset.name && box.dataset.name !== name;
    box.dataset.key = key; box.dataset.name = name; box.textContent = '';
    item.shots.forEach((s, i) => {
      const alt = s[bn ? 1 : 0], src = `images/${name}-${i + 1}`;
      const b = el('button', { type: 'button', className: 'photo' + (swap ? ' photo-in' : '') });
      b.style.setProperty('--i', i);
      b.append(el('img', { loading: 'lazy', decoding: 'async', width: 1400, height: 1050, alt, sizes: '(min-width: 48rem) 31vw, 80vw', srcset: `${src}-small.webp 700w, ${src}.webp 1400w`, src: `${src}.webp` }));
      b.addEventListener('click', () => {
        $('#zoom-img').src = `${src}.webp`; $('#zoom-img').alt = alt; $('#zoom-text').textContent = alt;
        $('#zoom-ask').href = wa(bn ? `আসসালামু আলাইকুম। ওয়েবসাইটে এই ছবিটি দেখেছি: ${alt}। এটি কি আছে?` : `Assalamu alaikum. I saw this on your website: ${alt}. Do you have it?`);
        $('#zoom').showModal();
      });
      box.append(b);
    });
    box.scrollLeft = 0;
  }
  function albumLink(a, o) { a.href = album(o); a.textContent = bn ? `ফেসবুক অ্যালবামে আরও দেখুন (${num(o.album)}টি)` : `See all ${num(o.album)} in our Facebook album`; }
  $('#zoom').addEventListener('click', e => { if (e.target === e.currentTarget || e.target.closest('[data-close]')) e.currentTarget.close(); });

  /* ---------- Topi finder ---------- */
  const pick = { shape: 'pakistani', colour: 1 };
  const topiStage = Fabric.TopiStage($('#topi-stage'), still);

  Object.keys(SHAPES).forEach(k => {
    const l = el('label', { className: 'opt shape relative cursor-pointer' });
    l.innerHTML = `<input type="radio" name="shape" value="${k}"><span></span>`;
    $('#shapes').append(l);
  });
  COLOURS.forEach((c, i) => {
    const l = el('label', { className: 'opt swatch relative cursor-pointer' });
    l.innerHTML = `<input type="radio" name="colour" value="${i}"><span style="--c:${c.hex}"></span>`;
    $('#colours').append(l);
  });
  function sizeText() { return num(+$('#size').value, { minimumFractionDigits: 1 }) + (bn ? ' সেমি' : ' cm'); }
  function finderWords() {
    const s = SHAPES[pick.shape], c = COLOURS[pick.colour];
    document.querySelectorAll('#shapes label').forEach(l => { const i = l.firstChild; l.lastChild.textContent = L(SHAPES[i.value]); i.checked = i.value === pick.shape; });
    document.querySelectorAll('#colours label').forEach((l, i) => { l.firstChild.setAttribute('aria-label', L(COLOURS[i])); l.title = L(COLOURS[i]); l.firstChild.checked = i === pick.colour; });
    $('#shape-note').textContent = L(s, 'note');
    albumLink($('#shape-album'), s);
    photos($('#topi-photos'), 'topi-' + pick.shape, s);
    $('#colour-name').textContent = L(c);
    $('#size-out').textContent = sizeText();
    $('#ask').href = wa(bn
      ? `আসসালামু আলাইকুম। আমি একটি ${s.bn} টুপি খুঁজছি। রং: ${c.bn}। মাথার মাপ: ${sizeText()}। কী কী আছে দেখাবেন?`
      : `Assalamu alaikum. I am looking for a ${s.en === 'Yarn' ? 'yarn' : s.en} topi in ${c.en.toLowerCase()}, head size ${sizeText()}. Can you show me what you have?`);
  }
  function choose(shape, colour) {
    const changed = shape !== pick.shape || colour !== pick.colour;
    pick.shape = shape; pick.colour = colour; finderWords();
    if (changed && topiStage) topiStage.show(shape, COLOURS[colour]);
  }
  $('#finder').addEventListener('submit', e => e.preventDefault());
  $('#finder').addEventListener('change', e => {
    if (e.target.name === 'shape') choose(e.target.value, pick.colour);
    if (e.target.name === 'colour') choose(pick.shape, +e.target.value);
  });
  $('#size').addEventListener('input', finderWords);

  /* ---------- The wall ---------- */
  const wall = $('#wall'), sign = $('#sign');
  // Mostly dark and plain, with embroidered ones scattered through, like the real shelves.
  const STOCK = [];
  ['pakistani', 'turkish', 'yarn'].forEach((type, t) => COLOURS.forEach((colour, i) => STOCK.push({ type, ci: i, colour, yaw: ((i * 7 + t * 3) % 5 - 2) * .16 })));
  let sprites = null, shown = '';
  function buildWall() {
    const W = wall.clientWidth, small = W < 700;
    const cols = small ? 4 : Math.max(8, Math.round(W / 128)), cell = W / cols, row = cell * .8;
    const span = small ? cols : Math.min(cols - 3, Math.ceil(Math.min(800, Math.max(520, W * .47)) / cell));
    wall.style.setProperty('--cols', cols); wall.style.setProperty('--row', row + 'px');
    // The sign takes whole cubbyholes, so it always lines up with the shelves.
    sign.style.gridColumn = small ? '1 / -1' : `2 / span ${span}`;
    sign.style.gridRow = 'auto'; sign.style.alignSelf = 'start';
    sign.style.width = '100%';
    const need = Math.ceil((sign.scrollHeight - 1) / row);
    sign.style.alignSelf = '';
    const rows = Math.max(need + 2, Math.ceil((innerHeight - 64) / row)), top = small ? 3 : Math.max(2, rows - need);
    sign.style.gridRow = `${top} / span ${need}`;
    const total = rows + (small && top + need > rows ? 1 : 0), key = [cols, total, top, need, !!sprites].join();
    if (key === shown) return; shown = key;
    wall.querySelectorAll('.cubby').forEach(n => n.remove());
    const taken = (c, r) => r >= top - 1 && r < top - 1 + need && (small || (c >= 1 && c < 1 + span));
    const frag = document.createDocumentFragment();
    for (let r = 0, q = 0; r < total; r++) for (let c = 0; c < cols; c++) {
      if (taken(c, r)) continue;
      const pickN = (q * 7 + r * 5 + (q * q) % 11) % STOCK.length; q++;
      const it = STOCK[pickN];
      const b = el('button', { type: 'button', className: 'cubby', tabIndex: -1 });
      b.setAttribute('aria-hidden', 'true'); b.dataset.n = pickN;
      b.style.gridColumn = c + 1; b.style.gridRow = r + 1;
      const d = Math.hypot((c - cols / 2) * 1.0, (r - 1) * 1.3);
      b.style.setProperty('--d', (.15 + d * .13 + ((q * 37) % 10) * .025).toFixed(2) + 's');
      b.style.setProperty('--dim', (Math.min(.42, .02 + d * .03) + ((q * 13) % 7) * .018).toFixed(2));
      if (sprites) { const s = sprites[pickN], cv = el('canvas', { width: s.width, height: s.height }); cv.getContext('2d').drawImage(s, 0, 0); b.append(cv); }
      frag.append(b);
    }
    wall.append(frag);
  }
  wall.addEventListener('click', e => {
    const b = e.target.closest('.cubby'); if (!b) return;
    const it = STOCK[b.dataset.n]; choose(it.type, it.ci);
    $('#topi').scrollIntoView();
  });

  /* ---------- Rumals ---------- */
  const cloth = { kind: 'palestinian', dye: 0 };
  const rumalStage = Fabric.RumalStage($('#rumal-stage'), still);
  Object.keys(RUMALS).forEach(k => {
    const b = el('button', { type: 'button', className: 'origin block' }); b.dataset.k = k;
    b.addEventListener('click', () => { cloth.kind = k; cloth.dye = 0; hang(true); });
    $('#origins').append(b);
  });
  for (let i = 0; i < 3; i++) {
    const b = el('button', { type: 'button', className: 'dye' });
    b.addEventListener('click', () => { cloth.dye = i; hang(false); });
    $('#dyes').append(b);
  }
  function rumalWords() {
    const r = RUMALS[cloth.kind], d = r.dyes[cloth.dye], name = bn ? d[4] : d[3];
    document.querySelectorAll('.origin').forEach(b => { b.textContent = L(RUMALS[b.dataset.k]); b.setAttribute('aria-pressed', b.dataset.k === cloth.kind); });
    document.querySelectorAll('.dye').forEach((b, i) => {
      b.style.setProperty('--a', r.dyes[i][0]); b.style.setProperty('--b', r.dyes[i][1]);
      b.setAttribute('aria-label', r.dyes[i][bn ? 4 : 3]); b.setAttribute('aria-pressed', i === cloth.dye);
    });
    $('#rumal-note').textContent = `${name}${bn ? '।' : '.'} ${L(r, 'note')}`;
    albumLink($('#rumal-album'), r);
    photos($('#rumal-photos'), 'rumal-' + cloth.kind, r);
    $('#rumal-ask').href = wa(bn
      ? `আসসালামু আলাইকুম। আমি একটি ${r.bn} রুমাল খুঁজছি। রং: ${d[4]}। কী কী আছে দেখাবেন?`
      : `Assalamu alaikum. I am looking for ${/^A/.test(r.en) ? 'an' : 'a'} ${r.en} rumal in ${d[3].toLowerCase()}. Can you show me what you have?`);
  }
  function hang(unroll) {
    rumalWords();
    const [ground, thread, second] = RUMALS[cloth.kind].dyes[cloth.dye];
    if (rumalStage) rumalStage.show(cloth.kind, { ground, thread, second }, unroll);
  }

  /* ---------- Pagri, abaya, counter ---------- */
  const G = window.Goods, pagriStage = G && G.Pagri($('#pagri-stage'), still), abayaStage = G && G.Abaya($('#abaya-stage'), still);
  if (G) { G.Attar($('#attar-stage'), still); G.Surma($('#surma-stage'), still); G.Miswak($('#miswak-stage'), still); }
  const worn = { pagri: 0, abaya: 0 };
  function swatches(name, list, ground, show) {
    list.forEach((c, i) => {
      const b = el('button', { type: 'button', className: 'cloth' }), two = c.length > 3;
      b.style.setProperty('--a', c[0]); b.style.setProperty('--b', two ? c[1] : c[0]); b.style.setProperty('--g', ground);
      b.addEventListener('click', () => { worn[name] = i; show(c); goodsWords(); }); $(`#${name}-colours`).append(b);
    });
  }
  swatches('pagri', PAGRI, '#f0c93a', c => pagriStage && pagriStage.show(c[0]));
  swatches('abaya', ABAYA, '#c3d6da', c => abayaStage && abayaStage.show(c[0], c[1]));
  const askFor = (en, b) => wa(bn ? `আসসালামু আলাইকুম। ${b} কী কী আছে দেখাবেন?` : `Assalamu alaikum. Can you show me ${en}?`);
  const beads = G && G.Tasbih($('#tasbih-stage'), still); let told = 0;
  const DHIKR = [['سُبْحَانَ اللهِ', 'SubhanAllah', 'সুবহানাল্লাহ'], ['الْحَمْدُ لِلَّهِ', 'Alhamdulillah', 'আলহামদুলিল্লাহ'], ['اللهُ أَكْبَرُ', 'Allahu Akbar', 'আল্লাহু আকবার']];
  function countWords() {
    const d = DHIKR[told <= 33 ? 0 : told <= 66 ? 1 : 2];
    $('#tasbih-n').textContent = num(told); $('#tasbih-ar').textContent = d[0]; $('#tasbih-say').textContent = d[bn ? 2 : 1];
    $('#tasbih-tap').setAttribute('aria-label', bn ? `${num(told)}, ${d[2]}। গুনতে চাপ দিন` : `${told}, ${d[1]}. Tap to count`);
  }
  $('#tasbih-tap').addEventListener('click', () => {
    told = told >= 100 ? 1 : told + 1; if (beads) beads.count(); countWords();
    $('#tasbih-ring').style.setProperty('--turn', (turns += 360 / 33) + 'deg');
    const n = $('#tasbih-n'); n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick');
    if (navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) navigator.vibrate(told % 33 ? 10 : 45);
  });
  let turns = 0;
  $('#tasbih-reset').addEventListener('click', () => { told = 0; countWords(); });
  function goodsWords() {
    [['pagri', PAGRI], ['abaya', ABAYA]].forEach(([k, list]) => document.querySelectorAll(`#${k}-colours button`).forEach((b, i) => { b.title = list[i][list[i].length - (bn ? 1 : 2)]; b.setAttribute('aria-label', b.title); b.setAttribute('aria-pressed', i === worn[k]); }));
    const p = PAGRI[worn.pagri], a = ABAYA[worn.abaya];
    $('#pagri-ask').href = askFor(`pagris in ${p[1].toLowerCase()}`, `${p[2]} রঙের পাগড়ি`); $('#abaya-ask').href = askFor(`abayas in ${a[2].toLowerCase()}`, `${a[3]} রঙের আবায়া`);
    document.querySelectorAll('[data-ask]').forEach(n => { n.href = askFor(...ASK[n.dataset.ask]); });
    albumLink($('#tasbih-album'), TASBIH); photos($('#tasbih-photos'), 'tasbih', TASBIH); countWords();
  }

  /* ---------- Star and cross tiles ---------- */
  function layTiles() {
    const svg = $('#tiling'), W = svg.clientWidth, H = svg.clientHeight, s = W < 700 ? 84 : 124, R = s / 2;
    const nx = Math.ceil(W / s / 2) + 1, ny = Math.ceil(H / s / 2) + 1, glaze = ['#17584a', '#17584a', '#1f6f5c', '#0f4a3d', '#d5e5dc', '#17584a', '#9cc3b2'];
    const clearX = Math.min(W * .5 - (W < 700 ? 0 : s * .4), W < 700 ? W : 460), clearY = W < 700 ? 150 : 165;
    let out = '';
    const star = r => Array.from({ length: 16 }, (_, i) => { const a = i * Math.PI / 8, q = i % 2 ? r * .7654 : r; return `${(Math.sin(a) * q).toFixed(1)},${(-Math.cos(a) * q).toFixed(1)}`; }).join(' ');
    const big = star(R - 2), small = star(R * .42);
    for (let y = -ny; y <= ny; y++) for (let x = -nx; x <= nx; x++) {
      const cx = x * s, cy = y * s;
      if (Math.abs(cx) < clearX && Math.abs(cy) < clearY) continue;
      const d = (Math.hypot(x, y * 1.2) * .09).toFixed(2), g = glaze[Math.abs(x * x * 3 + y * y * 5 + Math.abs(x * y)) % glaze.length];
      out += `<g transform="translate(${W / 2 + cx} ${H / 2 + cy})"><polygon class="star" style="--d:${d}s" points="${big}" fill="${g}"/><polygon class="star" style="--d:${(+d + .35).toFixed(2)}s;pointer-events:none" points="${small}" fill="${g === '#d5e5dc' || g === '#9cc3b2' ? '#0c3a31' : '#f0c93a'}"/></g>`;
    }
    svg.innerHTML = out;
  }
  const once = (node, fn, th = .3) => new IntersectionObserver((es, o) => { if (es.some(e => e.isIntersecting)) { fn(); o.disconnect(); } }, { threshold: th }).observe(node);

  /* ---------- Prayer times for Mymensingh ---------- */
  const LAT = 24.7471, LNG = 90.4203, TZ = 6, rad = Math.PI / 180;
  function solar(date) { // date: UTC midnight of the local day
    const D = date / 864e5 + 2440587.5 - TZ / 24 + .5 - 2451545;
    const g = (357.529 + .98560028 * D) * rad, q = 280.459 + .98564736 * D;
    const l = (q + 1.915 * Math.sin(g) + .02 * Math.sin(2 * g)) * rad, e = (23.439 - 3.6e-7 * D) * rad;
    const ra = Math.atan2(Math.cos(e) * Math.sin(l), Math.cos(l)) / rad / 15;
    let eqt = q / 15 - ra; eqt -= 24 * Math.round(eqt / 24);
    return { dec: Math.asin(Math.sin(e) * Math.sin(l)), noon: 12 + TZ - LNG / 15 - eqt };
  }
  function times(date) {
    const { dec, noon } = solar(date), la = LAT * rad;
    const ha = alt => Math.acos((Math.sin(alt * rad) - Math.sin(la) * Math.sin(dec)) / (Math.cos(la) * Math.cos(dec))) / rad / 15;
    const asr = Math.atan(1 / (2 + Math.tan(Math.abs(la - dec)))) / rad;
    return { fajr: noon - ha(-18), sunrise: noon - ha(-.833), dhuhr: noon + 1 / 60, asr: noon + ha(asr), maghrib: noon + ha(-.833), isha: noon + ha(-18), noon, dec,
      alt: h => Math.asin(Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos((h - noon) * 15 * rad)) / rad };
  }
  const NAMES = { fajr: ['Fajr', 'ফজর'], sunrise: ['Sunrise', 'সূর্যোদয়'], dhuhr: ['Dhuhr', 'যোহর'], asr: ['Asr', 'আসর'], maghrib: ['Maghrib', 'মাগরিব'], isha: ['Isha', 'এশা'] };
  function clock(h, bare) {
    const m = Math.round(h * 60) % 1440, d = new Date(Date.UTC(2000, 0, 1, 0, m));
    if (bn) {
      const H = Math.floor(m / 60), part = H < 4 ? 'রাত' : H < 6 ? 'ভোর' : H < 12 ? 'সকাল' : H < 15 ? 'দুপুর' : H < 18 ? 'বিকাল' : H < 20 ? 'সন্ধ্যা' : 'রাত';
      return `${bare ? '' : part + ' '}${num(H % 12 || 12)}:${num(m % 60, { minimumIntegerDigits: 2 })}`;
    }
    return d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'UTC' });
  }
  function drawSky() {
    const now = new Date(Date.now() + TZ * 36e5), day = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
    const h = (now - day) / 36e5, t = times(day), order = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
    let next = order.find(k => t[k] > h), at = next ? t[next] : times(day + 864e5).fajr + 24; next = next || 'fajr';
    const mins = Math.max(1, Math.ceil((at - h) * 60)), hh = Math.floor(mins / 60), mm = mins % 60;
    const name = NAMES[next][bn ? 1 : 0];
    $('#next-prayer').textContent = bn
      ? `ময়মনসিংহে এখন ${clock(h)}। ${name} ${clock(at % 24)} মিনিটে, আর ${hh ? num(hh) + ' ঘণ্টা ' : ''}${mm ? num(mm) + ' মিনিট ' : ''}বাকি।`
      : `It is ${clock(h)} in Mymensingh. ${name} is at ${clock(at % 24)}, in ${hh ? hh + ' hr ' : ''}${mm ? mm + ' min' : ''}`.trim() + '.';
    const a = t.alt(h), sec = $('#visit');
    sec.dataset.sky = a > 8 ? 'day' : a > -8 ? 'low' : 'night';
    const X = v => v / 24 * 1200, Y = v => 200 - v * 2.05;
    let d = ''; for (let v = 0; v <= 24; v += .25) d += (v ? 'L' : 'M') + X(v).toFixed(1) + ' ' + Y(t.alt(v)).toFixed(1);
    $('#sun-path').innerHTML = `
      <line x1="0" x2="1200" y1="200" y2="200" stroke="var(--line)" stroke-width="1.5" opacity=".5"/>
      <path class="curve" pathLength="1" d="${d}" fill="none" stroke="var(--line)" stroke-width="3"/>
      ${['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => `<circle cx="${X(t[k])}" cy="${Y(t.alt(t[k]))}" r="${k === next ? 11 : 7}" fill="var(--line)"/>`).join('')}
      <g class="sun" transform="translate(${X(h)} ${Y(a)})"><circle r="46" fill="var(--sun)" opacity=".28"/><circle r="24" fill="var(--sun)" stroke="var(--line)" stroke-width="2"/></g>`;
    $('#prayers').innerHTML = Object.keys(NAMES).map(k => `<div class="${k === next ? 'font-bold' : ''}"><dt>${NAMES[k][bn ? 1 : 0]}</dt><dd class="font-display text-2xl leading-tight md:text-3xl">${clock(t[k], true)}</dd></div>`).join('');
  }

  /* ---------- Top bar ---------- */
  const menu = $('#menu'), menuBtn = $('#menu-btn');
  function openMenu(on) { menu.classList.toggle('is-open', on); menuBtn.setAttribute('aria-expanded', on); }
  menuBtn.addEventListener('click', () => openMenu(!menu.classList.contains('is-open')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) openMenu(false); });
  document.addEventListener('click', e => { if (!e.target.closest('#bar')) openMenu(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.classList.contains('is-open')) { openMenu(false); menuBtn.focus(); } });
  const here = new IntersectionObserver(es => es.forEach(e => { // marks the section crossing the middle of the screen
    const a = menu.querySelector(`[href="#${e.target.id}"]`); if (!a) return;
    if (e.isIntersecting) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
  }), { rootMargin: '-50% 0px -50% 0px' });
  ['topi', 'pagri', 'rumal', 'abaya', 'counter', 'shop', 'visit'].forEach(id => here.observe(document.getElementById(id)));

  /* ---------- Language ---------- */
  document.querySelectorAll('[data-bn]').forEach(n => { n.dataset.en = n.innerHTML; });
  function setLang(toBn, save) {
    bn = toBn; document.documentElement.lang = bn ? 'bn' : 'en';
    document.querySelectorAll('[data-bn]').forEach(n => { n.innerHTML = bn ? n.dataset.bn : n.dataset.en; });
    const b = $('#lang'); b.textContent = bn ? 'English' : 'বাংলা'; b.lang = bn ? 'en' : 'bn'; b.setAttribute('aria-label', bn ? 'View in English' : 'বাংলায় দেখুন');
    document.querySelectorAll('[data-wa]').forEach(a => { a.href = wa(bn ? 'আসসালামু আলাইকুম।' : 'Assalamu alaikum.'); a.target = '_blank'; a.rel = 'noopener'; });
    finderWords(); rumalWords(); goodsWords(); drawSky(); buildWall();
    if (save) try { localStorage.setItem('lang', bn ? 'bn' : 'en'); } catch (e) { /* private mode */ }
  }
  $('#lang').addEventListener('click', () => { wall.classList.remove('is-lighting'); setLang(!bn, true); });
  if (document.fonts) document.fonts.addEventListener('loadingdone', buildWall); // the sign's height depends on the font

  /* ---------- Start ---------- */
  let saved = null; try { saved = localStorage.getItem('lang'); } catch (e) { /* private mode */ }
  setLang(saved ? saved === 'bn' : /^bn/i.test(navigator.language), false);
  if (topiStage) topiStage.show(pick.shape, COLOURS[pick.colour]);
  layTiles();
  once($('#tiles'), () => $('#tiles').classList.add('laid'));
  once($('#rumal-stage'), () => hang(true), .25);
  once($('#sun-path'), () => $('#visit').classList.add('drawn'), .4);
  setInterval(drawSky, 30000);

  const fonts = document.fonts ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
  fonts.then(() => {
    sprites = Fabric.topiSprites(STOCK, 300);
    buildWall();
    wall.classList.remove('is-dark'); if (!still) wall.classList.add('is-lighting');
  });
  let timer, lastW = innerWidth;
  addEventListener('resize', () => { clearTimeout(timer); timer = setTimeout(() => { if (innerWidth === lastW) return; lastW = innerWidth; wall.classList.remove('is-lighting'); buildWall(); layTiles(); }, 150); });
})();
