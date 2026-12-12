// Funzioni condivise dalle pagine del sito: caricamento dei dati, numeri in italiano,
// mappe disegnate su canvas, tessere ritagliate dai mosaici, codice con i numeri di riga.
// Tutti i valori letti dai file entrano come testo (textContent), mai come markup; l'unica
// eccezione e' l'HTML del codice, che costruisci_sito.py genera con html.escape.
const S = (() => {
  const cache = {};
  async function carica(nome) {
    if (!cache[nome]) cache[nome] = fetch(`dati/${nome}`).then(r => {
      if (!r.ok) throw new Error(`${nome}: ${r.status}`);
      return r.json();
    });
    return cache[nome];
  }
  const fmt = (x, c = 3) => Number(x).toLocaleString('it-IT', {minimumFractionDigits: c, maximumFractionDigits: c});
  const segno = (x, c = 3) => (x > 0 ? '+' : x < 0 ? '−' : '') + fmt(Math.abs(x), c);
  const intervallo = (b, a, c = 3) => `[${segno(b, c)}, ${segno(a, c)}]`;

  // Disegna una griglia di valori (array piatto lato x lato, o annidato) con una scala di
  // colori di 256 passi. Il canvas ha la risoluzione della griglia: il CSS lo ingrandisce
  // con image-rendering: pixelated, cosi' ogni cella resta una cella.
  async function disegna(canvas, valori, lato, {vmax = null, scala = 'inferno', simmetrica = false} = {}) {
    const lut = (await carica('colori.json'))[scala];
    const v = valori.flat ? valori.flat(Infinity) : valori;
    let m = vmax;
    if (m == null) { m = 0; for (const x of v) m = Math.max(m, simmetrica ? Math.abs(x) : x); }
    m = m || 1;
    canvas.width = lato; canvas.height = lato;
    const ctx = canvas.getContext('2d');
    const img = ctx.createImageData(lato, lato);
    for (let i = 0; i < lato * lato; i++) {
      let t = simmetrica ? (v[i] / m + 1) / 2 : v[i] / m;
      const c = lut[Math.max(0, Math.min(255, Math.round(t * 255)))];
      img.data.set([c[0], c[1], c[2], 255], i * 4);
    }
    ctx.putImageData(img, 0, 0);
  }

  // Una tessera di un mosaico (righe x colonne) come sfondo di un elemento, in percentuale:
  // resta giusta a qualunque larghezza.
  function tessera(el, url, i, colonne, righe) {
    const r = Math.floor(i / colonne), c = i % colonne;
    el.style.backgroundImage = `url("${url}")`;
    el.style.backgroundSize = `${colonne * 100}% ${righe * 100}%`;
    el.style.backgroundPosition = `${colonne > 1 ? c / (colonne - 1) * 100 : 0}% ${righe > 1 ? r / (righe - 1) * 100 : 0}%`;
  }

  // Un riquadro <details> con il codice vero di una o piu' funzioni, numerato come nel file.
  // evidenziate: {nome: [riga, riga, ...]} righe del file da sottolineare.
  function codice(contenitore, pezzi, nomi, {aperto = false, titolo = null, evidenziate = {}} = {}) {
    const d = document.createElement('details');
    d.className = 'codice';
    d.open = aperto;
    const s = document.createElement('summary');
    s.append(titolo || 'Il codice: ');
    nomi.forEach((n, i) => {
      const c = document.createElement('code');
      c.textContent = n;
      s.append(i ? ', ' : '', c);
    });
    s.append(` — ${[...new Set(nomi.map(n => pezzi[n].file))].join(', ')}`);
    d.append(s);
    for (const n of nomi) {
      const p = pezzi[n];
      const pre = document.createElement('pre');
      pre.className = 'py';
      const su = new Set(evidenziate[n] || []);
      pre.innerHTML = p.html.replace(/\n$/, '').split('\n').map((riga, i) =>
        `<span class="r${su.has(p.riga + i) ? ' su' : ''}" data-n="${p.riga + i}">${riga || ' '}</span>`).join('');
      d.append(pre);
    }
    contenitore.append(d);
    return d;
  }

  function errore(el, e) {
    el.textContent = `Non riesco a caricare i dati (${e.message}).`;
    el.classList.add('errore');
  }
  const ridotto = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {carica, fmt, segno, intervallo, disegna, tessera, codice, errore, ridotto};
})();
