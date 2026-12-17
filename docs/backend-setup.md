# Backend MemoryKeeper

Questa guida descrive l'avvio locale del nuovo backend. Non sono inclusi account cloud né credenziali reali.

Il backend richiede Node.js 20 o più recente; il frontend continua a supportare Node.js 18 o più recente.

## Database locale

1. Copia `.env.example` in `.env` e imposta una password locale.
2. Avvia PostgreSQL con Docker Compose:

   ```bash
   docker compose up -d db
   ```

3. Copia `server/.env.example` in `server/.env` e inserisci la stessa password nella `DATABASE_URL`.
4. Genera un segreto casuale per `SESSION_SECRET` (almeno 32 caratteri).
5. Applica le migrazioni:

   ```bash
   npm --prefix server run db:migrate
   ```

Le migrazioni sono versionate e registrate in `schema_migrations`. Non vengono eseguite automaticamente all'avvio del server. Non usare `docker compose down -v` se vuoi conservare il database locale.

Il database di test separato viene creato come `memorykeeper_test` all'inizializzazione del volume Docker. Se il volume esisteva già, crealo una volta con:

```bash
docker compose exec db createdb --owner=memorykeeper memorykeeper_test
```

## Avvio e controlli

```bash
npm --prefix server install
npm --prefix server run dev
```

Il controllo di stato è disponibile su `http://localhost:3001/api/health`.
L'API richiede PostgreSQL e una configurazione valida. L'avvio non crea utenti o contenuti dimostrativi.

## Collegare il frontend

Per continuare a usare la demo locale, lascia `VITE_MEMORYKEEPER_MODE=demo` nel file `.env` principale.
Per usare gli account e i dati salvati dal backend, imposta:

```env
VITE_MEMORYKEEPER_MODE=api
VITE_API_BASE_URL=http://localhost:3001/api
```

Riavvia Vite dopo aver cambiato queste variabili. In modalità account, le pagine private richiedono l'accesso; le richieste usano cookie di sessione e il backend configurato. La sezione **Impostazioni** permette di importare una volta i dati demo salvati nel browser. L'importazione non cancella la copia locale. Le immagini e i collegamenti agli screenshot non vengono trasferiti.

## Test d'integrazione

Per eseguire i test, `MEMORYKEEPER_TEST_DATABASE_URL` deve puntare a `memorykeeper_test`. Prima di migrare, imposta temporaneamente `DATABASE_URL` in `server/.env` sullo stesso database di test; la migrazione segue `DATABASE_URL` e non usa automaticamente la variabile dei test. Poi esegui:

```bash
npm --prefix server run db:migrate
npm --prefix server run test:integration
```

Ripristina `DATABASE_URL` in `server/.env` al database di sviluppo prima di riavviare il backend.

## Configurazione

`server/.env.example` elenca le variabili del backend. In produzione, imposta `DATABASE_URL` e `SESSION_SECRET` nella configurazione protetta del servizio. Usa TLS con verifica del certificato per PostgreSQL. `CORS_ORIGIN` deve contenere solo gli indirizzi del frontend autorizzati.
