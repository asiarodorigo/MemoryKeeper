# MemoryKeeper

MemoryKeeper è un'applicazione per raccogliere i ricordi delle proprie esperienze con i videogiochi.

Permette di salvare:

- i giochi della propria libreria;
- le diverse partite o avventure iniziate nello stesso gioco;
- il punto in cui ci si è fermati;
- note, immagini, obiettivi e promemoria;
- momenti importanti da rileggere più avanti.

MemoryKeeper può funzionare in due modi:

- **Demo:** usa dati di esempio salvati nel browser. Non richiede un database.
- **Account:** usa un server Node.js e un database PostgreSQL per registrazione, accesso e archivio personale.

Il frontend è realizzato con React, TypeScript e Vite. Il backend usa Express e PostgreSQL.

## Obiettivo del progetto

MemoryKeeper vuole offrire ai videogiocatori un posto semplice dove raccogliere i ricordi delle proprie partite. Puoi organizzare le informazioni e ritrovarle facilmente quando vuoi riprendere un gioco.

## Il problema

I progressi, le immagini e gli appunti di un gioco spesso finiscono in posti diversi. Dopo una pausa, può essere difficile ricordare a che punto si era arrivati, cosa si stava facendo e quale obiettivo si voleva raggiungere.

## La soluzione

MemoryKeeper raccoglie in un unico posto la libreria dei giochi, le partite e un diario personale. Puoi aggiungere note, immagini, obiettivi e promemoria, e cercare le informazioni che ti aiutano a ricordare le tue avventure e a riprendere da dove avevi lasciato.

## Cosa si può fare

### Libreria dei giochi

Nella libreria puoi:

- cercare un gioco;
- filtrare i giochi in base allo stato;
- aggiungere un titolo alla raccolta;
- scegliere la visualizzazione a copertine o quella editoriale;
- aprire la scheda di un gioco.

Ogni gioco può avere più partite. Per esempio, è possibile salvare due avventure diverse dello stesso titolo e passare dall'una all'altra.

### Scheda gioco

Nella scheda di un gioco trovi:

- il nome e la copertina;
- la partita selezionata;
- la nota “Dove mi ero fermato”;
- un obiettivo e un promemoria;
- note ed immagini organizzate in ordine cronologico;
- la cronologia delle attività;
- i commenti della community.

I commenti possono essere contrassegnati come spoiler. Il contenuto resta nascosto finché l'utente decide di mostrarlo.

### Diario e attività

- **Diario:** raccoglie tutte le note e gli appunti delle varie partite.
- **Attività:** mostra gli ultimi eventi, sessioni, note e altre informazioni aggiunte.

### Profilo e impostazioni

Le impostazioni permettono di:

- cambiare lingua tra italiano e inglese;
- scegliere il tema chiaro o scuro;
- personalizzare i colori usando un'immagine;
- modificare come viene mostrata la libreria;
- ripristinare i dati di esempio in modalità demo;
- importare nell'account i dati demo salvati nel browser.

## Come aprire il progetto

### Requisiti

- Node.js 18 o più recente per il sito;
- Node.js 20 o più recente per il server;
- npm 9 o più recente;
- Docker e Docker Compose per il database locale;
- un browser moderno, come Chrome, Edge, Firefox o Safari.

Per provare la demo non servono Docker o un database.

### Avviare la demo

1. Scarica o clona il progetto.
2. Apri il terminale nella cartella che contiene `package.json`.
3. Installa le dipendenze:

```bash
npm install
```

4. Avvia il sito:

```bash
npm run dev
```

5. Apri nel browser l'indirizzo mostrato da Vite, normalmente:

```text
http://localhost:5173
```

Quando modifichi i file del progetto durante lo sviluppo, la pagina si aggiorna automaticamente.

### Avviare il sito con account e database

1. Copia `.env.example` in `.env` e imposta una password locale per PostgreSQL.
2. Copia `server/.env.example` in `server/.env`. Aggiorna `DATABASE_URL` con la stessa password e imposta `SESSION_SECRET` usando una stringa casuale di almeno 32 caratteri.
3. Installa le dipendenze del sito e del server:

   ```bash
   npm install
   npm run server:install
   ```

4. Avvia il database:

   ```bash
   docker compose up -d db
   ```

5. Crea le tabelle:

   ```bash
   npm run db:migrate
   ```

6. In `.env`, imposta `VITE_MEMORYKEEPER_MODE=api` e `VITE_API_BASE_URL=http://localhost:3001/api`.
7. Avvia il server in un terminale:

   ```bash
   npm run server:dev
   ```

8. Avvia il sito in un secondo terminale:

   ```bash
   npm run dev
   ```

Apri l'indirizzo mostrato da Vite, di solito `http://localhost:5173`. Riavvia Vite dopo aver cambiato le variabili `VITE_`.

Per i dettagli sul database, le migrazioni e i test d'integrazione, consulta [docs/backend-setup.md](docs/backend-setup.md).

### Visual Studio Code

1. Apri la cartella del progetto in VS Code.
2. Apri il terminale con Ctrl+` oppure Ctrl+Shift+`.
3. Segui i passaggi per la modalità demo o per la modalità account.
4. Clicca l'indirizzo mostrato nel terminale.

