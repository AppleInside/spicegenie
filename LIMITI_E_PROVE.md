# SpiceGenie: limiti e prove da fare

Cosa lo strumento sa, cosa non sa, e le prove pratiche per renderlo affidabile.
Finché le prove non sono fatte, ogni numero va letto come un'ipotesi ragionata.
Lo stesso testo è nella sezione "Limiti e prove" dell'app.

## Limiti del modello

- **I punteggi sono stime.** I valori di ogni ingrediente sui nove assi e la sua potenza sono assegnati a ragionamento, non vengono da analisi sensoriali o di laboratorio. Profili, fedeltà e abbinamenti ereditano il loro errore.
- **Le interazioni tra sapori sono un'opzione, spenta di partenza.** Accesa, applica sette regole tra assi (dolce e sale smorzano l'amaro, il dolce smorza piccante e agrumato, l'acido toglie dolcezza, il sale spinge umami e dolce, umami e acido spingono il salato, il piccante copre le erbe). Direzioni note, intensità stimate. Non lavora tra singoli ingredienti.
- **Il cotto è una simulazione a coefficienti fissi** per i due metodi (low & slow e hot & fast), uguali per ogni ingrediente. Non conosce temperatura, durata, legna né taglio. Dice in che direzione si sposta il profilo, non di quanto con precisione.
- **Classifica delle carni e controlli usano sempre il profilo crudo**, senza interazioni.
- **La granulometria non è modellata**, se non come ingredienti separati (pepe 16 mesh e pepe fino).
- **Qualità ed età delle spezie** contano quanto la dose.
- **La saturazione usa una sola curva** per tutti gli assi (costante 3). Piccante e amaro potrebbero saturare in modo diverso dal dolce.
- **La fedeltà misura distanza tra numeri**, non somiglianza al palato.
- **Il motore trova una ricetta vicina, non "la" ricetta.** Profili simili si ottengono con ingredienti diversi.

## Limiti dei rub commerciali

- **Ci sono solo i rub con lista ingredienti completa**: i dieci di JS1599. Tolti TFTI (nessuna lista), Al Frugoni e Meat Church ("spezie" generiche) e Killer Hogs (liste solo da rivenditori).
- **L'etichetta dà l'ordine, non le dosi.** Le percentuali sono stime che rispettano l'ordine dichiarato.
- **Aromi di carne, midollo, pollo, bacon** sono resi con l'ingrediente più vicino in database.
- **Per aggiungere un altro rub** serve la foto dell'etichetta con la lista completa.

| Rub JS1599 | Affidabilità della stima |
|---|---|
| Texas Rub Black & White | alta |
| Magic Bark, Apocalypse Cow, Fat & Furious, Ignacio el Bandolero, El Rojo, Shawarma Storm, Betta la Porchetta | media |
| Porky Balboa (ordine non dichiarato), Chicken Shiro (molti aromi) | bassa |

## Limiti di carne e dosaggio

- **I profili ideali dei tagli sono convenzioni** di tradizione barbecue tradotte in numeri.
- **Il "profilo della carne" è il carattere proprio della carne**, su sette voci: untuosità, dolcezza, umami, ferroso, selvatico, collagene, tenerezza. Valori stimati partendo dall'animale e corretti con grassezza, intensità e collagene del taglio; non considerano razza, frollatura, alimentazione o il singolo pezzo. Sul grafico del rub la carne compare solo dove ha davvero qualcosa: dolcezza e umami.
- **Intesa e consigli nascono da regole di cucina** applicate a quel carattere (il grasso chiede piccante o acidità, il ferroso chiede pepe, il selvatico chiede erbe o agrumi, una carne delicata non regge un rub forte). Sono regole di tradizione, non misure.
- **La dose parte dal sale**: 7-11 g di sale per kg secondo il taglio, con dose di rub tra 12 e 60 g per kg. È una regola di gusto, non una norma di sicurezza alimentare, e non considera osso, scarto, salamoie o iniezioni.
- **La soglia degli zuccheri in hot & fast (12%)** è empirica.
- **Gli allergeni sono indicativi**: vale l'etichetta del prodotto che compri.

