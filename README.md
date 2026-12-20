# SpiceGenie

Strumento web per comporre dry rub e mix di spezie e abbinarli ai tagli di carne.
Solo HTML e JavaScript: nessuna dipendenza, nessuna build, nessuna AI dentro lo strumento.

## Cosa fa

- **Componi**: dosi gli ingredienti in grammi e vedi il profilo di gusto su una ruota a nove assi (salato, dolce, umami, piccante, affumicato, erbaceo, agrumato, terroso, amaro). Il grafico si ingrandisce e si trascina.
- **Target**: scegli uno stile regionale, un rub commerciale o un taglio di carne come profilo da raggiungere. La fedeltà dice quanto sei vicino.
- **Crudo e cotto**: simulazione di come cambia il profilo dopo la cottura.
- **Profilo della carne**: sovrapponi al grafico il profilo che un taglio chiede a un rub.
- **Dosaggio**: quanto rub serve per i chili di carne che hai, partendo dal sale.
- **Carni**: classifica dei tagli più adatti al rub che stai componendo.
- **Ricettario**: salva i tuoi rub, segna preferiti e già provati.

## Dati inclusi

| | |
|---|---|
| Ingredienti | 121, con punteggi sui nove assi e potenza |
| Stili | 32 |
| Rub commerciali | 10 |
| Tagli di carne | 30 (manzo, maiale, pollo, agnello) |

## Avvio

Non serve installare nulla: apri `index.html` in un browser.
Per il deploy basta servire la cartella come sito statico (per esempio su Vercel, senza configurazione).

## File

| File | Contenuto |
|---|---|
| `index.html` | Pagina, stili e testi |
| `data.js` | Database: ingredienti, stili, rub commerciali, tagli |
| `engine.js` | Calcolo: profilo, saturazione, fedeltà, cottura, interazioni, abbinamento carne, dosaggio |
| `app.js` | Interfaccia |
| `logo.svg` | Logo |
| `LIMITI_E_PROVE.md` | Limiti del modello e prove pratiche per tararlo |

## Limiti da conoscere

- **Tutti i punteggi sono stime**, non misure di laboratorio. Vanno tarati con prove di assaggio: vedi `LIMITI_E_PROVE.md`.
- **I rub commerciali sono ricostruzioni non ufficiali.** Le dosi sono stimate dall'ordine degli ingredienti in etichetta. Il progetto non ha alcun legame con i produttori citati.
- **Il ricettario si salva nel browser** di chi usa la pagina. La versione condivisa tra più persone funziona solo quando la pagina è aperta dentro Claude.
- **Gli allergeni sono indicativi**: vale sempre l'etichetta del prodotto.
