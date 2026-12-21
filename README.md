# MemoryKeeper — Archivio Personale della Memoria Videoludica

> "Il diario si adatta al giocatore, non il giocatore al diario."

MemoryKeeper è uno spazio personale per conservare i ricordi delle proprie esperienze videoludiche.

Non è soltanto una lista di videogiochi: permette di ricordare dove ci si era fermati, cosa è successo durante una partita, quali obiettivi erano stati raggiunti e quali esperienze si vogliono condividere con altri giocatori.

Il progetto è stato sviluppato come applicazione web completa, collegato a un database PostgreSQL reale e pubblicato online.

## Indice

- [Perché esiste MemoryKeeper](#perché-esiste-memorykeeper)
- [Cosa si può fare](#cosa-si-può-fare)
- [Tecnologie utilizzate](#tecnologie-utilizzate)
- [Come comunicano le parti](#come-comunicano-le-parti)
- [Applicazione online](#applicazione-online)
- [Database e conservazione dei dati](#database-e-conservazione-dei-dati)
- [Avvio sul proprio computer](#avvio-sul-proprio-computer)
- [Comandi principali](#comandi-principali)
- [Test effettuati](#test-effettuati)
- [Design e identità visiva](#design-e-identità-visiva)
- [Funzionalità future](#funzionalità-future)
- [Protezione delle informazioni](#protezione-delle-informazioni)

## Perché esiste MemoryKeeper

Le esperienze dei videogiochi sono spesso conservate in molti posti diversi:

- screenshot sparsi;
- appunti su telefono o computer;
- ricordi personali;
- informazioni salvate su piattaforme differenti.

Quando passano settimane o mesi, può diventare difficile ricordare dove si era fermata una partita, quale personaggio si stava seguendo o quale obiettivo si voleva raggiungere.

MemoryKeeper raccoglie queste informazioni in un unico archivio personale. Ogni giocatore può organizzare i propri giochi, scrivere ricordi, registrare diversi percorsi di gioco e ritrovare rapidamente il punto in cui vuole riprendere.

## Cosa si può fare

### Libreria personale

Ogni utente può aggiungere i videogiochi che possiede e consultarli in un'unica libreria.

I giochi possono essere organizzati in questi stati:

- Da iniziare;
- In corso;
- Completato;
- In pausa;
- Abbandonato.

La libreria permette inoltre di cercare i titoli e cambiare il modo in cui vengono mostrati.

### Scheda del videogioco

Ogni titolo ha una pagina dedicata. Dalla scheda è possibile consultare:

- informazioni sul gioco;
- stato nella libreria;
- partite salvate;
- progressi;
- punto di ripresa;
- obiettivi;
- note del diario;
- attività e ricordi associati.

### Partite multiple

Lo stesso videogioco può avere più partite separate.

Per esempio, un giocatore può conservare una prima partita esplorativa e una seconda partita basata su un personaggio diverso. Ogni partita mantiene il proprio diario, i propri progressi e il proprio punto di ripresa.

### Diario personale

Il giocatore può scrivere liberamente:

- note;
- ricordi;
- eventi importanti;
- promemoria;
- informazioni utili da conservare;
- descrizioni o riferimenti a screenshot, quando la relativa funzione è configurata.

Le note possono essere private o condivise secondo i permessi disponibili.

### Punto di ripresa

In ogni partita è possibile salvare un promemoria con la risposta alla domanda: “Dove mi ero fermato?”

Questa funzione evita di dover rileggere intere guide o ricostruire da soli il percorso compiuto prima di riprendere il gioco.

### Community e condivisione

Gli utenti autenticati possono:

- leggere note e commenti condivisi;
- aggiungere commenti sui videogiochi;
- condividere contenuti in base alla visibilità disponibile;
- mostrare il proprio nickname come autore dei contenuti;
- cercare altri giocatori ed inviare richieste di amicizia.

Le informazioni personali e la libreria privata non vengono condivise automaticamente con gli altri utenti.

### Sistema anti-spoiler

Un utente può contrassegnare un commento come spoiler.

Il contenuto viene nascosto all'inizio e il destinatario può decidere se mostrarlo. Dopo la lettura, può nasconderlo di nuovo.

Per esempio, un giocatore può condividere un suggerimento sul boss finale senza rivelarlo subito a chi non ha ancora raggiunto quella parte del gioco.

### Account e privacy

Ogni utente dispone di un account personale e di una libreria separata dagli altri account.

Il sistema distingue tra contenuti privati, condivisi con amici e pubblici secondo i permessi definiti dall'applicazione. Le attività che modificano dati protetti richiedono una sessione autenticata.

## Tecnologie utilizzate

| Tecnologia | A cosa serve |
| --- | --- |
| React | Permette di costruire le schermate dell'applicazione. |
| TypeScript | Aiuta a organizzare il codice e a individuare alcuni errori prima dell'esecuzione. |
| Vite | Avvia il frontend in sviluppo e prepara i file per la pubblicazione. |
| Tailwind CSS | Fornisce componenti grafici e strumenti per realizzare l'aspetto responsive. |
| Node.js | Permette al server dell'applicazione di essere eseguito. |
| Express | Riceve le richieste del frontend e gestisce le funzioni del backend. |
| PostgreSQL | Conserva account, videogiochi, partite e ricordi in tabelle organizzate. |
| Supabase | Ospita il database PostgreSQL online. |
| Render | Ospita il frontend e il backend pubblicati. |

## Come comunicano le parti

MemoryKeeper è composto da tre parti principali:

1. **Frontend:** è l'interfaccia che il giocatore vede nel browser.
2. **Backend:** controlla l'accesso, riceve le richieste e verifica i dati.
3. **Database PostgreSQL:** conserva le informazioni in modo permanente.

```mermaid
flowchart LR
    A[Giocatore] --> B[MemoryKeeper Frontend]
    B --> C[Backend Express]
    C --> D[Database PostgreSQL]
```

Quando un giocatore aggiunge un videogioco o scrive una nota, il frontend invia una richiesta al backend. Il backend controlla la sessione e salva o modifica i dati nel database. Al successivo accesso, l'applicazione recupera le informazioni aggiornate.

## Applicazione online

**Applicazione:**
[https://memorykeeper-app.onrender.com](https://memorykeeper-app.onrender.com)

**Backend:**
[https://memorykeeper-api-pwyn.onrender.com](https://memorykeeper-api-pwyn.onrender.com)

**Controllo dello stato del backend:**
[https://memorykeeper-api-pwyn.onrender.com/api/health](https://memorykeeper-api-pwyn.onrender.com/api/health)

Il frontend e il backend sono ospitati su Render. Il database PostgreSQL online è ospitato su Supabase. Gli utenti possono quindi usare l'applicazione da computer e reti differenti, senza dover conservare i dati sul proprio computer.

## Database e conservazione dei dati

PostgreSQL è un tipo di database che conserva le informazioni in tabelle organizzate e collegate tra loro.

Il progetto conserva soprattutto:

- utenti;
- videogiochi;
- librerie personali;
- partite;
- sessioni di gioco;
- note del diario;
- screenshot e riferimenti agli screenshot;
- commenti e note condivise;
- richieste e relazioni tra giocatori;
- eventi delle attività;
- sessioni di autenticazione;
- risultati dell'importazione dei dati locali.

Il progetto usa:

- un database locale per lo sviluppo;
- un database locale separato chiamato `memorykeeper_test` per i test;
- un database PostgreSQL online su Supabase per l'applicazione pubblicata.

Questa separazione permette di verificare il funzionamento senza alterare i dati presenti online.

Attualmente sono disponibili quattro migrazioni SQL e il sistema usa la tabella `schema_migrations` per registrare quali migrazioni sono state applicate. Nell'ambiente creato sono presenti 13 tabelle, inclusa questa tabella tecnica.

## Avvio sul proprio computer

### Requisiti

- Node.js 20 o superiore;
- npm;
- Docker Desktop;
- Docker Compose;
- un browser moderno.

### Passaggi

1. **Scaricare il repository**

   Scarica o clona il progetto, poi apri un terminale nella cartella principale.

2. **Installare le dipendenze del frontend**

   ```bash
   npm install
   ```

3. **Preparare i file di configurazione**

   Copia i file dimostrativi:

   ```bash
   copy .env.example .env
   copy server\.env.example server\.env
   ```

   Su macOS o Linux, usa `cp` invece di `copy`.

   Imposta valori locali nelle copie appena create, compresa una password PostgreSQL coerente tra Docker e `DATABASE_URL`, e un `SESSION_SECRET` casuale di almeno 32 caratteri. I file `.env` devono restare sul computer e non essere pubblicati.

   Per usare il database locale in modalità account, modifica la configurazione principale del frontend con valori simili a:

   ```env
   VITE_MEMORYKEEPER_MODE=api
   VITE_API_BASE_URL=http://localhost:3001/api
   ```

4. **Avviare PostgreSQL locale**

   ```bash
   docker compose up -d db
   ```

   Docker avvia il database PostgreSQL definito nel file `docker-compose.yml`.

5. **Installare le dipendenze del backend**

   ```bash
   npm run server:install
   ```

6. **Applicare le migrazioni locali**

   ```bash
   npm run db:migrate
   ```

   Questo comando crea o aggiorna le tabelle del database locale. Non cancellare il volume Docker se si vogliono conservare i dati.

7. **Avviare il backend**

   ```bash
   npm run server:dev
   ```

   Il backend viene normalmente avviato su `http://localhost:3001`. Lo stato del server può essere verificato su `http://localhost:3001/api/health`.

8. **Avviare il frontend**

   In un secondo terminale:

   ```bash
   npm run dev
   ```

   Apri l'indirizzo indicato da Vite, normalmente `http://localhost:5173`.

Per avviare soltanto la demo locale, basta lasciare `VITE_MEMORYKEEPER_MODE=demo` nel file `.env` principale e avviare il frontend con `npm run dev`. In questo caso i dati vengono conservati nel browser.

## Comandi principali

| Comando | Funzione |
| --- | --- |
| `npm run dev` | Avvia il frontend in modalità sviluppo. |
| `npm run build` | Controlla il frontend e crea i file pubblicabili. |
| `npm run build:all` | Compila frontend e backend. |
| `npm run typecheck` | Controlla il codice TypeScript del frontend. |
| `npm run preview` | Mostra localmente la versione compilata del frontend. |
| `npm test` | Avvia i test del frontend. |
| `npm run server:dev` | Avvia il backend in modalità sviluppo. |
| `npm run server:typecheck` | Controlla il codice TypeScript del backend. |
| `npm run server:test` | Avvia i test del backend. |
| `npm run server:test:integration` | Avvia i test d'integrazione sul database locale di test. |
| `npm run db:migrate` | Applica le migrazioni al database locale principale. |

Nel server sono disponibili anche:

```bash
npm --prefix server run db:migrate:test
npm --prefix server run db:migrate:supabase
```

Il comando di migrazione del database di test usa esclusivamente `memorykeeper_test`. Il comando Supabase richiede una configurazione remota già autorizzata e non deve essere usato per operazioni locali.

## Test effettuati

Durante lo sviluppo sono stati verificati automaticamente:

- registrazione e login degli utenti;
- creazione e gestione delle sessioni;
- protezione degli endpoint autenticati;
- salvataggio dei videogiochi;
- recupero dei dati dopo il ricaricamento;
- modifiche alle partite;
- salvataggio delle note nel diario;
- gestione delle visibilità private e condivise;
- conservazione dei commenti;
- riconoscimento e gestione degli spoiler;
- separazione dei dati tra account differenti;
- condivisione e permessi delle note tra giocatori;
- test dei middleware CSRF;
- test della configurazione e delle migrazioni di Supabase;
- controlli frontend su tema, colori e contenuti della community.

Le verifiche automatiche più recenti del repository hanno superato:

- 19 test del frontend;
- 18 test del backend, inclusi i test d'integrazione;
- i controlli TypeScript del frontend e del backend;
- la build del frontend e del backend.

Oltre ai test automatici, sono stati eseguiti controlli manuali sul frontend pubblicato e sul collegamento alle API. L'applicazione può essere verificata aprendo il sito online e usando il controllo dello stato del backend.

I test d'integrazione usano il database locale separato `memorykeeper_test`, non il database principale né il database Supabase pubblicato.

## Design e identità visiva

MemoryKeeper utilizza un'estetica ispirata a un archivio personale e a un diario. La grafica combina elementi editoriali, colori caldi e superfici scure o chiare.

L'applicazione offre:

- tema chiaro;
- tema scuro;
- tema adattivo;
- personalizzazione dei colori a partire da un'immagine;
- palette coerenti con i singoli videogiochi.

Il tema adattivo analizza i colori di un'immagine scelta dall'utente e propone una personalizzazione dell'interfaccia. È presente nel codice frontend e può essere utilizzato nelle impostazioni.

## Funzionalità future

Queste possibilità sono sviluppi previsti, non devono essere considerate già disponibili:

- collegamento diretto con Steam e altre piattaforme;
- sincronizzazione automatica dei progressi di gioco;
- riconoscimento automatico delle attività;
- ricerca più intelligente nei ricordi;
- riconoscimento dei contenuti presenti negli screenshot;
- protezione degli spoiler basata sui progressi del destinatario;
- ulteriori modalità di condivisione tra giocatori.

Per la memoria e i dati personali, le funzioni realizzate e verificabili restano quelle descritte nelle sezioni precedenti.

## Protezione delle informazioni

- Non pubblicare password.
- Non pubblicare file `.env`.
- Non pubblicare chiavi API, segreti o token di sessione.
- Non inserire stringhe di connessione reali nel README.
- Non pubblicare screenshot che contengano credenziali o dati personali.

I file `.env.example` contengono esclusivamente valori dimostrativi. Conservare i file `.env` reali fuori da Git e condividerli solo attraverso metodi protetti.
