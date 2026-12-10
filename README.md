# Calcio e Transitività · il sito

Sito della casella 10 dell'Avvento 2026. Basta aprire `index.html` nel browser: niente
server, niente installazioni, funziona anche offline (si può pubblicare così com'è su
GitHub Pages).

```
index.html     pagina
style.css      grafica (colori dell'articolo)
js/dati.js     50 stagioni: Serie A, Premier League, La Liga, Bundesliga, Ligue 1,
               2016-17 ... 2025-26 (generato da codice/esporta_sito.py)
js/grafo.js    grafi, cicli, ciclo hamiltoniano, campionati sintetici
               (stesse definizioni di codice/grafo.py e codice/hamilton.py)
js/app.js      interfaccia
```

## Che cosa si vede
- **Campionati veri**: scegli campionato e stagione, poi scorri il tempo (cursore, ▶,
  ±1 giornata, frecce ← → della tastiera, barra spaziatrice). La **matrice** (riga batte
  colonna) e il **grafo** si riempiono partita dopo partita.
- **Frecce forti** (solo vittorie) o **deboli** (vittorie e pareggi: “A non perde con B”).
  Un *assurdo* è un ciclo di frecce forti, oppure un ciclo di frecce deboli con almeno
  una vittoria dentro: se “battere” fosse transitivo darebbe A > A.
- **Ciclo mostrato**: il primo assurdo della stagione, oppure il primo **giro completo**
  (un ciclo che passa da tutte le squadre). Cliccando una squadra (nel grafo, nella matrice
  o in classifica) si cerca il ciclo assurdo più corto che passa da lei.
- Scorciatoie: primo assurdo debole/forte, primo triangolo, giro completo debole/forte.
- **A che punto siamo**: riempimento della matrice, numero di 3-cicli contro quelli attesi
  se tutte le squadre fossero uguali, vittorie “all'insù” rispetto alla classifica finale,
  squadre ancora imbattute o senza vittorie (finché ce n'è una, il giro completo forte è
  impossibile).
- **Campionato sintetico**: n squadre (con nomi di matematici: Algebristi, Topologi,
  Probabilisti, …) con vettori (v, x, p) di probabilità, disuguaglianza s, pareggio x,
  regola della partita (*accordo* o *media*), un nuovo campionato a ogni clic; tabella
  delle forze e calcolatore di una partita. Con **Come la stagione** si scelgono n, s e x
  stimati su una stagione vera (codice/exp2_calibrazione.py) e si genera una sua copia
  sintetica. Con s = 0 (squadre uguali) compaiono i valori attesi esatti dei 3-cicli.
- Nella scheda dei campionati veri, sotto *Che cosa guardare*, c'è anche la disuguaglianza
  s stimata per la stagione scelta, con il suo intervallo.

Classifica calcolata dai soli risultati (punti, differenza reti, gol fatti; senza
penalizzazioni); la Ligue 1 2019-20, interrotta, è ordinata per punti a partita.
Risultati: [openfootball](https://github.com/openfootball/football.json), dominio pubblico.
