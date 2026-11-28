import { icon } from './icons.mjs';

// stops of the example shipment shown in the bottom bar (one per 3D chapter)
const STOPS = [['carico', 'Carico'], ['strada', 'Strada'], ['terminal', 'Terminal'], ['rotaia', 'Rotaia'], ['magazzino', 'Magazzino'], ['preventivo', 'Consegna']];

export default {
  title: 'Lannutti · Trasporti, logistica del vetro e intermodale in Europa (demo)',
  desc: 'Demo di restyling non ufficiale per Lannutti, realizzata da CarlHost: il viaggio di una lastra di vetro da Cuneo a Charleroi, su strada e su rotaia, con preventivo, tracciamento e lavora con noi.',
  themeColor: '#0b3b24',
  hintScroll: 'Usa la rotella del mouse per partire|Scorri con il dito verso l’alto per partire|Segui una spedizione da Cuneo al Belgio',
  body: `
<div class="demo" role="note"><p>Demo di restyling non ufficiale per Lannutti, realizzata da <a href="https://carlhost.com" target="_blank" rel="noopener">CarlHost</a>.<span class="lg"> Marchi dei rispettivi titolari; contatti, codici e stime sono di esempio.</span></p></div>
<canvas id="gl" aria-hidden="true"></canvas>
<header class="hd" id="head">
  <a class="logo" href="#top" aria-label="Lannutti, torna su">Lannutti</a>
  <nav class="nav" aria-label="Principale"><a href="#vetro">Vetro</a><a href="#strada">Strada</a><a href="#rotaia">Intermodale</a><a href="#magazzino">Magazzini</a><a href="#lavora">Lavora con noi</a></nav>
  <a class="hd-tel" href="#contatti">${icon('phone')}<span>0171 000 000</span></a>
  <a class="hd-cta" href="#preventivo"><span class="lg">Chiedi un </span>preventivo</a>
</header>

<aside class="bolla" id="bolla" aria-label="Spedizione di esempio">
  <p class="bl-id"><span>Spedizione di esempio</span><b>LN-24817</b></p>
  <p class="bl-route"><b>Cuneo</b><span>Charleroi</span></p>
  <ol class="bl-stops" role="list">${STOPS.map(([id, n], i) => `<li data-stop="${i}"><a href="#${id}"><i></i><span>${n}</span></a></li>`).join('')}</ol>
  <p class="bl-now"><b id="blState">In carico a Cuneo</b><span id="blKm">0 km</span></p>
  <div class="bl-bar" aria-hidden="true"><i id="blFill"></i></div>
</aside>

<main id="contenuto">
<span id="top"></span>
<section class="sc hero" data-shot="0" aria-labelledby="h0">
  <div class="hero-in">
    <p class="kick">Trasporti, logistica e vetro piano · dal 1963</p>
    <h1 id="h0">Muoviamo l’Europa che produce.</h1>
    <p class="sub">Camion, treni e magazzini in otto paesi, con una specialità che pochi sanno fare: portare lastre di vetro da sei metri dalla vetreria al cliente, intere.</p>
    <div class="acts"><a class="btn" href="#preventivo">Chiedi un preventivo</a><a class="btn ghost" href="#vetro">Segui la spedizione</a></div>
  </div>
  <dl class="keys" aria-label="Il gruppo in numeri">
    <div><dt>3.450</dt><dd>veicoli stradali e intermodali, tutti di proprietà</dd></div>
    <div><dt>1.800</dt><dd>persone in Italia, Belgio, Spagna, Francia, Germania, Polonia, Repubblica Ceca e Romania</dd></div>
    <div><dt>350.000 m²</dt><dd>di magazzini attrezzati</dd></div>
  </dl>
</section>

<section class="sc" id="carico" data-shot="1" data-side="r" aria-labelledby="h1">
  <span class="anchor" id="vetro"></span>
  <div class="sheet">
    <p class="step">Carico · vetreria di Cuneo</p>
    <h2 id="h1">Lastre da sei metri, consegnate intere.</h2>
    <p>Il semirimorchio inloader entra in retromarcia sotto il cavalletto, lo solleva e lo blocca. Nessun carrello elevatore tocca il vetro, dalla linea float fino al cliente.</p>
    <ul class="ticks" role="list">
      <li>Semirimorchi inloader stradali e intermodali, anche in versione superleggera</li>
      <li>Taglio, applicazione di loghi e sensori nei nostri magazzini</li>
      <li>Ritiro in vetreria, stoccaggio, preparazione degli ordini e consegna</li>
    </ul>
  </div>
</section>

<section class="sc" id="strada" data-shot="2" data-side="l" aria-labelledby="h2">
  <div class="sheet">
    <p class="step">Strada · verso le Alpi</p>
    <h2 id="h2">Un semirimorchio per ogni merce.</h2>
    <div class="tr" role="radiogroup" aria-label="Tipo di semirimorchio" id="trSel"></div>
    <div class="tr-spec" aria-live="polite">
      <p class="tr-name" id="trName"></p>
      <dl id="trList"></dl>
      <p class="tr-for" id="trFor"></p>
    </div>
    <p class="note">Carichi completi e parziali, servizio rapido in 18/24 ore in Europa, merci ADR. Ogni mezzo è seguito via satellite dalla centrale operativa, con assistenza attiva giorno e notte.</p>
  </div>
</section>

<section class="sc" id="terminal" data-shot="3" data-side="r" aria-labelledby="h3">
  <div class="sheet">
    <p class="step">Terminal · Charleroi, Belgio</p>
    <h2 id="h3">Dal camion al treno, senza toccare la merce.</h2>
    <p>Gestiamo direttamente il terminal intermodale di Charleroi, 50 km a sud di Bruxelles, collegato ai principali corridoi ferroviari europei. La gru prende il semirimorchio e lo appoggia sul carro.</p>
    <dl class="facts">
      <div><dt>28.000 m²</dt><dd>di piazzale, parcheggi e aree di stoccaggio</dd></div>
      <div><dt>2.100 m</dt><dd>di binari su tre rami</dd></div>
      <div><dt>45 t</dt><dd>di portata per carriponte e autogru</dd></div>
    </dl>
  </div>
</section>

<section class="sc" id="rotaia" data-shot="4" data-side="l" aria-labelledby="h4">
  <div class="sheet wide">
    <p class="step">Rotaia · corridoio nord-sud</p>
    <h2 id="h4">Meno camion in autostrada, stessa consegna.</h2>
    <p>Con il progetto europeo Marco Polo abbiamo spostato dalla strada alla ferrovia oltre 255 milioni di tonnellate per chilometro di vetro piano. Calcola quanto risparmieresti tu.</p>
    <div class="co2">
      <label class="fld"><span>Tratta</span><select id="coRoute"></select></label>
      <div class="rng"><label class="fld" for="coN"><span>Spedizioni a settimana</span><output id="coNOut">5</output></label>
      <input type="range" id="coN" min="1" max="40" value="5"></div>
      <div class="co-out">
        <div><b id="coT"></b><span>di CO₂ in meno in un anno</span></div>
        <div><b id="coKm"></b><span>percorsi in treno invece che in autostrada</span></div>
      </div>
    </div>
    <p class="note">Stime di esempio con fattori medi (62 g di CO₂ per tonnellata e km su strada, 22 g su rotaia) e 24 t a spedizione. Non sono dati Lannutti.</p>
  </div>
</section>

<section class="sc" id="magazzino" data-shot="5" data-side="r" aria-labelledby="h5">
  <div class="sheet">
    <p class="step">Magazzino · stoccaggio e consegna</p>
    <h2 id="h5">Il magazzino lavora anche il vetro.</h2>
    <p>Stoccaggio sorvegliato giorno e notte, controllo qualità in entrata e in uscita, lavorazioni, imballi e preparazione degli ordini. Il tetto dei magazzini produce 8 milioni di kWh di energia solare l’anno.</p>
    <form class="track" id="track" novalidate>
      <label class="fld"><span>Traccia una spedizione</span><input id="tkCode" placeholder="Es. LN-24817" autocomplete="off" spellcheck="false"></label>
      <button type="submit" class="btn sm">${icon('search')}<span>Cerca</span></button>
    </form>
    <ol class="tk-list" id="tkList" role="list" aria-live="polite"></ol>
  </div>
</section>

<section class="sc dk" id="preventivo" data-shot="6" data-side="l" aria-labelledby="h6">
  <div class="sheet wide">
    <p class="step">Consegna · il tuo prossimo carico</p>
    <h2 id="h6">Chiedi un preventivo.</h2>
    <form class="qf" id="qf" novalidate>
      <label class="fld"><span>Ritiro</span><select id="qFrom"></select></label>
      <button type="button" class="swap" id="qSwap" aria-label="Inverti ritiro e consegna">${icon('swap')}</button>
      <label class="fld"><span>Consegna</span><select id="qTo"></select></label>
      <label class="fld"><span>Merce</span><select id="qKind">
        <option value="0">Vetro piano su cavalletti</option>
        <option value="1">Bancali, carico completo</option>
        <option value="2">Bancali, carico parziale</option>
        <option value="3">Merce voluminosa</option>
        <option value="4">Merce pericolosa ADR</option>
      </select></label>
      <div class="fld rush" role="radiogroup" aria-label="Velocità"><button type="button" role="radio" data-rush="0" aria-checked="true">Standard</button><button type="button" role="radio" data-rush="1" aria-checked="false">Rapido 18/24 h</button></div>
    </form>
    <div class="qo" id="qo" aria-live="polite">
      <div><span>Distanza su strada</span><b id="qKm"></b></div>
      <div><span>Mezzo consigliato</span><b id="qTr"></b></div>
      <div><span>Modalità</span><b id="qMode"></b></div>
      <div><span>Tempo di resa</span><b id="qDays"></b></div>
    </div>
    <form class="ask" id="ask" novalidate>
      <label class="fld"><span>Azienda</span><input id="aCo" autocomplete="organization" required placeholder="Ragione sociale"></label>
      <label class="fld"><span>Email di lavoro</span><input id="aMail" type="email" autocomplete="email" required placeholder="nome@azienda.it"></label>
      <button type="submit" class="btn">Ricevi il preventivo</button>
    </form>
    <p class="done" id="done" hidden></p>
  </div>
</section>

<section class="sc dk" id="lavora" data-shot="7" data-side="r" aria-labelledby="h7">
  <div class="sheet">
    <p class="step">Lavora con noi</p>
    <h2 id="h7">Cerchiamo autisti in quattro paesi.</h2>
    <p>Mezzi seguiti da cinque officine nostre in Europa, assistenza su strada giorno e notte e corsi periodici di guida sicura ed ecologica.</p>
    <ul class="jobs" role="list" id="jobs"></ul>
    <p class="note">Posizioni di esempio, riprese da quelle pubblicate sul sito attuale.</p>
  </div>
</section>

<section class="sc dk contact" id="contatti" data-shot="8" aria-labelledby="h8">
  <div class="sheet wide">
    <h2 id="h8">Parliamo della tua supply chain.</h2>
    <div class="ct">
      <div>
        <p class="ct-k">Sede centrale</p><p class="ct-v">${icon('pin')}<span>Cuneo, Italia</span></p>
        <p class="ct-k">Commerciale (numero di esempio)</p><a class="ct-big" href="#contatti">0171 000 000</a>
        <p class="ct-k">Email (indirizzo di esempio)</p><a class="ct-v" href="#contatti">${icon('mail')}<span>commerciale@example.com</span></a>
      </div>
      <div>
        <p class="ct-k">Dove siamo</p>
        <ul class="flags" role="list"><li>Italia</li><li>Belgio</li><li>Francia</li><li>Spagna</li><li>Germania</li><li>Polonia</li><li>Rep. Ceca</li><li>Romania</li></ul>
        <p class="ct-k">Certificazioni</p>
        <ul class="certs" role="list"><li><b>ISO 9001</b> qualità</li><li><b>ISO 45001</b> salute e sicurezza</li><li><b>ISO 22000</b> sicurezza alimentare</li></ul>
      </div>
    </div>
  </div>
  <footer class="ft"><span>Demo di restyling non ufficiale. Il marchio Lannutti appartiene ai rispettivi titolari; i numeri del gruppo sono quelli pubblicati su lannutti.it.</span><span>Design e sviluppo © ${new Date().getFullYear()} <a href="https://carlhost.com" target="_blank" rel="noopener">CarlHost</a></span></footer>
</section>
</main>
`,
};