## Comandi disponibili

| Comando | Servizio |
| --- | --- |
| `npm run dev` | Avvia il sito in modalità sviluppo |
| `npm run build` | Controlla il codice e crea la versione pronta per la pubblicazione |
| `npm run build:all` | Crea le versioni pronte del sito e del server |
| `npm run typecheck` | Controlla gli errori nei tipi TypeScript |
| `npm run preview` | Mostra sul computer la versione pubblicata |
| `npm test` | Avvia i test automatici una volta |
| `npm run test:watch` | Avvia i test e li aggiorna quando cambia il codice |
| `npm run server:test` | Avvia i test del server |
| `npm run server:test:integration` | Verifica le API con un database di test configurato |
| `npm run db:migrate` | Crea o aggiorna le tabelle del database |

## Struttura principale

```text
MemoryKeeper/
├── src/
│   ├── components/       # Parti riutilizzabili dell'interfaccia
│   ├── data/             # Giochi, note e contenuti dimostrativi
│   ├── hooks/            # Stato condiviso e gestione della navigazione
│   ├── i18n/             # Testi italiano e inglese
│   ├── pages/            # Pagine principali del sito
│   ├── services/         # Salvataggio locale e collegamento alle API
│   ├── utils/            # Funzioni per i colori e il tema
│   ├── App.tsx           # Collegamento tra pagine e stato
│   └── index.css         # Aspetto generale e temi
├── server/               # API, autenticazione e accesso al database
├── database/             # Script iniziali per PostgreSQL
├── docs/                 # Istruzioni e documenti del progetto
├── docker-compose.yml    # Database locale per Docker
├── index.html
├── package.json
├── MemoryKeeper.docx
└── progetto-09-libero.pdf
```

## Come funziona

Il codice usa queste parti principali:

- **Pagine:** mostrano il contenuto, come la libreria, il diario e le impostazioni.
- **Componenti:** piccoli elementi riutilizzabili, come pulsanti, icone e finestre.
- **Stato condiviso:** conserva dati come la lingua, il tema e la partita selezionata.
- **Modalità demo:** legge e modifica i dati nel `localStorage` del browser.
- **Modalità account:** invia i dati al server, che li salva in PostgreSQL.
- **Contenuti demo:** forniscono giochi, note e commenti già pronti da utilizzare.

La navigazione usa l'indirizzo dopo `#`, per esempio `#/library` e `#/diary`.

## Dove sono salvati i dati

In modalità demo i dati sono salvati nel browser, nella chiave:

```text
memorykeeper_archive_db_v1
```

Puoi cancellare questa chiave dagli strumenti per sviluppatori del browser per riportare la demo alle impostazioni iniziali. In modalità account, i dati dell'archivio sono salvati nel database PostgreSQL.

Nella modalità demo, il pulsante **“Ripristina dati demo”** ricrea i dati di esempio. In modalità account, **Impostazioni** permette di importare una volta i dati locali: l'importazione non cancella la copia nel browser.

## Tema e colori

MemoryKeeper offre due temi:

- **Pergamena:** chiaro e caldo;
- **Scuro:** colori scuri per usare l'app con meno luce.

È anche possibile scegliere un'immagine. L'app analizza i colori principali dell'immagine e li usa per personalizzare la pagina.

La personalizzazione può essere applicata:

- a tutta l'app; oppure
- soltanto alle pagine interne.

Ogni gioco può anche conservare una palette propria nella propria scheda.

## Lingue

È possibile passare dall'italiano all'inglese dall'interfaccia.

I testi scritti dall'utente non vengono tradotti automaticamente. Restano nella lingua in cui sono stati inseriti.

## Test

I test controllano soprattutto:

- la personalizzazione dei colori;
- i colori di sfondo e di testo;
- la gestione degli spoiler;
- i dati e le traduzioni dei commenti.

Per eseguirli:

```bash
npm test
```

Per eseguire anche i test del server:

```bash
npm run server:test
```

I test d'integrazione richiedono un database separato. Consulta [docs/backend-setup.md](docs/backend-setup.md) prima di eseguirli.

## Note importanti

- In modalità demo, accesso e registrazione sono simulati e i dati restano nel browser.
- In modalità account, le credenziali sono gestite dal server e le sessioni usano cookie protetti.
- L'importazione dei dati locali è disponibile una sola volta per account e non cancella la copia nel browser.
- In modalità account, il caricamento di screenshot personali non è ancora disponibile. Le immagini e i collegamenti agli screenshot non vengono trasferiti durante l'importazione.
- Non inserire password o credenziali reali nei file `.env.example`. I file `.env` non vanno condivisi o caricati su Git.
- Il backend può funzionare in locale senza credenziali cloud. Le funzioni di archiviazione immagini richiedono un servizio Storage configurato.

## Documenti del progetto

- `MemoryKeeper.docx`: documento descrittivo del progetto.
- `progetto-09-libero.pdf`: consegna o brief iniziale.
- `docs/superpowers/specs/`: specifiche delle principali funzionalità.
- `docs/superpowers/plans/`: piani di sviluppo.
- `docs/backend-setup.md`: istruzioni per avviare e verificare il backend.