## Limiti dello strumento

- **Ricettario comune**: funziona aprendo la pagina da Claude, con un account. Chi invita è il proprietario; agli invitati serve il permesso di contribuire per poter salvare. Ognuno modifica solo i propri rub.
- **La copia in questa cartella** (apri `index.html`) salva le ricette solo in quel browser.
- **La bozza in corso** resta sul dispositivo.

## Prove da fare, in ordine

1. **Taratura dei 20 ingredienti che usi di più.** Base neutra: petto di pollo a cubetti cotto senza nulla, oppure riso in bianco. Un ingrediente alla volta, 2 g su 100 g di base. Voto da 0 a 10 su ciascuno dei nove assi, confronto con "Speziale". Correggi dove la differenza supera 2 punti.
2. **Potenza, a coppie.** Quanti grammi di B pareggiano 1 g di A sullo stesso asse: cayenna/paprika piccante, paprika affumicata/chipotle, origano/rosmarino, cumino/coriandolo. Il rapporto tra le dosi deve essere l'inverso del rapporto tra le potenze.
3. **Saturazione.** Un ingrediente a 1, 2, 4 e 8 g su 100 g di base. Se tra 4 e 8 senti ancora raddoppiare, la curva satura troppo presto; se tra 2 e 4 non cambia, troppo tardi. Almeno per sale, zucchero, cayenna e cumino.
4. **Crudo contro cotto.** Stesso rub su due pezzi dello stesso taglio: low & slow e hot & fast. Voto ai nove assi e confronto con la vista "Cotto". Servono soprattutto: quanto resta di erbaceo e agrumato, quanto affumicato arriva dal fuoco.
4b. **Interazioni.** Tre coppie su base neutra: cayenna da sola e con zucchero; caffè da solo e con sale; limone da solo e con zucchero. Se il secondo campione non sembra più morbido, la regola va abbassata o tolta.
5. **Stili di riferimento.** Tre stili che conosci bene, 50 g della ricetta base. Lo riconosceresti alla cieca? Se no, cosa manca.
6. **Cloni, test triangolare.** Tre campioni su stesso taglio e cottura: due con l'originale e uno con il clone, o il contrario. Se chi assaggia non individua il diverso, il clone è riuscito. Parti da Texas Black & White e Betta la Porchetta, poi Fat & Furious e Apocalypse Cow.
7. **Abbinamento.** Lo stesso rub su tre tagli in cima, a metà e in fondo alla classifica; poi tre rub sullo stesso taglio. Se il tuo ordine non segue i punteggi, vanno corretti i profili ideali dei tagli.
8. **Dose reale.** Pesa il barattolo prima e dopo aver condito, e pesa la carne. I grammi per kg reali coincidono con quelli consigliati?
9. **Zucchero e fiamma.** Tre rub al 5, 12 e 25% di zuccheri sulla stessa bavetta hot & fast. Trova la tua soglia.

## Come riportare i risultati

Per ogni prova: ingrediente o rub, cosa ti aspettavi dai numeri, cosa hai sentito, di quanto correggeresti.
Le correzioni ai punteggi si fanno dall'app in "Speziale"; curva di saturazione, profili dei tagli e soglie stanno in `engine.js` e `data.js`.

## Coefficienti della simulazione del cotto

Quota che resta dopo la cottura (1 = invariato) e quanto si aggiunge.

| Cottura | Erbaceo | Agrumato | Piccante | Dolce | Fumo aggiunto | Amaro da crosta |
|---|---|---|---|---|---|---|
| Low & slow | 0,55 | 0,50 | 0,85 | 0,90 | molto (35% del margine) | +0,8 |
| Hot & fast | 0,75 | 0,75 | 0,95 | 0,70 | poco (10%) | +1,0, più il bruciato oltre il 12% di zuccheri |

Metà della dolcezza persa diventa amaro (caramello). Stanno in `engine.js`, in `E.COTTURA`.
