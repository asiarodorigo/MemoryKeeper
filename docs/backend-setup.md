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

`MEMORYKEEPER_TEST_DATABASE_URL` deve puntare al database locale `memorykeeper_test`. Le migrazioni e i test d'integrazione usano esclusivamente questa variabile, rifiutano host non locali e verificano il nome del database dopo la connessione. Non configurare questa variabile sul database remoto. Esegui:

```bash
npm --prefix server run db:migrate:test
npm --prefix server run test:integration
```

`npm test` applica prima le migrazioni al solo database di test e poi esegue l'intera suite.

## Migrazioni Supabase

Per preparare soltanto lo schema del database Supabase, configura `SUPABASE_DATABASE_URL` nel file locale ignorato da Git `server/.env`. Usa l'URI del **Session Pooler**: host sotto `pooler.supabase.com`, porta `5432`, database `postgres` e utente `postgres.<project-ref>`. Codifica i caratteri speciali della password secondo la sintassi URL. Non usare `SUPABASE_URL` o `SUPABASE_SERVICE_ROLE_KEY`: sono credenziali/API Supabase distinte.

Il comando dedicato verifica destinazione e schema, usa TLS con verifica del certificato e rifiuta un `public` inatteso. Non usa `DATABASE_URL` come fallback e non trasferisce dati applicativi. In locale, `SUPABASE_DATABASE_CA_CERT_PATH` può puntare al certificato CA PEM fuori dal repository. Solo dopo aver configurato e verificato la URL nel file locale, esegui dalla cartella `server`:

```bash
npm run db:migrate:supabase
```

Il comando applica le migrazioni mancanti e verifica i checksum già registrati. Non eseguirlo se il database remoto contiene oggetti applicativi non attesi. La connessione usa esclusivamente `SUPABASE_DATABASE_URL`.
Per Render, configura `SUPABASE_DATABASE_CA_CERT` con il contenuto PEM del certificato Root CA ufficiale Supabase. Il percorso assoluto locale non è portabile. Il backend usa sempre TLS con `rejectUnauthorized: true`; non disabilitare la verifica.

## Preparazione per Render (senza deployment)

Imposta la root directory del servizio su `server`. I comandi sono:

```text
Build:  npm ci --include=dev && npm run build
Start:  npm start
```

`npm start` avvia `node dist/server.js`; il backend ascolta sulla porta fornita da Render (`process.env.PORT`) e su `0.0.0.0`. Imposta l'health check del servizio su `/api/health`.

Configura nel servizio Render, senza includere i valori in file tracciati:

- `NODE_ENV=production`
- `DATABASE_URL`: URI PostgreSQL del Session Pooler Supabase, porta `5432`, database `postgres`, utente `postgres.<project-ref>` e password URL-encoded.
- `SUPABASE_DATABASE_CA_CERT`: contenuto PEM della Root CA ufficiale Supabase; necessario in produzione e usato con verifica del certificato attiva.
- `SESSION_SECRET`: segreto univoco casuale di almeno 32 caratteri.
- `CORS_ORIGIN`: origini HTTPS esatte del frontend, separate da virgole se necessario; niente wildcard, path o slash finale.
- `SESSION_COOKIE_SECURE=true`
- `SESSION_COOKIE_SAME_SITE`: `lax` se frontend e backend sono same-site; `none` se sono su siti distinti. `none` richiede cookie Secure.
- `PORT`: fornita automaticamente da Render; non fissare una porta nel servizio.

I cookie di sessione sono HttpOnly, Secure in produzione e usano il proxy trust configurato per Render. Il client frontend invia già richieste credentialed; il browser accetterà cookie cross-site solo con `SameSite=None; Secure` e origini CORS esatte. Imposta `VITE_API_BASE_URL` nell'ambiente di build del frontend all'URL HTTPS del backend Render, seguito da `/api`.

`SUPABASE_DATABASE_URL` serve solo al comando di migrazione amministrativa e non è necessario nel servizio Render. Non impostare `MEMORYKEEPER_TEST_DATABASE_URL` in produzione. Per lo storage screenshot, configura anche `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY` e `SUPABASE_STORAGE_BUCKET`; altrimenti il backend segnala lo storage come non configurato.

## Configurazione

`server/.env.example` elenca le variabili del backend. In produzione, imposta le variabili sopra nella configurazione protetta del servizio. `CORS_ORIGIN` viene validato come allowlist di origini esatte; wildcard, origini non HTTPS e localhost sono rifiutati in produzione.
