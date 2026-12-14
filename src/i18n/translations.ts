import { AppLanguage, DiaryCategory, GameStatus, ActivityType } from '../types/domain';

export function pickLang<T>(lang: AppLanguage, itValue: T, enValue: T): T {
  return lang === 'en' ? enValue : itValue;
}

export function formatLocalizedDate(
  iso: string,
  lang: AppLanguage,
  longMonth = false
): string {
  try {
    return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'it-IT', {
      day: '2-digit',
      month: longMonth ? 'long' : 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export const STATUS_LABELS_I18N: Record<
  GameStatus,
  { it: string; en: string }
> = {
  not_started: { it: 'Da iniziare', en: 'Not Started' },
  in_progress: { it: 'In corso', en: 'In Progress' },
  completed: { it: 'Completato', en: 'Completed' },
  on_hold: { it: 'In pausa', en: 'On Hold' },
  dropped: { it: 'Abbandonato', en: 'Dropped' },
};

export const DIARY_CATEGORY_LABELS_I18N: Record<
  DiaryCategory,
  { it: string; en: string }
> = {
  note: { it: 'Nota libera', en: 'Free Note' },
  event: { it: 'Evento chiave', en: 'Key Event' },
  reminder: { it: 'Promemoria', en: 'Reminder' },
  lore: { it: 'Personaggio / Luogo', en: 'Character / Place' },
  screenshot: { it: 'Screenshot', en: 'Screenshot' },
};

export const ACTIVITY_TYPE_LABELS_I18N: Record<
  ActivityType,
  { it: string; en: string }
> = {
  session: { it: 'Sessione di gioco', en: 'Play Session' },
  event: { it: 'Evento registrato', en: 'Recorded Event' },
  manual_note: { it: 'Nota inserita manualmente', en: 'Manual Diary Note' },
  external_sync: {
    it: 'Rilevata da fonte esterna (Demo)',
    en: 'External Source Sync (Demo)',
  },
};

/**
 * Traduzioni in inglese per i contenuti dimostrativi iniziali (Giochi, Partite, Note, Attività).
 * Vengono applicate dinamicamente quando la lingua è 'en' e il testo corrisponde ancora al dato demo originale.
 */
export const DEMO_GAME_EN_TRANSLATIONS: Record<
  string,
  {
    synopsis: string;
    playthroughs?: Record<
      string,
      {
        name: string;
        buildOrStyle?: string;
        whereILeftOff: string;
        nextGoal?: string;
        entries?: Record<
          string,
          {
            title?: string;
            content: string;
            locationOrCharacter?: string;
            screenshotCaption?: string;
          }
        >;
      }
    >;
  }
> = {
  'game-elden-ring': {
    synopsis:
      'A vast pilgrimage across the Lands Between through fallen demigods, underground secrets, and fragmented chronicles pieced together step by step.',
    playthroughs: {
      'pt-elden-1': {
        name: 'Run #1 — Confessor (Faith / Greatsword)',
        buildOrStyle: 'Level 118 • Blasphemous Blade +9 • Gravel Stone Seal',
        whereILeftOff:
          'Site of Grace "Prayer Room" in Elphael, Brace of the Haligtree. Found Millicent near the rot drainage channel: I need to defeat the Ulcerated Tree Spirit on the scarlet rot island before touching the golden summon sign.',
        nextGoal:
          'Complete Millicent’s questline and prepare physical defense talismans for Malenia.',
        entries: {
          'entry-er-101': {
            title: 'Loadout & Talismans for Elphael',
            content:
              'Remember to keep the Dragoncrest Greatshield Talisman equipped and Preserving Boluses in the quick pouch (down D-pad). To dodge the Cleanrot Knights’ rapid combo, use Bloodhound’s Step on the secondary dagger.',
            locationOrCharacter: 'Elphael • Millicent',
          },
          'entry-er-102': {
            title: 'The golden boughs of Elphael at dusk',
            content:
              'After crossing the rooftops of Ordina and lighting the four statues in the evergaol, stepping out onto the balcony of Miquella’s Haligtree makes every single fall worth it.',
            locationOrCharacter: 'Miquella’s Haligtree',
            screenshotCaption:
              'View from the upper balcony of Elphael before descending toward the Prayer Room.',
          },
          'entry-er-103': {
            title: 'The pact with Ranni and the Fingerslayer Blade of Nokron',
            content:
              'Blaidd was trapped in the Forlorn Hound Evergaol by Iji’s order. I delivered the treasure of Nokron to Ranni in her rise: now the waygate in Renna’s Rise to the north is active and leads to the Ainsel River Main.',
            locationOrCharacter: 'Three Sisters • Ranni & Iji',
          },
          'entry-er-104': {
            title: 'First descent into the Siofra River',
            content:
              'That endless elevator in Mistwood that keeps descending until an underground starry sky appears. One of the most unforgettable gaming moments of the past decade.',
            locationOrCharacter: 'Siofra River Well',
            screenshotCaption:
              'Ancestral aqueduct of Siofra beneath the false starry vault.',
          },
        },
      },
      'pt-elden-2': {
        name: 'Run #2 — NG+ Arcane / Bleed Samurai',
        buildOrStyle: 'Level 165 • Dual Occult Nagakiba • White Mask',
        whereILeftOff:
          'Stopped at the entrance of Mohgwyn Palace to test the build before entering the Realm of Shadow. Defeated Mohg in two attempts thanks to the Purifying Crystal Tear.',
        nextGoal:
          'Touch the withered arm in Miquella’s cocoon to begin the expansion.',
        entries: {
          'entry-er-201': {
            title: 'Defeated Mohg, Lord of Blood',
            content:
              'With the Purifying Crystal Tear in the Wondrous Physick I neutralized the phase-two Nihil curse. Dual katanas with Seppuku finished the fight before he could even take flight.',
            locationOrCharacter: 'Mohgwyn Dynasty Mausoleum',
          },
          'entry-er-202': {
            content:
              'In this second playthrough I want to follow Goldmask and Brother Corhyn’s questline to unlock the Age of Order ending. Remember to boost Intelligence temporarily to 37 with talismans to cast Law of Regression in Leyndell.',
            locationOrCharacter: 'Leyndell, Royal Capital',
          },
        },
      },
    },
  },
  'game-disco-elysium': {
    synopsis:
      'An amnesiac detective in the coastal district of Martinaise, guided by twenty-four inner voices debating inside his mind.',
    playthroughs: {
      'pt-disco-1': {
        name: 'Sensitive Archetype — "The Entropy Detective"',
        buildOrStyle: 'Psyche 5 • Intellect 4 • High Inland Empire & Shivers',
        whereILeftOff:
          'Day 4, 19:30 outside the church on stilts on the western coast. Helped Soona with the radiocomputer cable and the anodic dance kids in the tent: tomorrow morning I need to meet Ruby in the tunnels beneath the FELD building.',
        nextGoal:
          'Inspect the FELD building mural with Kim Kitsuragi (requires a high Shivers check).',
        entries: {
          'entry-de-101': {
            title: 'Night conversation with Joyce Messier',
            content:
              'Joyce explained the nature of "The Pale" while her boat swayed near the waterlock. It isn’t merely fog: it is condensed historical memory where reality itself thins out. One of the best-written dialogues in any video game.',
            locationOrCharacter: 'Martinaise Pier • Joyce Messier',
          },
          'entry-de-102': {
            title: 'Snow and salt along the Martinaise waterfront',
            content:
              'The orange streetlight glow against the dirty ice outside the Whirling-in-Rags while Kim smokes his single cigarette of the day.',
            locationOrCharacter: 'Whirling-in-Rags Balcony',
            screenshotCaption:
              'Visual note of the West Revachol coast at sunset on the third day.',
          },
        },
      },
    },
  },
  'game-hollow-knight': {
    synopsis:
      'A silent, melancholic descent into the depths of Hallownest, among cities drowned by eternal rain and ancient seals.',
    playthroughs: {
      'pt-hk-1': {
        name: '112% Exploration — Hallownest',
        buildOrStyle: 'Pure Nail • 8 Masks • Charms: Fragile Strength + Mark of Pride',
        whereILeftOff:
          'Queen’s Gardens bench near the Stag Station. Already obtained the Shade Cloak in the Abyss: I only need the second half of the Kingsoul charm after the Traitor Lord boss.',
        nextGoal:
          'Defeat the Traitor Lord alongside Cloth, then visit the White Lady.',
        entries: {
          'entry-hk-101': {
            title: 'Traitor Lord Pattern & Dreamgate Shortcut',
            content:
              'Placed a Dreamgate right below the arena entrance platform to skip the thorny platforming section. Remember that Shade Cloak recharges at the exact rhythm of his two melee lunges: don’t jump unless he prepares the white shockwave.',
            locationOrCharacter: 'Queen’s Gardens',
          },
          'entry-hk-102': {
            title: 'On the bench with Quirrel in the City of Tears',
            content:
              'Paused for five full minutes without touching the controller just listening to the rain hitting the blue stained glass of the sanctuary.',
            locationOrCharacter: 'City of Tears • Quirrel',
            screenshotCaption:
              'The grand window of the City of Tears seen from the panoramic bench.',
          },
        },
      },
    },
  },
  'game-baldurs-gate-3': {
    synopsis:
      'An epic journey across the Forgotten Realms where every dice roll and every promise to your companions rewrites the fate of Baldur’s Gate.',
    playthroughs: {
      'pt-bg3-1': {
        name: 'Main Campaign — College of Lore Bard',
        buildOrStyle: 'Level 12 • Core Party: Shadowheart, Astarion, Karlach',
        whereILeftOff:
          'Campaign completed with the epilogue camp reunion six months later. Shadowheart spared the Nightsong, Karlach left with Wyll for Avernus with the promise to fix her infernal engine.',
        nextGoal: 'Fondly archived. Possible future Dark Urge playthrough.',
        entries: {
          'entry-bg3-101': {
            title: 'Final symphony in the House of Hope',
            content:
              'When Raphael starts singing his own boss theme during the battle with the soul pillars. Convincing Yurgir with a DC 30 Persuasion roll to side with us turned around a desperate fight.',
            locationOrCharacter: 'House of Hope • Raphael',
          },
          'entry-bg3-102': {
            title: 'Shadowheart’s choice in the Shadowfell',
            content:
              'I chose to remain silent and trust her instead of forcing a persuasion dice roll. She cast the Spear of Night into the abyss of her own free will.',
            locationOrCharacter: 'Shadowfell • Nightsong',
            screenshotCaption:
              'The threshold to Nightsong’s prison beneath the Thorm Mausoleum.',
          },
        },
      },
    },
  },
  'game-cyberpunk-2077': {
    synopsis:
      'Neon lights soaked in acid rain, high-stakes espionage in Dogtown, and the razor-thin boundary between personal memory and a digital construct.',
    playthroughs: {
      'pt-cp-1': {
        name: 'Streetkid V — Netrunner / Mantis Blades',
        buildOrStyle: 'Level 54 • Tetratronic Rippler Cyberdeck • Reflexes 20',
        whereILeftOff:
          'The Glen apartment after the evening gala at the Black Sapphire in Dogtown. Need to call Solomon Reed from the balcony to infiltrate the Cynosure facility: saved manually right before the Songbird vs. Reed crossroads.',
        nextGoal:
          'Decide whether to help Songbird reach the Orbital Air spaceport.',
        entries: {
          'entry-cp-101': {
            title: 'Holographic signs above the Heavy Hearts pyramid',
            content:
              'Dogtown at night has an incredible vertical density. Stopped on the black-market roof just listening to Johnny Silverhand talk about his past before the corporate war.',
            locationOrCharacter: 'Dogtown • Heavy Hearts Club',
            screenshotCaption:
              'The illuminated pyramid of Dogtown seen from the overpass in the rain.',
          },
        },
      },
    },
  },
  'game-zelda-totk': {
    synopsis:
      'From sky islands suspended among golden clouds down to the lightless depths beneath Hyrule, an adventure driven by pure curiosity.',
    playthroughs: {
      'pt-zelda-1': {
        name: 'Hyrule Travelogue',
        buildOrStyle: '18 Hearts • 3 Full Stamina Wheels • 84 Shrines',
        whereILeftOff:
          'Lookout Landing after completing the Rito, Goron, and Zora phenomena. Only the Gerudo Desert region remains: currently at Kara Kara Bazaar where Riju is practicing her lightning strike.',
        nextGoal:
          'Defend Gerudo Town from the Gibdos and align the three solar mirrors inside the Lightning Temple.',
        entries: {
          'entry-zt-101': {
            title: 'Zonai Hoverbike blueprint saved in Autobuild',
            content:
              'To explore the Depths without draining batteries: 2 Fans tilted at 45° + 1 Steering Stick in the center (cost: 9 Zonaite). Always carry 40 Giant Brightbloom Seeds to throw onto the front nose.',
            locationOrCharacter: 'Central Depths',
          },
          'entry-zt-102': {
            title: 'The final Dragon’s Tear above Rist Peninsula',
            content:
              'Understanding the truth about the Light Dragon while the sun rises over the sky islands. Marked her flight path on the map to gather scales without hurting her.',
            locationOrCharacter: 'Akkala Sky Archipelago',
            screenshotCaption:
              'The Light Dragon soaring through golden clouds above the sky island at dawn.',
          },
        },
      },
    },
  },
  'game-hades': {
    synopsis:
      'Every escape attempt from the Underworld reveals new conversations, family bonds, and secrets inside the House of Hades.',
    playthroughs: {
      'pt-hades-1': {
        name: 'Underworld Escape — Queen’s Epilogue',
        buildOrStyle: '64 Clears • Coronacht Bow (Aspect of Chiron) • Pact of Punishment Heat 16',
        whereILeftOff:
          'Reached both the main ending (10 successful escapes bringing Persephone back to the House) and the Epilogue feast with all Olympian Gods reunited.',
        nextGoal: '100% story completed. Ready to start the sequel.',
        entries: {
          'entry-hd-101': {
            title: 'Orpheus and Eurydice’s duet in Asphodel',
            content:
              'Restoring the contract in Hades’ administrative chamber to free Orpheus and then finally finding him in Eurydice’s cavern singing "In the Blood" together was the true reward of the entire playthrough.',
            locationOrCharacter: 'Asphodel • Eurydice’s Chamber',
            screenshotCaption: 'Eurydice’s volcanic glade in the Meadows of Asphodel.',
          },
        },
      },
    },
  },
};

export const DEMO_COMMENTS_EN_TRANSLATIONS: Record<
  string,
  { content: string; spoilerContext?: string }
> = {
  'comm-er-01': {
    content:
      'Practical advice for anyone exploring Liurnia and the Altus Plateau: keep a note of the Wandering Mausoleum bells you have already used, otherwise you will forget which Remembrances to duplicate.',
  },
  'comm-er-02': {
    content:
      'If you are following Millicent’s quest in Elphael, do NOT attack the Ulcerated Tree Spirit on the upper branch with short-range spells: bring Frozen Pots to interrupt Malenia’s Waterfowl Dance after handing over the Unalloyed Gold Needle.',
    spoilerContext: 'Endgame • Elphael & Millicent/Malenia final boss',
  },
  'comm-er-03': {
    content:
      'The descent into the Siofra River with the Mistwood elevator remains one of the most memorable moments of my gaming life. Take time to explore it without guides.',
  },
  'comm-bg3-01': {
    content:
      'Remember to take frequent long rests during the first act: many essential dialogue scenes with Gale, Astarion and Shadowheart only trigger at camp before entering the Mountain Pass.',
  },
  'comm-bg3-02': {
    content:
      'In the Shadow-Cursed Temple of Shar, do not force Shadowheart into a persuasion check against Nightsong (Dame Aylin): if you have enough approval, let her choose in silence and she will drop the Nightsong weapon herself.',
    spoilerContext: 'Act 2 • Shar Temple finale & Nightsong',
  },
  'comm-bg3-03': {
    content:
      'Speaking to animals with the ritual spell every morning completely changes the tone of the campaign. Scratch and the owlbear cub are worth the whole run by themselves.',
  },
  'comm-hk-01': {
    content:
      'Buy the compass and the coloured pins from Iselda in Dirtmouth immediately: marking the map for routes that lead too high or floors that tremble saves hours of pointless backtracking.',
  },
  'comm-hk-02': {
    content:
      'To unlock the true ending against The Radiance, unite the two halves of the Kingsoul and descend into the Abyss with the charm equipped to transform it into Void Heart before using the Dream Nail on the Hollow Knight.',
    spoilerContext: 'Endgame • Abyss & True Final Boss',
  },
  'comm-de-01': {
    content:
      'Do not be afraid to fail white or red checks: in Disco Elysium, failures often open the most human and memorable dialogues with Kim Kitsuragi.',
  },
  'comm-de-02': {
    content:
      'On the fortress island in the finale, make sure you have completed Cuno’s quest or the Entropenaut quest: meeting the Insulindian Phasmid after the Deserter’s confession rewards every side investigation.',
    spoilerContext: 'Final Act • Fortress Island',
  },
  'comm-cp-01': {
    content:
      'Exploring Dogtown on foot at night without fast travel makes Phantom Liberty much more intense. Always listen to the messages left in the terminals of abandoned shelters.',
  },
  'comm-cp-02': {
    content:
      'In Firestarter, choosing to help Songbird escape to the spaceport or activate Solomon Reed’s Icebreaker splits the expansion into two completely different finales: make a manual save in Hansen’s laboratory.',
    spoilerContext: 'Firestarter • Songbird / Reed choice',
  },
  'comm-zt-01': {
    content:
      'Mark the Dragon Tear memories on the map in the order shown on the walls of the Forgotten Temple: seeing them in chronological sequence completely changes the impact of the story.',
  },
  'comm-zt-02': {
    content:
      'Before pulling the Master Sword from the Light Dragon’s forehead, make sure you have at least two complete stamina wheels after learning the truth about Zelda and the secret stone.',
    spoilerContext: 'Dragon Tears & Master Sword',
  },
  'comm-hd-01': {
    content:
      'Always give Nectar to Skelly and Cerberus in the first attempts: their keepsakes provide the perfect survival margin for learning the boss patterns in Elysium.',
  },
  'comm-hd-02': {
    content:
      'On the tenth successful escape, Hades lays down his spear and lets you pass without fighting so you can persuade Persephone to return to the House of Hades: do not waste Death Defiance before that room.',
    spoilerContext: '10th Escape • Main finale with Persephone',
  },
};

export const COMMUNITY_COMMENTS_I18N = {
  title: { it: 'Note della community', en: 'Community Notes' },
  subtitle: {
    it: 'Commenti e consigli lasciati da altri giocatori.',
    en: 'Comments and tips shared by other players.',
  },
  empty: {
    it: 'Nessun commento ancora. Lascia il primo consiglio alla community.',
    en: 'No comments yet. Share the first tip with the community.',
  },
  composerTitle: { it: 'Condividi un pensiero', en: 'Share a thought' },
  placeholder: {
    it: 'Un consiglio, una scoperta o un pensiero su questo gioco...',
    en: 'A tip, discovery, or thought about this game...',
  },
  spoilerCheckbox: { it: 'Contiene spoiler', en: 'Contains spoilers' },
  spoilerContext: {
    it: 'Contesto spoiler (opzionale)',
    en: 'Spoiler context (optional)',
  },
  spoilerContextPlaceholder: {
    it: 'Es. Capitolo 3 / Boss finale',
    en: 'e.g. Chapter 3 / Final boss',
  },
  submit: { it: 'Pubblica commento', en: 'Post comment' },
  spoilerBadge: { it: 'Spoiler', en: 'Spoiler' },
  viewSpoiler: {
    it: 'Potrebbe contenere spoiler · Visualizzare comunque?',
    en: 'May contain spoilers · View anyway?',
  },
  confirmTitle: {
    it: 'Un momento prima di continuare',
    en: 'A moment before you continue',
  },
  confirmMessage: {
    it: 'Questo commento potrebbe contenere spoiler sulla trama o sul gameplay. Vuoi visualizzarlo comunque?',
    en: 'This comment may contain story or gameplay spoilers. Do you still want to view it?',
  },
  cancel: { it: 'Annulla', en: 'Cancel' },
  showComment: { it: 'Mostra commento', en: 'Show comment' },
  hideAgain: { it: 'Nascondi di nuovo', en: 'Hide again' },
  community: { it: 'Community', en: 'Community' },
} as const;

export const DEMO_ACTIVITIES_EN_TRANSLATIONS: Record<
  string,
  {
    playthroughName?: string;
    title: string;
    detail: string;
    sourceLabel?: string;
  }
> = {
  'act-01': {
    playthroughName: 'Run #1 — Confessor (Faith / Greatsword)',
    title: 'Added diary reminder: "Loadout & Talismans for Elphael"',
    detail: 'Also updated the "Where I Left Off" box at the Prayer Room Site of Grace.',
    sourceLabel: 'Personal Diary',
  },
  'act-02': {
    playthroughName: 'Sensitive Archetype — "The Entropy Detective"',
    title: 'Evening play session recorded in Martinaise (Day 4)',
    detail: 'Explored the coastal church and deepened the dialogue on The Pale with Joyce Messier.',
    sourceLabel: 'Play Session',
  },
  'act-03': {
    playthroughName: 'Streetkid V — Netrunner / Mantis Blades',
    title: 'Milestone detected: "All the President’s Men" & Dogtown Screenshot',
    detail: 'Demo sync: quick save recorded right before the Firestarter mission.',
    sourceLabel: 'PlayStation Network (Demo Data)',
  },
  'act-04': {
    playthroughName: 'Run #1 — Confessor (Faith / Greatsword)',
    title: 'Saved a screenshot: "The golden boughs of Elphael at dusk"',
    detail: 'Attached visual memory with an editorial serif note.',
    sourceLabel: 'Personal Diary',
  },
  'act-05': {
    playthroughName: 'Run #2 — NG+ Arcane / Bleed Samurai',
    title: 'Key event recorded: Defeated Mohg, Lord of Blood',
    detail: 'Unlocked access to the Empyrean’s cocoon in the second NG+ playthrough.',
    sourceLabel: 'Match Event',
  },
  'act-06': {
    playthroughName: '112% Exploration — Hallownest',
    title: 'Playthrough placed on hold with resume reminder saved',
    detail: 'Saved the Traitor Lord attack pattern and Dreamgate location.',
    sourceLabel: 'Library Status',
  },
  'act-07': {
    playthroughName: 'Main Campaign — College of Lore Bard',
    title: 'Campaign completed after 132 total hours',
    detail: 'Detected final epilogue at the camp with the full party reunited.',
    sourceLabel: 'Steam Cloud (Demo Data)',
  },
};
