# Demo restyling Lannutti · CarlHost

Demo di restyling non ufficiale, realizzata da [CarlHost](https://carlhost.com). Il marchio Lannutti appartiene ai rispettivi titolari; i numeri del gruppo sono quelli pubblicati su lannutti.it, mentre contatti, codici di spedizione e stime sono di esempio.

Online: https://carl-opensource.github.io/demo-lannutti/

## Cosa contiene

Una pagina sola in cui, scorrendo, si segue in 3D (three.js) una spedizione di vetro piano da Cuneo al Belgio:

- il semirimorchio inloader che entra sotto il cavalletto e solleva le lastre;
- il viaggio su strada, con i quattro tipi di semirimorchio da confrontare;
- la gru del terminal che sposta il semirimorchio sul treno, e il treno che parte;
- il calcolo della CO₂ risparmiata spostando le spedizioni sulla rotaia;
- il magazzino con il tracciamento di una spedizione;
- il preventivo, che sceglie mezzo e modalità e ne stima i tempi;
- le posizioni aperte per autisti.

## Modificare

I sorgenti sono in `src/` (`meta.mjs` per il testo, `style.css`, `app.js`). Dopo una modifica:

```
node build.mjs
```

rigenera `index.html`, `app.js` e `style.css` nella cartella principale.
