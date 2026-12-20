# SpiceGenie — stato della conversazione

Aggiornato al 20 dicembre 2026. Serve per riprendere il lavoro in una nuova conversazione senza rispiegare tutto.

## Cos'è

Strumento web, usabile da telefono, per comporre dry rub e mix di spezie, vederne il profilo di gusto su un grafico e abbinarli ai tagli di carne. Lo usano Alessandro e le persone che invita. Nessuna IA dentro: solo calcoli.

## Dove sta

- **Cartella di lavoro**: `C:\Users\aless\Desktop\SpiceGenie` (contiene sempre l'ultima versione dei file).
- **GitHub**: `https://github.com/AppleInside/spicegenie.git`, ramo `main`. Il push lo fa Alessandro a mano: `git add . && git commit -m "..." && git push`. L'accesso GitHub di Claude non è collegato.
- **Vercel**: collegato alla repo; si aggiorna a ogni push.
- **Artifact su claude.ai**: https://claude.ai/artifact/2bJSjMX5p7SwB14TcrZk6F (privato, ultima versione `1797783466-5b15`).

## Com'è fatto

Sito statico, HTML e JavaScript semplice, senza framework né build.

| File | Contenuto |
|---|---|
| `index.html` | struttura, stile (tema scuro unico), finestre di dialogo, tutorial |
| `data.js` | 121 ingredienti, 32 stili regionali, 10 rub commerciali JS1599, 30 tagli |
| `engine.js` | calcoli: profilo, fedeltà, proposta ricetta, cottura, intesa con la carne, dosaggio |
| `app.js` | interfaccia e stato |
| `logo.svg` | genio che esce dal barbecue |
| `LIMITI_E_PROVE.md` | limiti del modello e prove da fare |
| `README.md`, `.gitignore` | descrizione e file esclusi |

Dentro Claude i dati (ricettario comune, preferiti, punteggi) stanno nel database dell'artifact; su Vercel stanno nel browser di chi lo usa (`localStorage`), quindi **su Vercel il ricettario non è condiviso tra persone**.

## Decisioni prese

- Nove assi di gusto: salato, dolce, umami, piccante, affumicato, erbaceo, agrumato, terroso, amaro.
- Ricetta in grammi; dosaggio da "voglio X g" o "ho X kg di carne"; sale sempre dentro il rub.
- Carni: manzo, maiale, pollo, agnello. Cotture: low & slow e hot & fast.
- Rub commerciali: solo quelli con lista ingredienti pubblicata (restano i 10 JS1599).
- Grafico solo in 2D, con zoom vero, rotella e trascinamento.
- Viste del grafico: solo "Crudo" e "Cotto".
- Niente pulsante "Cambia target" in Componi.
- Dispensa: non esiste, per ora.
- Scheda "Bilancia verso il target": nascosta per ora (si riattiva togliendo `hidden` da `#bilancia`).
- Ultima sezione rinominata "Speziale".

## Sezioni

1. **Componi** — grafico con fedeltà, interruttori Rub / Target / Carne, opzioni del grafico, ricetta, dosaggio.
2. **Target** — tre strade (Stile, Rub commerciale, Taglio di carne), schede con "Usa come target", "Solo confronto", stella e spunta.
3. **Carni** — intesa 0–100 tra il rub e ogni taglio, con spiegazione.
4. **Ricettario** — rub salvati; si aprono o si usano come target; eliminazione in fondo a Componi con conferma.
5. **Speziale** — elenco ingredienti, pannello laterale con profilo e correzione punteggi.
6. **Limiti e prove** — pagina raggiungibile da `#limiti`.

## Ultime modifiche (questa sessione)

- **Tutorial animato**: 13 passi, parte da solo alla prima apertura, si rivede dal "?" in alto. Un "dito" mostra i gesti dal vivo (barra di navigazione, interruttori, + e −, Salva, apertura di un ingrediente), coriandoli alla fine.
- **Nome e Salva**: tolti dall'intestazione, ora in una barra flottante sopra la navigazione. Compare quando c'è qualcosa da salvare. Ha una X per nasconderla e un tondino con il dischetto in basso a destra per riaprirla (pallino arancione se ci sono modifiche non salvate).
- **Salva** attivo solo con modifiche rispetto alla ricetta salvata o con una ricetta nuova.
- **Tutto schermo del grafico**: copre tutta la pagina, con nome del target, fedeltà, pulsante "Chiudi" e i tre interruttori sempre presenti.
- **Ruota "solo Carne" (prova)**: con acceso solo Carne il grafico passa a sette voci proprie del taglio (Untuosità, Dolcezza, Umami, Ferroso, Selvatico, Collagene, Tenerezza), valori interi. Scala fissa, niente zoom, non cambia tra Crudo e Cotto. Da togliere se non convince.
- Valori della carne mostrati come interi anche nella sezione Carni.
- Tolte tre frasi: quella sulla forma azzurra in Componi, quella introduttiva in Target, e le descrizioni lunghe dei tre riquadri di Target (restano "32 profili regionali", "10 prodotti", "30 tagli").

## Punti aperti

- **Barra di salvataggio**: Alessandro ha detto che forse la sposterà.
- **Ruota della carne**: è una prova, da confermare o cancellare.
- **Intesa con la carne**: il punteggio usa ancora il vecchio calcolo del profilo ideale del taglio, mentre le frasi di consiglio usano le sette voci nuove. Da allineare, se interessa.
- **Ricettario**: nelle schede ci sono ancora i mini grafici a barre.
- **Non verificato**: ricettario comune con account Claude veri, resa su telefoni reali (emoji degli animali, fluidità del tutorial).
- **Idee offerte e non decise**: README più completo, logo con scritta, icona quadrata per l'app.

## Messaggio di presentazione scritto per gli amici

> Ciao a tutti, ho fatto quest'app, SpiceGenie, per avere uno strumento che mi permetta di abbinare meglio i rub alle carni o le carni ai rub.
>
> Serve anche per comporre: si può partire da basi già fatte, come dei rub commerciali di cui si conosce la composizione, e personalizzarle. Quindi avrete il vostro ricettario, dei rub commerciali, dei rub basati su stili regionali e dei rub consigliati in base al taglio di carne.
>
> Provatela un pochino se avete voglia e fatemi sapere cosa ne pensate. L'ho fatta perché ero annoiato.

## Come riprendere

In una nuova conversazione: collegare la cartella `SpiceGenie` e dire di leggere questo file. Dopo ogni modifica ai file serve il push per aggiornare Vercel.
