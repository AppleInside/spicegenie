/* SpiceGenie — database. Tutti i punteggi sono STIME ragionate, non misure di laboratorio.
   Assi (ordine fisso): salato, dolce, umami, piccante, affumicato, erbaceo, agrumato/acido, terroso/caldo, amaro.
   Ingrediente: [id, nome, categoria, [9 punteggi 0-10], potenza, diffusione 1-3, {opzioni}]
   opzioni: na = frazione di sale (NaCl), z = zucchero che brucia (0-1), al = allergeni */
(function (G) {
  const AXES = [
    { k: 'sal', n: 'Salato', c: '#d5dde8' },
    { k: 'dol', n: 'Dolce', c: '#ea8fb4' },
    { k: 'uma', n: 'Umami', c: '#b98148' },
    { k: 'pic', n: 'Piccante', c: '#e8504f' },
    { k: 'aff', n: 'Affumicato', c: '#9b93b8' },
    { k: 'erb', n: 'Erbaceo', c: '#62b56f' },
    { k: 'agr', n: 'Agrumato', c: '#f0d23c' },
    { k: 'ter', n: 'Terroso', c: '#e08a32' },
    { k: 'ama', n: 'Amaro', c: '#5fa39b' }
  ];

  const I = [
    // ---- Sali
    ['sale_kosher', 'Sale kosher', 'Sali', [10, 0, 0, 0, 0, 0, 0, 0, 0], 1, 3, { na: 1 }],
    ['sale_fino', 'Sale fino', 'Sali', [10, 0, 0, 0, 0, 0, 0, 0, 0], 1, 3, { na: 1 }],
    ['sale_grosso', 'Sale grosso marino', 'Sali', [10, 0, 0, 0, 0, 0, 0, 0, 0], 1, 3, { na: 1 }],
    ['sale_fiocchi', 'Sale in fiocchi', 'Sali', [10, 0, 0, 0, 0, 0, 0, 0, 0], 1, 2, { na: 1 }],
    ['sale_affumicato', 'Sale affumicato', 'Sali', [10, 0, 0.5, 0, 4, 0, 0, 0, 0.3], 1, 2, { na: 1 }],
    ['sale_sedano', 'Sale di sedano', 'Sali', [7, 0, 1.5, 0, 0, 3, 0, 1, 0.5], 1, 2, { na: 0.7, al: ['sedano'] }],
    // ---- Zuccheri
    ['zucchero_canna', 'Zucchero di canna scuro', 'Zuccheri', [0, 10, 0, 0, 0, 0, 0, 1, 0.3], 1, 3, { z: 1 }],
    ['zucchero_bianco', 'Zucchero bianco', 'Zuccheri', [0, 10, 0, 0, 0, 0, 0, 0, 0], 1, 3, { z: 1 }],
    ['demerara', 'Zucchero demerara (grana grossa)', 'Zuccheri', [0, 9, 0, 0, 0, 0, 0, 0.8, 0.2], 1, 2, { z: 0.7 }],
    ['muscovado', 'Zucchero muscovado', 'Zuccheri', [0, 9, 0.3, 0, 0.5, 0, 0, 2, 1], 1, 1, { z: 1 }],
    ['miele_granuli', 'Miele in granuli', 'Zuccheri', [0, 9, 0, 0, 0, 0, 0.3, 0.5, 0], 1, 2, { z: 1 }],
    ['acero', 'Zucchero d\'acero', 'Zuccheri', [0, 9, 0.2, 0, 0.5, 0, 0, 1.5, 0.2], 1, 1, { z: 1 }],
    ['destrosio', 'Destrosio', 'Zuccheri', [0, 7, 0, 0, 0, 0, 0, 0, 0], 1, 1, { z: 1 }],
    ['zucchero_cocco', 'Zucchero di cocco', 'Zuccheri', [0, 8, 0.2, 0, 0.3, 0, 0, 2, 0.5], 1, 1, { z: 1 }],
    // ---- Pepi
    ['pepe_nero_16', 'Pepe nero 16 mesh', 'Pepi', [0, 0, 0.3, 5, 0.3, 0.5, 0.5, 2.5, 0.6], 1.2, 3],
    ['pepe_nero_fino', 'Pepe nero macinato fino', 'Pepi', [0, 0, 0.3, 5, 0.3, 0.5, 0.5, 2.5, 0.6], 1.6, 3],
    ['pepe_tellicherry', 'Pepe nero Tellicherry', 'Pepi', [0, 0, 0.3, 5, 0.3, 0.7, 1, 3.2, 0.9], 1.3, 2],
    ['pepe_sarawak', 'Pepe Sarawak', 'Pepi', [0, 0, 0.3, 4.5, 0.3, 1, 0.8, 3.5, 0.8], 1.2, 1],
    ['pepe_kampot', 'Pepe Kampot nero', 'Pepi', [0, 0.3, 0.3, 5, 0.2, 1, 1, 3, 0.8], 1.3, 1],
    ['pepe_bianco', 'Pepe bianco', 'Pepi', [0, 0, 0.5, 5, 0, 0, 0, 3, 0.8], 1.5, 2],
    ['pepe_verde', 'Pepe verde', 'Pepi', [0, 0, 0, 3, 0, 3, 1, 1.5, 0.5], 1.1, 1],
    ['pepe_rosa', 'Pepe rosa (bacche)', 'Pepi', [0, 2, 0, 1, 0, 2, 2, 1, 0.3], 0.9, 1],
    ['sichuan', 'Pepe di Sichuan', 'Pepi', [0, 0, 0, 3, 0, 1, 5, 2, 1], 1.5, 1],
    ['timut', 'Pepe Timut (Nepal)', 'Pepi', [0, 0, 0, 2.5, 0, 1, 6, 1.5, 0.8], 1.5, 1],
    ['pepe_lungo', 'Pepe lungo', 'Pepi', [0, 0.5, 0.3, 5, 0.5, 0.5, 0, 4.5, 1], 1.4, 1],
    ['cubebe', 'Pepe cubebe', 'Pepi', [0, 0, 0, 4, 0, 2, 1, 4, 1.5], 1.3, 1],
    ['voatsiperifery', 'Pepe selvatico del Madagascar', 'Pepi', [0, 0, 0, 4, 0.3, 1.5, 1.5, 4, 1], 1.3, 1],
    // ---- Peperoncini
    ['cayenna', 'Pepe di Cayenna', 'Peperoncini', [0, 0, 0, 10, 0, 0, 0, 0.5, 0.5], 5, 3],
    ['peperoncino_fiocchi', 'Peperoncino in fiocchi', 'Peperoncini', [0, 0.3, 0, 9, 0.3, 0, 0, 1, 0.5], 3, 3],
    ['peperoncino_calabrese', 'Peperoncino calabrese in polvere', 'Peperoncini', [0, 0.3, 0, 8.5, 0.5, 0, 0, 1, 0.5], 3.5, 2],
    ['chipotle', 'Chipotle in polvere', 'Peperoncini', [0, 0.8, 0.8, 7, 7, 0, 0, 2.5, 1], 2.5, 2],
    ['ancho', 'Ancho in polvere', 'Peperoncini', [0, 2.5, 1, 2.5, 2, 0, 0.5, 4, 1.5], 1.2, 2],
    ['guajillo', 'Guajillo in polvere', 'Peperoncini', [0, 1.5, 0.8, 3, 1, 0, 1.5, 3, 1], 1.2, 1],
    ['pasilla', 'Pasilla in polvere', 'Peperoncini', [0, 1.5, 1, 2.5, 1.5, 0.5, 0, 4.5, 2], 1.2, 1],
    ['arbol', 'Chile de árbol', 'Peperoncini', [0, 0, 0, 9, 0.5, 0, 0, 1, 0.5], 3.5, 1],
    ['habanero', 'Habanero in polvere', 'Peperoncini', [0, 0.5, 0, 10, 0, 0, 2, 0, 0.3], 9, 1],
    ['scotch_bonnet', 'Scotch bonnet in polvere', 'Peperoncini', [0, 1, 0, 10, 0, 0, 2.5, 0, 0.3], 9, 1],
    ['piri_piri', 'Piri piri', 'Peperoncini', [0, 0, 0, 10, 0, 0, 1, 0.5, 0.5], 6, 1],
    ['jalapeno', 'Jalapeño in polvere', 'Peperoncini', [0, 0.5, 0, 6, 0, 3, 0.5, 0.5, 0.3], 2, 1],
    ['aleppo', 'Peperoncino di Aleppo', 'Peperoncini', [0.5, 1.5, 0.5, 5, 0.5, 0, 1.5, 2, 0.3], 1.6, 1],
    ['urfa', 'Urfa biber', 'Peperoncini', [0.5, 1.5, 1, 4, 3, 0, 0.5, 3.5, 1.5], 1.5, 1],
    ['gochugaru', 'Gochugaru', 'Peperoncini', [0, 2, 0.8, 5, 1.5, 0, 0.5, 1.5, 0.3], 1.5, 1],
    ['aji_molido', 'Ají molido (argentino)', 'Peperoncini', [0, 1, 0.3, 3.5, 0.5, 0, 0.3, 1.5, 0.3], 1.3, 1],
    ['chili_powder', 'Chili powder (miscela USA)', 'Peperoncini', [0.5, 1, 0.8, 4, 1, 1, 0, 5, 1], 1.3, 3],
    // ---- Paprike
    ['paprika_dolce', 'Paprika dolce', 'Paprike', [0, 3, 1, 0.3, 0.3, 0, 0, 2, 0.5], 1, 3],
    ['paprika_affumicata', 'Paprika affumicata (pimentón)', 'Paprike', [0, 2.5, 1.2, 0.5, 7, 0, 0, 3, 1], 1.5, 3],
    ['paprika_piccante', 'Paprika piccante', 'Paprike', [0, 2, 1, 5, 0.3, 0, 0, 3, 1], 1.5, 2],
    ['pimenton_picante', 'Pimentón affumicato piccante', 'Paprike', [0, 2, 1.2, 5, 7, 0, 0, 3, 1], 1.7, 1],
    // ---- Aglio e cipolla
    ['aglio_granulare', 'Aglio granulare', 'Aglio e cipolla', [0, 1, 4, 1, 0, 0.3, 0, 1.5, 0.3], 1.6, 3],
    ['aglio_polvere', 'Aglio in polvere', 'Aglio e cipolla', [0, 1, 4, 1, 0, 0.3, 0, 1.5, 0.3], 2, 3],
    ['aglio_arrostito', 'Aglio arrostito', 'Aglio e cipolla', [0, 2.5, 5, 0.3, 1, 0, 0, 2, 0.5], 1.5, 1],
    ['cipolla_granulare', 'Cipolla granulare', 'Aglio e cipolla', [0, 3, 3.5, 0.3, 0, 0.3, 0, 1, 0.2], 1.2, 3],
    ['cipolla_polvere', 'Cipolla in polvere', 'Aglio e cipolla', [0, 3, 3.5, 0.3, 0, 0.3, 0, 1, 0.2], 1.5, 3],
    ['cipolla_tostata', 'Cipolla tostata', 'Aglio e cipolla', [0, 3.5, 4, 0, 1.5, 0, 0, 2.5, 1], 1.3, 1],
    ['scalogno', 'Scalogno essiccato', 'Aglio e cipolla', [0, 3, 3.5, 0.3, 0, 0.5, 0.3, 1.5, 0.2], 1.2, 1],
    ['erba_cipollina', 'Erba cipollina', 'Aglio e cipolla', [0, 0.5, 1.5, 0, 0, 6, 0, 0.5, 0], 0.8, 1],
    // ---- Spezie
    ['cumino', 'Cumino', 'Spezie', [0, 0, 1, 0.3, 0.5, 0, 0, 10, 1.5], 2.2, 3],
    ['coriandolo', 'Coriandolo (semi)', 'Spezie', [0, 1, 0, 0, 0, 1.5, 4, 5, 0.3], 1.2, 3],
    ['senape', 'Senape gialla in polvere', 'Spezie', [0, 0, 0.5, 3.5, 0, 0, 2.5, 3, 1.5], 1.5, 3, { al: ['senape'] }],
    ['finocchio', 'Finocchio (semi)', 'Spezie', [0, 3.5, 0, 0, 0, 4, 0.5, 3, 0.3], 1.5, 2],
    ['anice_stellato', 'Anice stellato', 'Spezie', [0, 4, 0, 0, 0, 2, 0, 5, 1], 3, 1],
    ['cannella', 'Cannella', 'Spezie', [0, 4, 0, 0.5, 0, 0, 0, 8, 1], 3, 2],
    ['chiodi_garofano', 'Chiodi di garofano', 'Spezie', [0, 1.5, 0, 1.5, 0, 0, 0, 9, 3], 6, 2],
    ['noce_moscata', 'Noce moscata', 'Spezie', [0, 2, 0, 0, 0, 0, 0, 8, 1.5], 4, 2],
    ['macis', 'Macis', 'Spezie', [0, 1.5, 0, 0.3, 0, 0.5, 0.5, 7, 1], 3.5, 1],
    ['pimento', 'Pimento (allspice)', 'Spezie', [0, 2, 0, 1.5, 0, 0.5, 0, 8.5, 1.5], 3.5, 2],
    ['cardamomo', 'Cardamomo', 'Spezie', [0, 1.5, 0, 0, 0, 3, 3, 5, 1], 3.5, 1],
    ['zenzero', 'Zenzero in polvere', 'Spezie', [0, 0.5, 0, 4, 0, 0, 2.5, 4, 0.5], 2.2, 2],
    ['curcuma', 'Curcuma', 'Spezie', [0, 0, 0.5, 0, 0, 0, 0, 6, 3], 2, 2],
    ['fieno_greco', 'Fieno greco', 'Spezie', [0, 1.5, 1.5, 0, 0, 1, 0, 5, 4], 2.5, 1],
    ['carvi', 'Carvi (cumino dei prati)', 'Spezie', [0, 0.5, 0, 0, 0, 2.5, 1, 6, 1.5], 2.2, 1],
    ['sedano_semi', 'Sedano (semi)', 'Spezie', [0.5, 0, 1.5, 0, 0, 4, 0, 3, 2], 2.5, 2, { al: ['sedano'] }],
    ['ginepro', 'Ginepro', 'Spezie', [0, 0.5, 0, 0, 0.3, 4, 1.5, 3, 2], 2.5, 1],
    ['achiote', 'Achiote (annatto)', 'Spezie', [0, 0.5, 0.5, 0, 0, 0, 0, 4, 1.5], 1, 1],
    ['caffe', 'Caffè macinato', 'Spezie', [0, 0, 1, 0, 2.5, 0, 0.5, 4, 7], 1.8, 2],
    ['cacao', 'Cacao amaro', 'Spezie', [0, 0.5, 1, 0, 0.5, 0, 0, 4.5, 6], 1.5, 1],
    ['nigella', 'Nigella', 'Spezie', [0, 0, 0.5, 0.5, 0, 1.5, 0, 4, 2.5], 1.5, 1],
    ['sesamo', 'Sesamo tostato', 'Spezie', [0, 0.5, 2.5, 0, 0.5, 0, 0, 3, 0.5], 0.8, 1, { al: ['sesamo'] }],
    ['liquirizia', 'Liquirizia in polvere', 'Spezie', [0, 5, 0, 0, 0, 1, 0, 4, 2.5], 3, 1],
    ['rafano', 'Rafano in polvere', 'Spezie', [0, 0, 0, 5, 0, 0.5, 1, 1, 1], 2.5, 1],
    // ---- Erbe
    ['origano', 'Origano', 'Erbe', [0, 0, 0.5, 0.3, 0, 9, 0.3, 1, 1.2], 2, 3],
    ['origano_messicano', 'Origano messicano', 'Erbe', [0, 0, 0.3, 0.3, 0, 8, 2, 1.5, 1.5], 2, 1],
    ['timo', 'Timo', 'Erbe', [0, 0, 0.5, 0, 0, 9, 0.5, 1.2, 1], 2.2, 3],
    ['rosmarino', 'Rosmarino', 'Erbe', [0, 0, 0, 0, 0.3, 9, 0.5, 1.5, 1.8], 2.8, 3],
    ['salvia', 'Salvia', 'Erbe', [0, 0, 0.3, 0, 0, 8, 0, 2, 2], 2.8, 2],
    ['prezzemolo', 'Prezzemolo', 'Erbe', [0, 0, 0.5, 0, 0, 7, 0.5, 0, 0.8], 0.8, 3],
    ['basilico', 'Basilico', 'Erbe', [0, 1, 0, 0, 0, 8, 0.3, 1, 0.5], 1.2, 2],
    ['maggiorana', 'Maggiorana', 'Erbe', [0, 0.5, 0, 0, 0, 8, 0.5, 1.5, 1], 1.8, 2],
    ['alloro', 'Alloro macinato', 'Erbe', [0, 0, 0.3, 0, 0, 7, 0, 3, 3], 2.5, 2],
    ['dragoncello', 'Dragoncello', 'Erbe', [0, 1.5, 0, 0, 0, 8, 0.5, 1, 0.5], 1.8, 1],
    ['aneto', 'Aneto', 'Erbe', [0, 0.5, 0, 0, 0, 8, 1.5, 0.5, 0.5], 1.5, 1],
    ['menta', 'Menta', 'Erbe', [0, 1, 0, 0, 0, 9, 1, 0, 0.5], 2, 1],
    ['santoreggia', 'Santoreggia', 'Erbe', [0, 0, 0, 0.5, 0, 8, 0, 2, 1.5], 2, 1],
    ['cilantro', 'Coriandolo (foglie secche)', 'Erbe', [0, 0, 0, 0, 0, 6, 2, 0.5, 0.3], 0.8, 1],
    ['finocchietto', 'Finocchietto selvatico', 'Erbe', [0, 2, 0, 0, 0, 7, 0.5, 2, 0.3], 1.8, 1],
    // ---- Agrumi e acidi
    ['scorza_limone', 'Scorza di limone', 'Agrumi e acidi', [0, 0.5, 0, 0, 0, 1, 9, 0, 1.5], 2, 2],
    ['limone_polvere', 'Limone in polvere', 'Agrumi e acidi', [0, 0.5, 0, 0, 0, 0, 10, 0, 0.5], 2.5, 2],
    ['scorza_arancia', 'Scorza d\'arancia', 'Agrumi e acidi', [0, 2, 0, 0, 0, 0.5, 7, 0.5, 1.5], 1.8, 2],
    ['lime_polvere', 'Lime in polvere', 'Agrumi e acidi', [0, 0.3, 0, 0, 0, 0.5, 10, 0, 1], 2.5, 1],
    ['sommacco', 'Sommacco', 'Agrumi e acidi', [0.5, 0, 0.3, 0, 0, 0.5, 8, 1, 0.5], 1.5, 2],
    ['acido_citrico', 'Acido citrico', 'Agrumi e acidi', [0, 0, 0, 0, 0, 0, 10, 0, 0], 8, 1],
    ['aceto_polvere', 'Aceto in polvere', 'Agrumi e acidi', [0.3, 0.5, 0, 0, 0, 0, 9, 0, 0], 2.5, 1],
    ['amchur', 'Amchur (mango verde)', 'Agrumi e acidi', [0, 1, 0, 0, 0, 0, 8, 1, 0.5], 2, 1],
    ['tamarindo', 'Tamarindo in polvere', 'Agrumi e acidi', [0, 2, 0.5, 0, 0, 0, 7, 1.5, 0.5], 1.8, 1],
    // ---- Umami
    ['glutammato', 'Glutammato (MSG, E621)', 'Umami', [1.5, 0, 10, 0, 0, 0, 0, 0, 0], 6, 2, { na: 0.12 }],
    ['ig', 'Inosinato + guanilato (E635)', 'Umami', [0.5, 0, 10, 0, 0, 0, 0, 0, 0], 10, 1],
    ['pomodoro', 'Pomodoro in polvere', 'Umami', [0, 2.5, 6, 0, 0, 0, 3, 1, 0.3], 1.5, 2],
    ['porcini', 'Funghi porcini in polvere', 'Umami', [0, 0.5, 8, 0, 0.5, 0, 0, 3.5, 0.8], 2, 2],
    ['shiitake', 'Shiitake in polvere', 'Umami', [0, 0.5, 8, 0, 0.5, 0, 0, 2.5, 0.5], 2.2, 1],
    ['lievito', 'Estratto di lievito', 'Umami', [1, 0.3, 8, 0, 0, 0, 0, 1.5, 1], 2.5, 1],
    ['soia_polvere', 'Salsa di soia in polvere', 'Umami', [5, 0.5, 7, 0, 0.3, 0, 0.3, 1, 0.5], 2, 1, { na: 0.4, al: ['soia', 'glutine'] }],
    ['worcestershire', 'Worcestershire in polvere', 'Umami', [3, 2, 6, 0.5, 0.5, 0, 3, 2.5, 0.5], 2, 1, { na: 0.25 }],
    ['brodo_manzo', 'Brodo/estratto di manzo in polvere', 'Umami', [3, 0.5, 8, 0, 0.3, 0, 0, 1.5, 0.3], 2, 1, { na: 0.3 }],
    ['parmigiano', 'Parmigiano in polvere', 'Umami', [3, 0.5, 7, 0, 0, 0, 0.5, 1, 0.3], 1.2, 1, { na: 0.15, al: ['latte'] }],
    ['kombu', 'Alga kombu in polvere', 'Umami', [1.5, 0.5, 8, 0, 0, 1, 0, 0.5, 0.5], 2, 1],
    ['miso', 'Miso in polvere', 'Umami', [3.5, 1, 7, 0, 0, 0, 0.3, 1.5, 0.5], 1.8, 1, { na: 0.3, al: ['soia'] }],
    ['bacon', 'Bacon in polvere', 'Umami', [3, 0.5, 6, 0, 5, 0, 0, 1, 0.3], 1.5, 1, { na: 0.2 }],
    // ---- Affumicati e speciali
    ['fumo', 'Fumo in polvere (hickory)', 'Affumicati e speciali', [0, 0.5, 0.5, 0, 10, 0, 0, 1, 2], 5, 1],
    ['lapsang', 'Tè Lapsang Souchong', 'Affumicati e speciali', [0, 0, 0.5, 0, 7, 1, 0, 1, 3], 1.5, 1],
    ['burro', 'Burro in polvere', 'Affumicati e speciali', [1, 1.5, 2, 0, 0, 0, 0, 0.5, 0], 0.8, 1, { al: ['latte'] }],
    ['carbone', 'Carbone vegetale (colore)', 'Affumicati e speciali', [0, 0, 0, 0, 1, 0, 0, 0.5, 1], 0.5, 1]
  ];

  // Stili: ricetta di riferimento in parti su 100. Il profilo target si calcola dalla ricetta.
  const S = [
    ['texas_sp', 'Texas sale e pepe', 'USA', 'Solo sale e pepe grosso, per far parlare il manzo.', { sale_kosher: 50, pepe_nero_16: 50 }],
    ['texas_spg', 'Texas SPG', 'USA', 'Sale, pepe e aglio: la base da brisket.', { sale_kosher: 40, pepe_nero_16: 40, aglio_granulare: 20 }],
    ['kansas', 'Kansas City', 'USA', 'Dolce e paprika, pensato per glassarsi.', { zucchero_canna: 38, paprika_dolce: 16, sale_kosher: 16, chili_powder: 8, pepe_nero_16: 6, aglio_granulare: 6, cipolla_granulare: 5, senape: 2, sale_sedano: 2, cayenna: 1 }],
    ['memphis', 'Memphis', 'USA', 'Paprika in testa, meno zucchero, più erbe.', { paprika_dolce: 26, zucchero_canna: 18, sale_kosher: 16, aglio_granulare: 8, cipolla_granulare: 7, pepe_nero_16: 7, senape: 5, origano: 3, timo: 3, cumino: 3, cayenna: 2, sedano_semi: 2 }],
    ['carolina', 'Carolina', 'USA', 'Maiale con senape e una punta acida.', { zucchero_canna: 24, sale_kosher: 20, paprika_dolce: 18, pepe_nero_16: 10, senape: 8, aglio_granulare: 6, cipolla_granulare: 6, aceto_polvere: 5, cayenna: 3 }],
    ['stlouis', 'St. Louis ribs', 'USA', 'Costine dolci con zenzero.', { zucchero_canna: 34, paprika_dolce: 18, sale_kosher: 16, aglio_granulare: 8, cipolla_granulare: 6, chili_powder: 6, pepe_nero_16: 5, senape: 3, zenzero: 2, cayenna: 2 }],
    ['competition', 'Competition pork (sweet heat)', 'USA', 'Stile gara: molto dolce, umami spinto, piccante in coda.', { zucchero_canna: 30, sale_kosher: 16, paprika_dolce: 12, demerara: 10, chili_powder: 6, aglio_granulare: 5, cipolla_granulare: 5, pepe_nero_16: 4, senape: 3, paprika_affumicata: 3, cayenna: 2, cumino: 2, glutammato: 2 }],
    ['cajun', 'Louisiana Cajun', 'USA', 'Paprika, aglio, tre pepi ed erbe.', { paprika_dolce: 26, sale_kosher: 20, aglio_granulare: 12, cipolla_granulare: 8, pepe_nero_fino: 7, cayenna: 7, origano: 7, timo: 6, pepe_bianco: 5, paprika_affumicata: 2 }],
    ['creole', 'Creole', 'USA', 'Cugino del Cajun: più erbe, meno fuoco.', { paprika_dolce: 24, sale_kosher: 18, aglio_granulare: 12, cipolla_granulare: 10, origano: 8, timo: 7, pepe_nero_fino: 6, basilico: 5, pepe_bianco: 4, cayenna: 4, alloro: 2 }],
    ['montreal', 'Montreal steak', 'USA e Canada', 'Grana grossa, aneto e coriandolo per la bistecca.', { sale_grosso: 28, pepe_nero_16: 22, aglio_granulare: 14, cipolla_granulare: 10, coriandolo: 8, senape: 5, aneto: 5, peperoncino_fiocchi: 5, paprika_dolce: 3 }],
    ['santamaria', 'Santa Maria (California)', 'USA', 'Sale, pepe e tanto aglio per il tri-tip.', { sale_kosher: 36, aglio_granulare: 24, pepe_nero_16: 22, prezzemolo: 8, cipolla_granulare: 6, rosmarino: 2, zucchero_bianco: 2 }],
    ['coffee', 'Coffee rub', 'USA', 'Caffè e ancho: amaro tostato da steakhouse.', { sale_kosher: 22, caffe: 18, zucchero_canna: 16, pepe_nero_16: 12, ancho: 12, aglio_granulare: 8, paprika_affumicata: 6, cacao: 4, cumino: 2 }],
    ['texmex', 'Tex-Mex', 'Messico e confine', 'Chili e cumino, da fajitas.', { chili_powder: 26, sale_kosher: 18, cumino: 14, paprika_affumicata: 10, aglio_granulare: 10, cipolla_granulare: 7, origano_messicano: 5, pepe_nero_fino: 4, lime_polvere: 4, cayenna: 2 }],
    ['adobo', 'Adobo messicano secco', 'Messico e confine', 'Peperoni secchi dolci e terrosi.', { ancho: 24, sale_kosher: 18, guajillo: 14, aglio_granulare: 10, cumino: 8, origano_messicano: 7, cipolla_granulare: 6, zucchero_canna: 5, pepe_nero_fino: 3.5, aceto_polvere: 3, cannella: 1, chiodi_garofano: 0.5 }],
    ['yucatan', 'Yucatán (recado rojo)', 'Messico e confine', 'Achiote e agrumi, da cochinita.', { achiote: 26, sale_kosher: 18, scorza_arancia: 12, aglio_granulare: 10, origano_messicano: 8, cumino: 6, pepe_nero_fino: 6, lime_polvere: 6, pimento: 4, cannella: 2, chiodi_garofano: 1, coriandolo: 1 }],
    ['jerk', 'Jerk giamaicano', 'Caraibi', 'Pimento, timo e scotch bonnet.', { sale_kosher: 16, pimento: 16, zucchero_canna: 14, timo: 12, cipolla_polvere: 9, aglio_polvere: 8, pepe_nero_fino: 5, zenzero: 5, scotch_bonnet: 4, erba_cipollina: 4, cannella: 3, noce_moscata: 2, lime_polvere: 2 }],
    ['barbados', 'Barbados (Bajan)', 'Caraibi', 'Erbe verdi, lime e calore morbido.', { sale_kosher: 16, zucchero_canna: 12, timo: 10, cipolla_polvere: 10, aglio_polvere: 8, lime_polvere: 8, paprika_dolce: 8, maggiorana: 6, erba_cipollina: 6, pepe_nero_fino: 5, pimento: 5, scotch_bonnet: 3, zenzero: 3 }],
    ['argentino', 'Argentino (chimichurri secco)', 'Sud America', 'Prezzemolo, origano, aglio e ají.', { prezzemolo: 22, sale_grosso: 18, origano: 16, aglio_granulare: 14, aji_molido: 12, paprika_dolce: 6, pepe_nero_fino: 5, aceto_polvere: 4, timo: 3 }],
    ['churrasco', 'Brasiliano (churrasco)', 'Sud America', 'Quasi solo sale grosso.', { sale_grosso: 80, aglio_granulare: 12, pepe_nero_16: 8 }],
    ['peruviano', 'Peruviano (pollo a la brasa)', 'Sud America', 'Cumino, soia e peperoni.', { sale_kosher: 18, paprika_dolce: 14, cumino: 12, aglio_polvere: 12, soia_polvere: 10, guajillo: 10, pepe_nero_fino: 6, origano: 6, lime_polvere: 6, zenzero: 3, zucchero_canna: 3 }],
    ['mediterraneo', 'Mediterraneo', 'Mediterraneo', 'Erbe, aglio e limone.', { sale_kosher: 22, origano: 14, aglio_granulare: 12, rosmarino: 10, timo: 10, scorza_limone: 10, pepe_nero_fino: 8, basilico: 5, prezzemolo: 5, finocchio: 4 }],
    ['porchetta', 'Italiano (porchetta)', 'Mediterraneo', 'Rosmarino, finocchio e salvia.', { sale_fino: 34, pepe_nero_16: 14, rosmarino: 14, finocchio: 14, aglio_granulare: 12, salvia: 8, macis: 2, finocchietto: 2 }],
    ['greco', 'Greco (souvlaki)', 'Mediterraneo', 'Origano e limone.', { sale_kosher: 22, origano: 20, aglio_granulare: 12, limone_polvere: 10, cipolla_granulare: 8, pepe_nero_fino: 7, timo: 6, maggiorana: 5, prezzemolo: 5, paprika_dolce: 3, menta: 2 }],
    ['moruno', 'Spagnolo (pinchos morunos)', 'Mediterraneo', 'Pimentón e cumino.', { paprika_affumicata: 22, sale_kosher: 20, cumino: 12, aglio_granulare: 12, origano: 8, coriandolo: 6, pepe_nero_fino: 5, limone_polvere: 5, curcuma: 4, timo: 4, cayenna: 2 }],
    ['ras', 'Nordafricano (ras el hanout)', 'Nord Africa e Medio Oriente', 'Spezie calde in tanti strati.', { sale_kosher: 18, cumino: 14, coriandolo: 14, paprika_dolce: 10, zenzero: 8, curcuma: 8, cannella: 6, pepe_nero_fino: 6, cardamomo: 4, pimento: 3, noce_moscata: 2, cayenna: 2, macis: 2, anice_stellato: 2, chiodi_garofano: 1 }],
    ['harissa', 'Harissa secca', 'Nord Africa e Medio Oriente', 'Peperoncino, carvi e coriandolo.', { sale_kosher: 18, paprika_affumicata: 16, peperoncino_fiocchi: 12, coriandolo: 12, aglio_granulare: 12, carvi: 10, cumino: 10, limone_polvere: 5, menta: 3, paprika_dolce: 2 }],
    ['shawarma', 'Mediorientale (shawarma)', 'Nord Africa e Medio Oriente', 'Cumino, coriandolo e spezie dolci.', { sale_kosher: 20, cumino: 14, coriandolo: 12, paprika_affumicata: 12, aglio_granulare: 8, curcuma: 7, pimento: 5, pepe_nero_fino: 5, cannella: 4, cardamomo: 4, zenzero: 4, cayenna: 2, sommacco: 2, chiodi_garofano: 1 }],
    ['zaatar', 'Levantino (za\'atar)', 'Nord Africa e Medio Oriente', 'Timo, sommacco e sesamo.', { timo: 26, sommacco: 22, sesamo: 22, sale_kosher: 14, origano: 10, maggiorana: 6 }],
    ['berbere', 'Etiope (berbere)', 'Africa e Asia', 'Peperoncino con fieno greco.', { paprika_dolce: 22, sale_kosher: 16, peperoncino_fiocchi: 14, fieno_greco: 8, coriandolo: 8, zenzero: 6, aglio_polvere: 6, cipolla_polvere: 5, cardamomo: 4, pepe_nero_fino: 4, pimento: 3, cannella: 2, chiodi_garofano: 1, noce_moscata: 1 }],
    ['tandoori', 'Indiano (tandoori)', 'Africa e Asia', 'Coriandolo, cumino e mango verde.', { paprika_dolce: 20, sale_kosher: 16, coriandolo: 14, cumino: 12, zenzero: 8, aglio_polvere: 8, curcuma: 6, amchur: 5, fieno_greco: 3, cardamomo: 3, cayenna: 3, cannella: 2 }],
    ['cinquespezie', 'Cinese (cinque spezie)', 'Africa e Asia', 'Anice, cannella e Sichuan.', { sale_kosher: 18, anice_stellato: 16, cannella: 14, finocchio: 14, zucchero_canna: 14, sichuan: 12, chiodi_garofano: 4, zenzero: 4, pepe_bianco: 4 }],
    ['coreano', 'Coreano (gochugaru)', 'Africa e Asia', 'Dolce, soia e peperoncino morbido.', { gochugaru: 26, zucchero_canna: 20, sale_kosher: 12, soia_polvere: 12, aglio_polvere: 10, sesamo: 8, zenzero: 5, cipolla_polvere: 5, pepe_nero_fino: 2 }]
  ];

  // Rub commerciali: dosi STIMATE rispettando l'ordine dichiarato. conf = affidabilità della stima.
  const C = [
    ['js_texas_bw', 'Texas Rub Black & White', 'JS1599', 'alta', 'https://www.js1599.it/shop/rub-bbq/texas-rub-american-barbecue-sale-pepe/', 'Quattro ingredienti dichiarati, tutti modellati.', { sale_kosher: 46, pepe_nero_16: 34, pepe_sarawak: 12, pepe_kampot: 8 }],
    ['js_magic_bark', 'Magic Bark', 'JS1599', 'media', 'https://www.js1599.it/shop/rub-bbq/rub-magic-bark-brisket/', 'Pepe Malabar reso con pepe nero 16 mesh; brodo di ossa reso con brodo di manzo.', { sale_kosher: 30, pepe_tellicherry: 20, sale_fino: 12, pepe_kampot: 9, pepe_sarawak: 7, pepe_nero_16: 6, brodo_manzo: 5, cubebe: 3, aglio_granulare: 3, pepe_lungo: 2, glutammato: 1.2, voatsiperifery: 1, sommacco: 0.5, timut: 0.3 }],
    ['js_apocalypse', 'Apocalypse Cow Competition', 'JS1599', 'media', 'https://www.js1599.it/shop/rub-bbq/apocalypse-cow-beef-competition-rub/', 'Aroma midollo ed estratto di carne resi con brodo di manzo; latte in polvere reso con burro in polvere. Aromi naturali e piante aromatiche non modellati.', { sale_kosher: 30, pepe_nero_16: 22, zucchero_bianco: 9, pepe_sarawak: 7, aglio_granulare: 6, cipolla_granulare: 5, brodo_manzo: 4, senape: 3, burro: 2.5, cumino: 2.2, sedano_semi: 2, paprika_affumicata: 2, lievito: 1.5, cubebe: 1, pepe_lungo: 0.8, sommacco: 0.7, glutammato: 0.7, ig: 0.2 }],
    ['js_porky', 'Porky Balboa Competition', 'JS1599', 'bassa', 'https://www.js1599.it/shop/rub-bbq/rub-american-barbecue-porky-balboa/', 'La scheda elenca gli ingredienti senza dichiarare un ordine ufficiale. Componente umami non specificata, resa con glutammato.', { zucchero_bianco: 34, sale_kosher: 22, pepe_nero_16: 10, aglio_granulare: 8, cipolla_granulare: 7, bacon: 5, senape: 5, chipotle: 3, sommacco: 2.5, cannella: 1.5, origano: 1.5, glutammato: 0.5 }],
    ['js_fat_furious', 'Fat & Furious Pork Rub', 'JS1599', 'media', 'https://www.js1599.it/shop/rub-bbq/pork-rub-fat-furious/', 'Pepe "dono della foresta" reso con pepe lungo.', { zucchero_bianco: 32, sale_kosher: 20, paprika_dolce: 14, pepe_nero_16: 8, aglio_granulare: 6, cipolla_granulare: 5, chipotle: 4, cumino: 3, senape: 2.5, cannella: 1.5, origano: 1.5, sedano_semi: 1, pepe_lungo: 0.5, peperoncino_fiocchi: 0.5, glutammato: 0.5 }],
    ['js_chicken_shiro', 'Chicken Shiro Competition', 'JS1599', 'bassa', 'https://www.js1599.it/shop/rub-bbq/chicken-shiro-competition-rub-bbq/', 'Aroma di pollo, pollo disidratato e grasso di pollo non modellabili: resi con estratto di lievito e brodo. Gli aromi pesano molto in questo prodotto.', { sale_kosher: 28, zucchero_bianco: 20, aglio_granulare: 10, cipolla_granulare: 9, lievito: 5, pepe_nero_fino: 5, sommacco: 4, glutammato: 3.2, coriandolo: 2.6, brodo_manzo: 2.5, cumino: 2, bacon: 1.8, burro: 1.2, cardamomo: 0.8, soia_polvere: 0.5, ig: 0.3, pepe_bianco: 0.3, zenzero: 0.2 }],
    ['js_ignacio', 'Ignacio el Bandolero Tex-Mex', 'JS1599', 'media', 'https://www.js1599.it/shop/rub-bbq/rub-tex-mex-fajitas-chili-ignacio-el-bandoleroi/', '"Altre spezie in misura variabile" non modellate.', { sale_kosher: 22, aglio_granulare: 16, paprika_dolce: 14, zucchero_canna: 12, chipotle: 10, cumino: 8, origano: 5, coriandolo: 4, cayenna: 3, cipolla_granulare: 3, pepe_nero_fino: 2, noce_moscata: 1 }],
    ['js_el_rojo', 'El Rojo Chimichurri Style', 'JS1599', 'media', 'https://www.js1599.it/shop/rub-bbq/rub-el-rojo-chimichurri/', 'Tutti gli ingredienti dichiarati sono modellati.', { sale_kosher: 24, zucchero_canna: 16, paprika_dolce: 14, cipolla_granulare: 10, limone_polvere: 8, prezzemolo: 7, aglio_granulare: 6, pomodoro: 5, coriandolo: 4, pepe_nero_fino: 3, origano: 2, sommacco: 1.5, glutammato: 0.5 }],
    ['js_shawarma', 'Shawarma Storm', 'JS1599', 'media', 'https://www.js1599.it/shop/rub-bbq/kebab-rub-seasoning-shawarma-storm/', 'Tutti gli ingredienti dichiarati sono modellati.', { sale_kosher: 26, paprika_affumicata: 16, cumino: 12, curcuma: 9, coriandolo: 8, zenzero: 6, cannella: 5, cardamomo: 4, chiodi_garofano: 3, cayenna: 3, pepe_nero_fino: 3, cipolla_polvere: 2.5, aglio_polvere: 2.5 }],
    ['js_porchetta', 'Betta la Porchetta', 'JS1599', 'media', 'https://www.js1599.it/shop/rub-bbq/barattolo-rub-miscela-porchetta/', 'Tutti gli ingredienti dichiarati sono modellati.', { sale_fino: 38, pepe_nero_16: 18, rosmarino: 14, finocchio: 12, aglio_granulare: 10, salvia: 6, macis: 2 }]
  ];

  // Profilo ideale di partenza per animale (stesso ordine degli assi)
  const BASE = {
    manzo: [8, 2, 5, 5, 3, 2, 1, 3, 1],
    maiale: [7, 6, 4, 4, 5, 2, 2, 4, 1],
    pollo: [7, 4, 4, 3, 3, 5, 4, 3, 0.5],
    agnello: [7, 1.5, 3, 4, 2, 6, 4, 5, 1]
  };
  // Carattere proprio della carne, per animale (0-10): umami, ferroso, selvatico, dolcezza di base
  const CARNE_BASE = { manzo: { uma: 7, fer: 5, sel: 1, dol: 3 }, maiale: { uma: 5, fer: 2, sel: 1, dol: 5 }, pollo: { uma: 4, fer: 1, sel: 0.5, dol: 3 }, agnello: { uma: 6, fer: 4, sel: 6, dol: 3 } };
  // Collagene e tessuto connettivo per taglio (0-10): alto = taglio da cottura lunga
  const COLLAGENE = { brisket: 8, beef_ribs: 8, chuck: 8, guancia: 10, picanha: 3, costata: 2, tri_tip: 3, bavetta: 4, flank: 4, diaframma: 4, asado_tira: 6, filetto_manzo: 1, hamburger: 2, spare_ribs: 7, baby_back: 5, pulled_pork: 8, pancia: 6, porchetta_t: 6, lonza: 1, filetto_maiale: 1, braciola: 2, ali: 5, cosce: 4, petto: 1, pollo_intero: 3, tacchino: 1, costolette_agnello: 2, cosciotto: 4, spalla_agnello: 8, spiedini_agnello: 3 };
  const COTTURE = { ls: 'Low & slow', hf: 'Hot & fast' };

  // Taglio: [id, nome, animale, grasso 1-5, intensità 1-5, cotture (la prima è la più usata), sale g/kg, correzioni al profilo, nota]
  const T = [
    ['brisket', 'Brisket (punta di petto)', 'manzo', 5, 5, ['ls', 'hf'], 10, { pic: 1.5, aff: 1 }, 'Cottura lunga: regge pepe grosso e crosta spessa.'],
    ['beef_ribs', 'Beef ribs', 'manzo', 5, 5, ['ls', 'hf'], 10, { pic: 1.5, uma: 1 }, 'Molto grasso e sapore pieno: serve un rub deciso.'],
    ['chuck', 'Reale / chuck roast', 'manzo', 4, 5, ['ls', 'hf'], 10, { pic: 1, uma: 1 }, 'Da pulled beef: accetta anche un po\' di dolce.'],
    ['guancia', 'Guancia di manzo', 'manzo', 5, 5, ['ls', 'hf'], 10, { ter: 1, uma: 1 }, 'Gelatinosa: stanno bene spezie calde.'],
    ['picanha', 'Picanha', 'manzo', 4, 4, ['hf', 'ls'], 9, { dol: -1.5, ter: -1.5, erb: -1, pic: -1 }, 'Tradizione: quasi solo sale grosso.'],
    ['costata', 'Costata / ribeye', 'manzo', 5, 4, ['hf', 'ls'], 9, { dol: -1.5, ter: -1 }, 'Niente zucchero a fiamma viva.'],
    ['tri_tip', 'Tri-tip (spinacino)', 'manzo', 3, 4, ['hf', 'ls'], 9, { erb: 1 }, 'Santa Maria: sale, pepe, aglio.'],
    ['bavetta', 'Bavetta', 'manzo', 3, 4, ['hf', 'ls'], 8, { agr: 2, erb: 4, dol: -1 }, 'Fibra lunga, cottura veloce: erbe e acidità.'],
    ['flank', 'Flank steak (pancia)', 'manzo', 2, 4, ['hf', 'ls'], 8, { agr: 2, ter: 1.5, pic: 0.5 }, 'Magra: cumino, lime e peperoncino.'],
    ['diaframma', 'Diaframma (skirt / entraña)', 'manzo', 4, 5, ['hf', 'ls'], 8, { ter: 1.5, agr: 1.5, erb: 1.5 }, 'Sapore forte, da fajitas o chimichurri.'],
    ['asado_tira', 'Asado de tira', 'manzo', 4, 4, ['hf', 'ls'], 9, { erb: 4, agr: 1, dol: -1.5 }, 'Alla argentina: sale ed erbe.'],
    ['filetto_manzo', 'Filetto di manzo', 'manzo', 1, 2, ['hf', 'ls'], 7, { pic: -1, erb: 1, aff: -1 }, 'Delicato: un rub aggressivo lo copre.'],
    ['hamburger', 'Hamburger', 'manzo', 4, 3, ['hf', 'ls'], 8, { uma: 1.5 }, 'Umami e pepe, poco altro.'],
    ['spare_ribs', 'Costine (spare ribs / St. Louis)', 'maiale', 4, 3, ['ls', 'hf'], 9, { dol: 1 }, 'Il dolce caramella bene a bassa temperatura.'],
    ['baby_back', 'Baby back ribs', 'maiale', 3, 3, ['ls', 'hf'], 9, { dol: 1 }, 'Più magre delle spare: non esagerare col sale.'],
    ['pulled_pork', 'Pulled pork (coppa / spalla)', 'maiale', 5, 3, ['ls', 'hf'], 10, { dol: 1, agr: 0.5 }, 'Tanta massa: il rub resta in superficie, caricalo.'],
    ['pancia', 'Pancia di maiale', 'maiale', 5, 3, ['ls', 'hf'], 10, { pic: 1, agr: 1 }, 'Molto grassa: piccante e acidità la alleggeriscono.'],
    ['porchetta_t', 'Porchetta / pancetta arrotolata', 'maiale', 5, 3, ['ls', 'hf'], 11, { erb: 6, dol: -5, aff: -4, ter: 2 }, 'Erbe e finocchio, niente zucchero.'],
    ['lonza', 'Lonza / arista', 'maiale', 1, 2, ['hf', 'ls'], 8, { erb: 2, dol: -1 }, 'Magra e delicata: erbe.'],
    ['filetto_maiale', 'Filetto di maiale', 'maiale', 1, 2, ['hf', 'ls'], 7, { erb: 1.5, agr: 1 }, 'Cuoce in fretta, attenzione allo zucchero.'],
    ['braciola', 'Braciola / costoletta di maiale', 'maiale', 3, 3, ['hf', 'ls'], 8, { erb: 1, dol: -1.5 }, 'Griglia diretta: zucchero al minimo.'],
    ['ali', 'Ali di pollo', 'pollo', 4, 2, ['hf', 'ls'], 9, { pic: 1.5, dol: 0.5 }, 'Pelle grassa: regge piccante e dolce.'],
    ['cosce', 'Cosce e sovracosce', 'pollo', 3, 3, ['hf', 'ls'], 9, { aff: 0.5, pic: 1.5, ter: 1.5, dol: 1 }, 'Il taglio di pollo più tollerante.'],
    ['petto', 'Petto di pollo', 'pollo', 1, 1, ['hf', 'ls'], 7, { erb: 1, agr: 1, pic: -1 }, 'Molto delicato: dosi basse.'],
    ['pollo_intero', 'Pollo intero', 'pollo', 3, 2, ['hf', 'ls'], 9, { erb: 1 }, 'Indiretta: un po\' di zucchero aiuta la pelle.'],
    ['tacchino', 'Petto di tacchino', 'pollo', 1, 2, ['ls', 'hf'], 9, { erb: 1, dol: 0.5 }, 'Magro: aiuta una salatura più lunga.'],
    ['costolette_agnello', 'Costolette di agnello', 'agnello', 4, 4, ['hf', 'ls'], 8, {}, 'Erbe, aglio, limone.'],
    ['cosciotto', 'Cosciotto di agnello', 'agnello', 3, 4, ['ls', 'hf'], 9, { erb: 1 }, 'Rosmarino e aglio, o spezie mediorientali.'],
    ['spalla_agnello', 'Spalla di agnello', 'agnello', 5, 5, ['ls', 'hf'], 10, { ter: 1.5, pic: 0.5 }, 'Cottura lunga: cumino e spezie calde.'],
    ['spiedini_agnello', 'Arrosticini / spiedini di agnello', 'agnello', 4, 4, ['hf', 'ls'], 8, { ter: 1, dol: -1 }, 'Fiamma viva: niente zucchero.']
  ];

  const toIng = a => Object.assign({ id: a[0], nome: a[1], cat: a[2], v: a[3], pot: a[4], c: a[5], na: 0, z: 0, al: [] }, a[6] || {});
  G.SGDATA = {
    AXES, BASE, COTTURE, CARNE_BASE, COLLAGENE,
    ING: I.map(toIng),
    STILI: S.map(a => ({ id: a[0], nome: a[1], area: a[2], desc: a[3], ric: a[4] })),
    COMM: C.map(a => ({ id: a[0], nome: a[1], marca: a[2], conf: a[3], fonte: a[4], nota: a[5], ric: a[6] })),
    TAGLI: T.map(a => ({ id: a[0], nome: a[1], animale: a[2], grasso: a[3], intens: a[4], cotture: a[5], sale: a[6], d: a[7], nota: a[8] }))
  };
})(typeof window !== 'undefined' ? window : globalThis);
