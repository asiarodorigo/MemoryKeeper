import React from 'react';
import {
  IconArrowRight,
  IconBookmark,
  IconCamera,
  IconClose,
  IconCompass,
  IconFeather,
  IconLayers,
  IconSparkle,
} from '../components/common/Icons';
import { StatusBadge } from '../components/common/StatusBadge';
import { PublicFooter } from '../components/layout/PublicFooter';
import { PublicNavbar } from '../components/layout/PublicNavbar';
import { GameCoverArt } from '../components/visuals/GameCoverArt';
import { ScreenshotArt } from '../components/visuals/ScreenshotArt';
import { useMemoryKeeper } from '../hooks/useMemoryKeeper';

export const LandingPage: React.FC = () => {
  const {
    navigate,
    loginDemo,
    session,
    authMode,
    apiError,
    clearApiError,
    t,
  } = useMemoryKeeper();

  const handleEnterApp = () => {
    if (session.isAuthenticated) {
      navigate({ page: 'library' });
    } else {
      loginDemo();
    }
  };

  return (
    <div className="archive-noise min-h-screen bg-archive-bg text-archive-text flex flex-col">
      <PublicNavbar />

      <main className="flex-1">
        {apiError && (
          <div
            role="alert"
            className="mx-auto mt-4 flex max-w-5xl items-start justify-between gap-4 rounded-xl border border-red-400/30 bg-red-500/10 px-4 py-3 text-sm text-red-200"
          >
            <span>{apiError}</span>
            <button
              type="button"
              onClick={clearApiError}
              aria-label={t('Chiudi avviso', 'Dismiss alert')}
              className="shrink-0 rounded p-0.5 text-red-200/80 transition hover:text-white"
            >
              <IconClose className="h-4 w-4" />
            </button>
          </div>
        )}
        {/* HERO SCENOGRAFICA CON COMPOSIZIONE A LIVELLI */}
        <section className="relative overflow-hidden border-b border-archive-border pt-12 pb-20 lg:pt-20 lg:pb-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-40 left-1/2 h-[540px] w-[960px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-adaptive-primary via-adaptive-primary to-transparent opacity-20 blur-3xl"
          />

          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="grid items-center gap-14 lg:grid-cols-12">
              {/* Colonna Testo Hero */}
              <div className="lg:col-span-6">
                <div className="inline-flex items-center gap-2 rounded-full border border-adaptive-strong bg-adaptive-surface px-3.5 py-1.5 text-xs font-medium text-adaptive-primary">
                  <IconSparkle className="h-3.5 w-3.5 text-adaptive-primary" />
                  <span>
                    {t(
                      'Archivio personale della memoria del giocatore',
                      'Personal archive of the player’s memory'
                    )}
                  </span>
                </div>

                <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.35rem] lg:leading-[1.12]">
                  {t(
                    'Non tracciare solo cosa hai finito.',
                    'Don’t just track what you finished.'
                  )}{' '}
                  <span className="font-serif italic font-normal text-adaptive-primary">
                    {t('Custodisci ciò che hai vissuto.', 'Preserve what you lived.')}
                  </span>
                </h1>

                <p className="mt-6 max-w-xl text-base leading-relaxed text-archive-muted sm:text-lg">
                  {t(
                    'MemoryKeeper è il tuo diario videoludico personale: conserva appunti di viaggio, scelte narrative, screenshot e il contesto esatto per riprendere una partita anche dopo mesi di pausa.',
                    'MemoryKeeper is your personal gaming journal: preserve travel notes, narrative choices, screenshots, and the exact context needed to resume a playthrough even after months away.'
                  )}
                </p>

                <blockquote className="mt-5 border-l-2 border-adaptive-strong pl-4 font-serif text-base italic text-slate-300">
                  {t(
                    '“Il diario si adatta al giocatore, non il giocatore al diario.”',
                    '“The diary adapts to the player, not the player to the diary.”'
                  )}
                </blockquote>

                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={handleEnterApp}
                    className="mk-primary-button inline-flex items-center gap-2.5 rounded-xl border px-6 py-3.5 text-sm font-semibold shadow-[0_0_32px_-6px_var(--accent-primary)] transition hover:brightness-110"
                  >
                    <span>
                      {authMode === 'api'
                        ? t('Accedi al tuo archivio', 'Sign in to your archive')
                        : t('Apri l’Archivio Dimostrativo', 'Open Demo Archive')}
                    </span>
                    <IconArrowRight className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigate({ page: 'register' })}
                    className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/[0.04] px-5 py-3.5 text-sm font-medium text-white transition hover:border-white/30 hover:bg-white/[0.08]"
                  >
                    <span>{t('Crea il tuo diario', 'Create your diary')}</span>
                  </button>
                </div>

                <div className="mt-10 grid grid-cols-3 gap-4 border-t border-white/10 pt-6 text-xs text-archive-muted">
                  <div>
                    <p className="font-semibold text-white">
                      {t('Zero burocrazia', 'Zero Friction')}
                    </p>
                    <p className="mt-0.5">
                      {t(
                        'Nessun campo obbligatorio per salvare un ricordo.',
                        'No mandatory form fields to save a memory.'
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">Multi-Playthrough</p>
                    <p className="mt-0.5">
                      {t(
                        'Ogni run ha il suo diario e i suoi progressi separati.',
                        'Each run keeps its own separate diary and progress.'
                      )}
                    </p>
                  </div>
                  <div>
                    <p className="font-semibold text-white">
                      {t('Ripresa immediata', 'Instant Resume')}
                    </p>
                    <p className="mt-0.5">
                      {t(
                        'Ritrova obiettivi e comandi in 10 secondi.',
                        'Recover objectives and controls in 10 seconds.'
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* Colonna Composizione Visiva a Livelli */}
              <div className="relative lg:col-span-6">
                <div className="relative mx-auto max-w-lg lg:max-w-none">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-6 rounded-3xl bg-gradient-to-br from-adaptive-primary via-adaptive-primary to-transparent opacity-20 blur-2xl"
                  />

                  {/* Livello 1: Poster Principale */}
                  <div className="relative z-10 ml-auto w-[78%] overflow-hidden rounded-2xl border border-white/15 bg-[#12121a] p-3 shadow-poster sm:w-[72%]">
                    <div className="flex items-center justify-between pb-2.5 px-1">
                      <span className="text-[11px] font-medium uppercase tracking-wider text-archive-muted">
                        {t('Scheda Gioco • Run #1 (94h)', 'Game Card • Run #1 (94h)')}
                      </span>
                      <StatusBadge status="in_progress" compact />
                    </div>
                    <div className="aspect-[2/3] w-full overflow-hidden rounded-xl border border-white/10">
                      <GameCoverArt
                        theme="elden-ring"
                        title="Elden Ring"
                        developer="FromSoftware"
                        releaseYear={2022}
                        className="h-full w-full"
                      />
                    </div>
                  </div>

                  {/* Livello 2: Promemoria "Riprendi da qui" */}
                  <article
                    aria-label={t(
                      'Anteprima promemoria Riprendi da qui',
                      'Resume from here reminder preview'
                    )}
                    className="glass-panel-memory relative z-20 -mt-72 sm:-mt-80 w-[86%] sm:w-[78%] rounded-2xl p-4 sm:p-5 shadow-2xl"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-md bg-adaptive-surface px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-adaptive-primary">
                        <IconCompass className="h-3.5 w-3.5" />
                        {t('Riprendi da qui', 'Resume from here')}
                      </span>
                      <time className="text-[11px] text-archive-muted">
                        {t('Grazia: Sala di preghiera', 'Grace: Prayer Room')}
                      </time>
                    </div>
                    <p className="mt-3 font-serif text-sm sm:text-base italic leading-relaxed text-adaptive-primary">
                      {t(
                        '“Ho trovato Millicent vicino al canale putrescente a Elphael: devo sconfiggere lo Spirito d’Albero Ulcerato sull’isolotto prima di toccare il segno dorato.”',
                        '“Found Millicent near the rot drainage channel in Elphael: I need to defeat the Ulcerated Tree Spirit on the island before touching the golden summon sign.”'
                      )}
                    </p>
                    <div className="mt-3 flex items-center justify-between border-t border-adaptive-hairline pt-2.5 text-[11px] text-adaptive-primary">
                      <span>
                        {t(
                          'Run #1 — Confessore (Liv. 118)',
                          'Run #1 — Confessor (Lvl. 118)'
                        )}
                      </span>
                      <span>{t('Modificabile inline', 'Inline editable')}</span>
                    </div>
                  </article>

                  {/* Livello 3: Scheda Ricordo in Serif */}
                  <article
                    aria-label={t(
                      'Anteprima scheda ricordo del diario',
                      'Diary memory card preview'
                    )}
                    className="glass-panel relative z-30 mt-4 ml-4 sm:ml-10 w-[90%] sm:w-[82%] rounded-2xl p-4 sm:p-5 shadow-2xl"
                  >
                    <div className="flex items-center justify-between text-xs text-archive-muted">
                      <span className="inline-flex items-center gap-1.5 text-indigo-300 font-medium">
                        <IconCamera className="h-3.5 w-3.5" />
                        {t('Ricordo Visivo & Appunto', 'Visual Memory & Note')}
                      </span>
                      <span>
                        {t('Pozzo del Fiume Siofra', 'Siofra River Well')}
                      </span>
                    </div>

                    <div className="mt-3 grid gap-3.5 sm:grid-cols-12 items-center">
                      <div className="sm:col-span-5 aspect-video overflow-hidden rounded-lg border border-white/10">
                        <ScreenshotArt
                          sceneId="elden-siofra"
                          title={t(
                            'La prima discesa nel Fiume Siofra',
                            'First descent into the Siofra River'
                          )}
                          className="h-full w-full"
                        />
                      </div>
                      <div className="sm:col-span-7">
                        <h3 className="text-sm font-semibold text-white">
                          {t(
                            'La prima discesa nel Fiume Siofra',
                            'First descent into the Siofra River'
                          )}
                        </h3>
                        <p className="mt-1 font-serif text-xs sm:text-sm leading-relaxed text-slate-300">
                          {t(
                            'Quell’ascensore infinito a Mistwood che scende finché non appare un cielo stellato sotterraneo...',
                            'That endless elevator in Mistwood descending until an underground starry sky appears...'
                          )}
                        </p>
                      </div>
                    </div>
                  </article>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEZIONE 1: IL PROBLEMA CHE MEMORYKEEPER RISOLVE */}
        <section
          id="problema"
          className="force-dark-context border-b border-white/[0.08] bg-[#0c0c12] py-20 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-adaptive-primary">
                {t(
                  '01 • Il problema della memoria interrotta',
                  '01 • The interrupted memory problem'
                )}
              </p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                {t(
                  'Quante grandi partite hai abbandonato solo perché non ricordavi più cosa stavi facendo?',
                  'How many great playthroughs have you abandoned simply because you forgot what you were doing?'
                )}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-archive-muted">
                {t(
                  'I tracker tradizionali ti chiedono solo un voto da 1 a 10 o una spunta “Completato”. Ma quando riapri un RPG dopo due mesi di lavoro o studio, il vero ostacolo è ritrovare il tuo posto in quel mondo.',
                  'Traditional trackers only ask for a 1-to-10 score or a "Completed" checkmark. Yet when you reopen an RPG after two months of work or study, the real challenge is finding your place back in that world.'
                )}
              </p>
            </div>

            <div className="mt-12 grid gap-6 md:grid-cols-3">
              <article className="glass-panel rounded-2xl p-6 transition hover:border-white/20">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-rose-400/25 bg-rose-500/10 text-xs font-bold text-rose-300">
                  01
                </span>
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {t(
                    'La sindrome del “Ricomincio da capo”',
                    'The "Start Over from Scratch" syndrome'
                  )}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-archive-muted">
                  {t(
                    'Carichi un salvataggio da 60 ore e ti ritrovi in una città sconosciuta con l’inventario pieno di oggetti chiave di cui hai dimenticato lo scopo. Finisci per ricominciare o chiudere il gioco.',
                    'You load a 60-hour save file and find yourself in an unfamiliar town with an inventory full of key items whose purpose you forgot. You either restart or close the game.'
                  )}
                </p>
              </article>

              <article className="glass-panel rounded-2xl p-6 transition hover:border-white/20">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-adaptive-hairline bg-adaptive-surface text-xs font-bold text-adaptive-primary">
                  02
                </span>
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {t(
                    'Trame, scelte e personaggi sfumati',
                    'Fading plots, choices, and characters'
                  )}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-archive-muted">
                  {t(
                    'Perché avevi promesso aiuto a quel PNG? Quale fazione stavi supportando in quella specifica run? I registri missioni in-game raramente raccontano le tue motivazioni personali.',
                    'Why did you promise to help that NPC? Which faction were you supporting in that specific run? In-game quest logs rarely capture your personal motivations.'
                  )}
                </p>
              </article>

              <article className="glass-panel rounded-2xl p-6 transition hover:border-white/20">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-400/25 bg-indigo-500/10 text-xs font-bold text-indigo-300">
                  03
                </span>
                <h3 className="mt-5 text-lg font-semibold text-white">
                  {t(
                    'Screenshot dispersi senza contesto',
                    'Scattered screenshots without context'
                  )}
                </h3>
                <p className="mt-2.5 text-sm leading-relaxed text-archive-muted">
                  {t(
                    'Cartelle piene di file IMG_20261104.png che perdono il loro significato emotivo perché separati dal pensiero che avevi nel momento in cui li hai scattati.',
                    'Folders full of IMG_20261104.png files that lose their emotional meaning because they are separated from the thought you had the moment you captured them.'
                  )}
                </p>
              </article>
            </div>
          </div>
        </section>

        {/* SEZIONE 2: FUNZIONALITÀ PRINCIPALI E ANTEPRIME VISIVE */}
        <section
          id="funzionalita"
          className="border-b border-white/[0.08] py-20 lg:py-24"
        >
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-indigo-300">
                  {t(
                    '02 • Strumenti progettati per la memoria',
                    '02 • Tools crafted for player memory'
                  )}
                </p>
                <h2 className="mt-3 text-3xl font-bold tracking-tight text-white sm:text-4xl">
                  {t(
                    'Un’architettura pensata intorno alle tue partite',
                    'An architecture built around your playthroughs'
                  )}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleEnterApp}
                className="inline-flex items-center gap-2 self-start rounded-xl border border-adaptive-strong bg-adaptive-surface px-4 py-2.5 text-sm font-medium text-adaptive-primary transition hover:brightness-110"
              >
                <span>
                  {t('Prova tutte le viste dal vivo', 'Try all views live')}
                </span>
                <IconArrowRight className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-12 grid gap-6 lg:grid-cols-12">
              {/* Card 1: Dove mi ero fermato */}
              <div className="mk-bookmark-card glass-panel-memory rounded-2xl p-6 sm:p-8 lg:col-span-7 flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-lg bg-adaptive-surface px-3 py-1 text-xs font-semibold text-adaptive-primary">
                    <IconCompass className="h-4 w-4" />
                    <span>
                      {t(
                        'Promemoria rapido “Dove mi ero fermato”',
                        'Quick “Where I Left Off” Reminder'
                      )}
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold text-white">
                    {t(
                      'Il tuo segnalibro vivo, sempre in cima alla partita',
                      'Your living bookmark, always at the top of your run'
                    )}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-archive-muted">
                    {t(
                      'Prima di spegnere, annota in due righe dove ti trovi, quale boss stavi affrontando o quale combinazione di talismani stavi usando. Al tuo ritorno, è la prima cosa che ti accoglie.',
                      'Before logging off, jot down in two lines where you are, which boss you were facing, or which talisman loadout you were testing. When you return, it’s the first thing that greets you.'
                    )}
                  </p>
                </div>

                <div className="mt-6 rounded-xl border border-adaptive-hairline bg-black/40 p-4">
                  <div className="flex items-center justify-between text-xs text-adaptive-primary">
                    <span>
                      {t(
                        'Hollow Knight • Esplorazione 112%',
                        'Hollow Knight • 112% Exploration'
                      )}
                    </span>
                    <span>{t('46 ore giocate', '46 hours played')}</span>
                  </div>
                  <p className="mt-2 font-serif text-base italic text-white">
                    {t(
                      '“Panchina dei Giardini della Regina. Ho posizionato il Portale dei Sogni proprio sotto l’arena del Signore dei Traditori per evitare il percorso con le spine.”',
                      '“Queen’s Gardens bench. Placed a Dreamgate right beneath the Traitor Lord’s arena entrance to skip the thorny path.”'
                    )}
                  </p>
                </div>
              </div>

              {/* Card 2: Multi-Playthrough */}
              <div className="glass-panel rounded-2xl p-6 sm:p-8 lg:col-span-5 flex flex-col justify-between">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-lg bg-indigo-500/15 px-3 py-1 text-xs font-semibold text-indigo-300">
                    <IconLayers className="h-4 w-4" />
                    <span>
                      {t('Multi-Playthrough Nativo', 'Native Multi-Playthrough')}
                    </span>
                  </div>
                  <h3 className="mt-4 text-2xl font-semibold text-white">
                    {t('Un gioco, tante vite diverse', 'One game, many different lives')}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-archive-muted">
                    {t(
                      'Separa chiaramente le informazioni del gioco dalle tue singole run. La tua prima partita esplorativa e la tua run NG+ mantengono diari, ore e ricordi indipendenti.',
                      'Clearly separate general game info from individual runs. Your first blind playthrough and your NG+ run maintain independent diaries, hours, and memories.'
                    )}
                  </p>
                </div>

                <div className="mt-6 space-y-2.5">
                  <div className="flex items-center justify-between rounded-xl border border-adaptive-strong bg-adaptive-surface px-4 py-3 text-xs">
                    <div>
                      <p className="font-semibold text-white">
                        {t(
                          'Run #1 — Confessore (Fede / Spadone)',
                          'Run #1 — Confessor (Faith / Greatsword)'
                        )}
                      </p>
                      <p className="text-adaptive-primary">
                        {t(
                          '94 ore • 4 ricordi nel diario',
                          '94 hours • 4 diary memories'
                        )}
                      </p>
                    </div>
                    <span className="rounded-full bg-adaptive-surface px-2.5 py-0.5 text-[10px] font-semibold text-adaptive-primary">
                      {t('Attiva', 'Active')}
                    </span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs text-archive-muted">
                    <div>
                      <p className="font-semibold text-slate-200">
                        {t(
                          'Run #2 — NG+ Samurai Arcano / Sanguinamento',
                          'Run #2 — NG+ Arcane / Bleed Samurai'
                        )}
                      </p>
                      <p>
                        {t(
                          '38 ore • 2 ricordi nel diario',
                          '38 hours • 2 diary memories'
                        )}
                      </p>
                    </div>
                    <span className="text-[11px]">
                      {t('Cambia run →', 'Switch run →')}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card 3: Doppia Modalità Libreria */}
              <div className="glass-panel rounded-2xl p-6 sm:p-8 lg:col-span-12">
                <div className="grid items-center gap-8 lg:grid-cols-12">
                  <div className="lg:col-span-5">
                    <div className="inline-flex items-center gap-2 rounded-lg bg-white/10 px-3 py-1 text-xs font-semibold text-slate-200">
                      <IconBookmark className="h-4 w-4 text-adaptive-primary" />
                      <span>
                        {t(
                          'Modalità Poster 2:3 & Vista Editoriale',
                          '2:3 Poster Mode & Editorial View'
                        )}
                      </span>
                    </div>
                    <h3 className="mt-4 text-2xl font-semibold text-white">
                      {t(
                        'Dalla galleria visiva al taccuino d’appunti con un clic',
                        'From visual gallery to editorial notebook in one click'
                      )}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-archive-muted">
                      {t(
                        'Ammira la tua collezione in Modalità Poster con copertine 2:3 mai deformate e Ambient Glow dinamico, oppure passa alla Vista Editoriale per leggere accanto a ogni titolo l’anteprima in font serif del tuo ultimo punto di ripresa.',
                        'Admire your collection in Poster Mode with uncropped 2:3 covers and dynamic Ambient Glow, or switch to Editorial View to read the serif preview of your latest resume point right beside each cover.'
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-3 gap-4 lg:col-span-7">
                    <div className="aspect-[2/3] overflow-hidden rounded-xl border border-white/15 shadow-lg">
                      <GameCoverArt
                        theme="disco-elysium"
                        title="Disco Elysium"
                        developer="ZA/UM"
                        releaseYear={2019}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="aspect-[2/3] overflow-hidden rounded-xl border border-white/15 shadow-lg">
                      <GameCoverArt
                        theme="baldurs-gate-3"
                        title="Baldur's Gate 3"
                        developer="Larian Studios"
                        releaseYear={2023}
                        className="h-full w-full"
                      />
                    </div>
                    <div className="aspect-[2/3] overflow-hidden rounded-xl border border-white/15 shadow-lg">
                      <GameCoverArt
                        theme="hollow-knight"
                        title="Hollow Knight"
                        developer="Team Cherry"
                        releaseYear={2017}
                        className="h-full w-full"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* SEZIONE 3: SEZIONE NARRATIVA DEDICATA AL DIARIO LIBERO */}
        <section id="filosofia" className="py-20 lg:py-28">
          <div className="mx-auto max-w-4xl px-4 text-center sm:px-6 lg:px-8">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-adaptive-strong bg-adaptive-surface text-adaptive-primary">
              <IconFeather className="h-6 w-6" />
            </span>

            <p className="mt-5 text-xs font-semibold uppercase tracking-[0.22em] text-adaptive-primary">
              {t('03 • Filosofia del Diario Libero', '03 • Freeform Diary Philosophy')}
            </p>

            <h2 className="mt-4 font-serif text-3xl italic font-normal leading-snug text-white sm:text-5xl">
              {t(
                '“Nessun modulo rigido. Solo una pagina scura pronta ad accogliere ciò che non vuoi dimenticare.”',
                '“No rigid forms. Just a dark page ready to welcome what you never want to forget.”'
              )}
            </h2>

            <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-archive-muted">
              {t(
                'In MemoryKeeper puoi salvare una singola frase scritta al volo alle due di notte, il codice di una cassaforte, la teoria su un personaggio o uno screenshot a schermo intero. I tag (Nota, Evento, Promemoria, Lore, Screenshot) sono sempre facoltativi: sei tu a decidere il ritmo del tuo archivio.',
                'In MemoryKeeper you can save a single line jotted down at 2 AM, a safe combination, a character theory, or a full-screen screenshot. Tags (Note, Event, Reminder, Lore, Screenshot) are always optional: you set the pace of your archive.'
              )}
            </p>

            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={handleEnterApp}
                className="mk-primary-button inline-flex items-center gap-2 rounded-xl border px-7 py-3.5 text-sm font-semibold shadow-[0_0_32px_-6px_var(--accent-primary)] transition hover:brightness-110"
              >
                <span>
                  {t('Esplora la Libreria Dimostrativa', 'Explore Demo Library')}
                </span>
                <IconArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
};
