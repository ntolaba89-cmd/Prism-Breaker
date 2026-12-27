import type {
  AchievementId,
  ActivePowerId,
  DailyModifierId,
  MedalId,
  PaddleDecalId,
  PerkId,
  PowerUpType,
  SkinId,
  WeeklyMutatorId,
} from './types';

export type Locale = 'es' | 'en' | 'fr' | 'pt';

export interface LocaleOption {
  id: Locale;
  code: string;
  label: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { id: 'es', code: 'ES', label: 'Español' },
  { id: 'en', code: 'EN', label: 'English' },
  { id: 'fr', code: 'FR', label: 'Français' },
  { id: 'pt', code: 'PT', label: 'Português' },
];

export const DEFAULT_LOCALE: Locale = 'es';
export const LOCALE_STORAGE_KEY = 'prism_breaker_locale_v1';

export interface UIStrings {
  language: string;
  chooseLanguage: string;
  // Title
  playGame: string;
  dailyRun: string;
  mutators: string;
  stages: string;
  powers: string;
  trophies: string;
  ready: string;
  leaderboard: string;
  best: string;
  stageUnlocked: string;
  bossRushReady: string;
  reachStage5BossRush: string;
  dayStreak: string;
  tagline: string;
  controlsDrag: string;
  controlsMove: string;
  controlsTap: string;
  controlsLaunchFire: string;
  controlsCornerButtons: string;
  controlsStartLaunch: string;
  controlsPowers: string;
  controlsDash: string;
  controlsPause: string;
  controlsDoubleTap: string;
  controlsClick: string;
  controlsSpace: string;
  touchNote: string;
  desktopNote: string;
  // HUD
  score: string;
  coins: string;
  stage: string;
  wave: string;
  daily: string;
  fever: string;
  overdrive: string;
  combo: string;
  phase: string;
  dodge: string;
  balls: string;
  dashReady: string;
  dashCharging: string;
  livesRemaining: string;
  settings: string;
  music: string;
  audio: string;
  pause: string;
  resume: string;
  muteAudio: string;
  unmuteAudio: string;
  muteMusic: string;
  enableMusic: string;
  // Pause
  paused: string;
  bossWave: string;
  dailyStage: string;
  restartRun: string;
  mainMenu: string;
  // Stage Clear
  bossDefeated: string;
  stageComplete: string;
  clear: string;
  bossRushUnlocked: string;
  dailyBountyClaimed: string;
  stageUnlockedPlus1: string;
  clearBonus: string;
  bossBounty: string;
  dailyBonus: string;
  peakCombo: string;
  hits: string;
  reward: string;
  extraLife: string;
  next: string;
  // Game Over
  bossRush: string;
  endlessMode: string;
  dailyModifierRun: string;
  gameOver: string;
  dailyBountyEarned: string;
  finalScore: string;
  bricks: string;
  bosses: string;
  newHighScore: string;
  saveScore: string;
  scoreSaved: string;
  playAgain: string;
  scores: string;
  medals: string;
  menu: string;
  // Settings Drawer
  audioSection: string;
  soundEffects: string;
  test: string;
  muted: string;
  synthwaveMusic: string;
  visualsSection: string;
  screenShake: string;
  off: string;
  colorblindShapes: string;
  colorblindDesc: string;
  crtScanlines: string;
  scanlinesDesc: string;
  resetDefaults: string;
  done: string;
  // Common actions/states
  close: string;
  cancel: string;
  confirm: string;
  locked: string;
  owned: string;
  equipped: string;
  equip: string;
  unequip: string;
  remove: string;
  active: string;
  earned: string;
  claimed: string;
  claim: string;
  inProgress: string;
  emptySlot: string;
  slotsFull: string;
  buy: string;
  needMore: string;
  key: string;
  slot: string;
  cooldown: string;
  // Daily Modal
  dailyResetsIn: string;
  dailyDesc: string;
  hazard: string;
  boost: string;
  stage3Bounty: string;
  claimedToday: string;
  dailyStreakLabel: string;
  day: string;
  days: string;
  scoreMultiplier: string;
  dailyFootNote: string;
  dailyRankings: string;
  startDailyRun: string;
  // Mutators Modal
  weeklyMutators: string;
  rotatesIn: string;
  weeklyDesc: string;
  activeForEndless: string;
  tapToEnable: string;
  endlessCoinBonus: string;
  clearAll: string;
  saveAndClose: string;
  startEndless: string;
  // Trophy Room
  trophyRoom: string;
  trophiesClaimed: string;
  readyToClaim: string;
  trophyDesc: string;
  achievements: string;
  paddleDecals: string;
  readyToEquip: string;
  lifetime: string;
  peak: string;
  // Collection Modal
  powersCollection: string;
  powersEquipped: string;
  activeLoadout: string;
  combosSpeedUp: string;
  skins: string;
  earnMedalFirst: string;
  collectionFooter: string;
  // Stage Select
  stageSelect: string;
  stageSelectDesc: string;
  escalatingBosses: string;
  reachStage5Desc: string;
  playBossRush: string;
  unlockedUpTo: string;
  boss: string;
  // Leaderboard
  localHighScores: string;
  endless: string;
  today: string;
  allDays: string;
  noScoresYet: string;
  claimTopSpot: string;
  rank: string;
  player: string;
  date: string;
  clearAllPrompt: string;
  clearScores: string;
  top10PerMode: string;
  // Perk Draft
  chooseUpgrade: string;
  pickOnePerk: string;
  rankLabel: string;
  equipUpgrade: string;
  // Monetization & Store
  store: string;
  reviveWithAd: string;
  reviveDesc: string;
  doubleCoinsWithAd: string;
  coinsDoubled: string;
  watchAd: string;
  dailyAdChest: string;
  dailyAdChestDesc: string;
  dailyLimitReached: string;
  claimsLeftToday: string;
  coinPacks: string;
  bestValue: string;
  includesPower: string;
  demoPurchase: string;
  buyPack: string;
  demoStoreNote: string;
  supportGame: string;
  supportGameDesc: string;
  supportConfigHint: string;
  adPreviewKicker: string;
  adTitleRevive: string;
  adTitleDoubleCoins: string;
  adTitleDailyCoins: string;
  adPlayingPreview: string;
  adRewardReady: string;
  adCompleted: string;
  adPreviewNote: string;
  claimReward: string;
  cancelNoReward: string;
  adCancelledNotice: string;
  adFailedNotice: string;
  bundleGrantedNotice: string;
  payWithMercadoPago: string;
  sendTipWithMp: string;
  creatingPayment: string;
  mpWaitingTitle: string;
  mpWaitingDesc: string;
  openMercadoPago: string;
  checkPaymentNow: string;
  mpApprovedPack: string;
  mpApprovedTip: string;
  mpRejectedNotice: string;
  mpNotConfiguredHint: string;
  collaborateWithMp: string;
  tipAmountLabel: string;
  simKicker: string;
  simTitle: string;
  simDesc: string;
  simStatusPending: string;
  simTipSummary: string;
  simNoRealCharge: string;
  simApproveBtn: string;
  simRejectBtn: string;
  simLeavePendingBtn: string;
  simProcessing: string;
  simOpenBtn: string;
  simBadgeNote: string;
  installApp: string;
  installOnIOS: string;
  iosGuideTitle: string;
  iosGuideStep1: string;
  iosGuideStep2: string;
  iosGuideStep3: string;
  offlineBanner: string;
  // Cloud save
  cloudSaveTitle: string;
  cloudSaveDesc: string;
  cloudSignInGoogle: string;
  cloudAccount: string;
  cloudSignOut: string;
  cloudSyncNow: string;
  cloudSyncing: string;
  cloudSynced: string;
  cloudReceiptsTitle: string;
  cloudReceiptTip: string;
  cloudQuotaError: string;
  cloudSyncError: string;
  cloudPopupError: string;
}

export const UI_STRINGS: Record<Locale, UIStrings> = {
  es: {
    language: 'Idioma',
    chooseLanguage: 'Elegir idioma',
    playGame: 'Jugar',
    dailyRun: 'Diario',
    mutators: 'Desafíos',
    stages: 'Niveles',
    powers: 'Poderes',
    trophies: 'Trofeos',
    ready: 'listos',
    leaderboard: 'Clasificación',
    best: 'Récord',
    stageUnlocked: 'Nivel',
    bossRushReady: 'Duelo de Jefes listo',
    reachStage5BossRush: 'Llega al Nivel 5 para Duelo de Jefes',
    dayStreak: 'días de racha',
    tagline:
      'Rompe bloques, activa combos y mejoras tras cada jefe, desbloquea aspectos y vence a cinco jefes distintos.',
    controlsDrag: 'Arrastrar',
    controlsMove: 'Mover',
    controlsTap: 'Tocar',
    controlsLaunchFire: 'Lanzar y disparar',
    controlsCornerButtons: 'Botones en esquina',
    controlsStartLaunch: 'Iniciar y lanzar',
    controlsPowers: 'Poderes',
    controlsDash: 'Impulso',
    controlsPause: 'Pausa',
    controlsDoubleTap: 'Botón / 2× Toque',
    controlsClick: 'Clic',
    controlsSpace: 'Espacio',
    touchNote:
      'Compatible vertical y horizontal · Arrastra donde quieras para moverte',
    desktopNote:
      'Ratón / Táctil compatible · Doble toque para impulso · M / N audio',
    score: 'Puntos',
    coins: 'Monedas',
    stage: 'Nivel',
    wave: 'Oleada',
    daily: 'Diario',
    fever: 'Fiebre',
    overdrive: 'Sobrecarga',
    combo: 'Combo',
    phase: 'Fase',
    dodge: '¡Esquiva!',
    balls: 'bolas',
    dashReady: 'Impulso listo',
    dashCharging: 'Cargando impulso',
    livesRemaining: 'vidas restantes',
    settings: 'Ajustes',
    music: 'Música',
    audio: 'Audio',
    pause: 'Pausa',
    resume: 'Reanudar',
    muteAudio: 'Silenciar audio',
    unmuteAudio: 'Activar audio',
    muteMusic: 'Silenciar música',
    enableMusic: 'Activar música',
    paused: 'En pausa',
    bossWave: 'Oleada Jefe',
    dailyStage: 'Nivel Diario',
    restartRun: 'Reiniciar partida',
    mainMenu: 'Menú principal',
    bossDefeated: 'Jefe derrotado',
    stageComplete: 'Nivel completado',
    clear: 'superado',
    bossRushUnlocked: '¡Modo Duelo de Jefes desbloqueado!',
    dailyBountyClaimed: 'Recompensa diaria reclamada',
    stageUnlockedPlus1: '+1 Nivel desbloqueado',
    clearBonus: 'Bono de nivel',
    bossBounty: 'Recompensa jefe',
    dailyBonus: 'Bono diario',
    peakCombo: 'Combo máximo',
    hits: 'golpes',
    reward: 'Recompensa',
    extraLife: '+1 Vida extra',
    next: 'Siguiente',
    bossRush: 'Duelo de Jefes',
    endlessMode: 'Modo Infinito',
    dailyModifierRun: 'Partida Diaria',
    gameOver: 'Fin de la partida',
    dailyBountyEarned: 'Recompensa diaria ganada',
    finalScore: 'Puntuación final',
    bricks: 'Ladrillos',
    bosses: 'Jefes',
    newHighScore: 'Nuevo récord — Escribe tu nombre',
    saveScore: 'Guardar',
    scoreSaved: 'Puntuación guardada en la tabla local.',
    playAgain: 'Jugar de nuevo',
    scores: 'Récords',
    medals: 'Medallas',
    menu: 'Menú',
    audioSection: 'Audio',
    soundEffects: 'Efectos de sonido',
    test: 'Probar',
    muted: 'Silencio',
    synthwaveMusic: 'Música de fondo',
    visualsSection: 'Visuales y accesibilidad',
    screenShake: 'Vibración de pantalla',
    off: 'No',
    colorblindShapes: 'Símbolos para daltonismo',
    colorblindDesc: 'Agrega símbolos geométricos a cada tipo de ladrillo.',
    crtScanlines: 'Efecto retro (líneas)',
    scanlinesDesc: 'Líneas horizontales suaves estilo máquina recreativa.',
    resetDefaults: 'Restablecer',
    done: 'Listo',
    close: 'Cerrar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    locked: 'Bloqueado',
    owned: 'Obtenido',
    equipped: 'Equipado',
    equip: 'Equipar',
    unequip: 'Quitar',
    remove: 'Quitar',
    active: 'Activo',
    earned: 'Obtenida',
    claimed: 'Reclamado',
    claim: 'Reclamar',
    inProgress: 'En curso',
    emptySlot: 'Ranura vacía',
    slotsFull: '3 ranuras llenas',
    buy: 'Comprar',
    needMore: 'Faltan',
    key: 'Tecla',
    slot: 'Ranura',
    cooldown: 'recarga',
    dailyResetsIn: 'Se reinicia en',
    dailyDesc: 'Nivel diario fijo con 3 modificadores activos · Jefe cada',
    hazard: 'Peligro',
    boost: 'Mejora',
    stage3Bounty: 'Recompensa Jefe Nivel 3',
    claimedToday: 'Reclamado hoy',
    dailyStreakLabel: 'Racha diaria',
    day: 'día',
    days: 'días',
    scoreMultiplier: 'Multiplicador',
    dailyFootNote:
      'Completa 3 partidas diarias para la medalla Atacante Diario y el aspecto Ocaso Neón.',
    dailyRankings: 'Ranking diario',
    startDailyRun: 'Iniciar Diario',
    weeklyMutators: 'Desafíos Semanales',
    rotatesIn: 'Cambian en',
    weeklyDesc:
      'Reglas opcionales del Modo Infinito · Combínalas para ganar más monedas',
    activeForEndless: 'Activo en Infinito',
    tapToEnable: 'Toca para activar',
    endlessCoinBonus: 'Bono de monedas en Infinito',
    clearAll: 'Quitar todos',
    saveAndClose: 'Guardar y cerrar',
    startEndless: 'Iniciar Infinito',
    trophyRoom: 'Sala de Trofeos',
    trophiesClaimed: 'Trofeos reclamados',
    readyToClaim: 'listos para reclamar',
    trophyDesc:
      'Completa hitos acumulados para ganar monedas extra y calcomanías para tu barra',
    achievements: 'Logros',
    paddleDecals: 'Calcomanías',
    readyToEquip: 'Lista para equipar en cualquier aspecto',
    lifetime: 'Total',
    peak: 'máx',
    powersCollection: 'Poderes y Colección',
    powersEquipped: 'poderes equipados',
    activeLoadout: 'Equipamiento activo (Teclas 1, 2, 3)',
    combosSpeedUp: 'Los combos aceleran la recarga',
    skins: 'Aspectos',
    earnMedalFirst: 'Consigue la medalla primero',
    collectionFooter: 'Caen monedas raras de ladrillos y jefes (+3 por jefe).',
    stageSelect: 'Seleccionar nivel',
    stageSelectDesc:
      'Empieza desde cualquier nivel alcanzado · Un jefe cada 5 niveles',
    escalatingBosses: 'Jefes seguidos cada vez más difíciles',
    reachStage5Desc: 'Llega al Nivel 5 en Infinito para desbloquear Duelo de Jefes.',
    playBossRush: 'Jugar Duelo de Jefes',
    unlockedUpTo: 'Desbloqueado hasta Nivel',
    boss: 'Jefe',
    localHighScores: 'Récords Locales',
    endless: 'Infinito',
    today: 'Hoy',
    allDays: 'Todos',
    noScoresYet: 'Aún no hay récords en este modo',
    claimTopSpot: 'Completa una partida para aparecer aquí.',
    rank: 'Pos.',
    player: 'Jugador',
    date: 'Fecha',
    clearAllPrompt: '¿Borrar todos los récords?',
    clearScores: 'Borrar',
    top10PerMode: 'Top 10 por modo',
    chooseUpgrade: 'Elige una mejora',
    pickOnePerk: 'Escoge una mejora acumulable para el resto de la partida.',
    rankLabel: 'Rango',
    equipUpgrade: 'Equipar mejora',
    store: 'Tienda',
    reviveWithAd: 'Revivir viendo anuncio (+1 vida)',
    reviveDesc: 'Sigue en este mismo nivel · 1 vez por partida',
    doubleCoinsWithAd: 'Duplicar monedas (anuncio)',
    coinsDoubled: 'Monedas duplicadas',
    watchAd: 'Ver anuncio',
    dailyAdChest: 'Cofre diario gratis',
    dailyAdChestDesc: 'Mira un anuncio corto para ganar +40 monedas al instante.',
    dailyLimitReached: 'Límite diario completado',
    claimsLeftToday: 'restantes hoy',
    coinPacks: 'Paquetes opcionales',
    bestValue: 'Mejor opción',
    includesPower: 'Incluye poder',
    demoPurchase: 'Probar gratis (demo)',
    buyPack: 'Obtener',
    demoStoreNote:
      'Modo prueba: no se cobra dinero real. Los pagos y anuncios reales se activan al publicar el juego.',
    supportGame: 'Apoyar el juego',
    supportGameDesc: '¿Te gusta el juego? Puedes dejar una propina para futuras mejoras.',
    supportConfigHint: 'Enlace de apoyo pendiente de configurar.',
    adPreviewKicker: 'Anuncio con recompensa · Vista previa',
    adTitleRevive: 'Revivir en la partida',
    adTitleDoubleCoins: 'Duplicar monedas',
    adTitleDailyCoins: 'Cofre de monedas',
    adPlayingPreview: 'Mostrando vista previa del anuncio...',
    adRewardReady: '¡Recompensa lista!',
    adCompleted: 'Completado',
    adPreviewNote:
      'Vista previa de ejemplo: al publicar el juego aquí se verá un anuncio real.',
    claimReward: 'Reclamar recompensa',
    cancelNoReward: 'Cancelar (sin recompensa)',
    adCancelledNotice: 'Anuncio cancelado · No se otorgó recompensa.',
    adFailedNotice: 'El anuncio no está disponible ahora. Intenta más tarde.',
    bundleGrantedNotice: 'Paquete de prueba acreditado',
    payWithMercadoPago: 'Pagar con Mercado Pago',
    sendTipWithMp: 'Enviar propina',
    creatingPayment: 'Preparando pago...',
    mpWaitingTitle: 'Esperando confirmación de pago',
    mpWaitingDesc:
      'Completa el pago en Mercado Pago. Cuando se apruebe, se acredita solo en esta pantalla.',
    openMercadoPago: 'Abrir Mercado Pago',
    checkPaymentNow: 'Verificar ahora',
    mpApprovedPack: '¡Pago aprobado! Paquete acreditado',
    mpApprovedTip: '¡Muchas gracias por tu apoyo en Mercado Pago!',
    mpRejectedNotice: 'El pago fue cancelado o rechazado.',
    mpNotConfiguredHint:
      'Para cobrar automático en tu cuenta, agrega tus credenciales de Mercado Pago en los secretos del servidor.',
    collaborateWithMp: 'Colaborar con Mercado Pago',
    tipAmountLabel: 'Elegir monto para colaborar',
    simKicker: 'Prueba ficticia · Sin cobro real',
    simTitle: 'Simulador Mercado Pago',
    simDesc:
      'Elegí cómo querés resolver esta orden de prueba para verificar el recorrido completo del servidor.',
    simStatusPending: 'Pendiente',
    simTipSummary: 'Colaboración para el creador (sin monedas extra)',
    simNoRealCharge:
      'No se cobra dinero real ni se muestran datos bancarios. Al cargar tus claves reales, este simulador se desactiva solo.',
    simApproveBtn: 'Simular pago aprobado',
    simRejectBtn: 'Simular pago rechazado',
    simLeavePendingBtn: 'Dejar pendiente y cerrar',
    simProcessing: 'Procesando...',
    simOpenBtn: 'Abrir simulador',
    simBadgeNote: 'Modo simulación activo: sin cobros reales mientras falten tus claves.',
    installApp: 'Instalar juego',
    installOnIOS: 'Instalar en iPhone',
    iosGuideTitle: 'Instalar en iPhone o iPad',
    iosGuideStep1: 'Tocá el botón Compartir en la barra de Safari.',
    iosGuideStep2: 'Bajá y elegí «Agregar a inicio».',
    iosGuideStep3: 'Confirmá con «Agregar» para tener el ícono en tu pantalla.',
    offlineBanner: 'Sin conexión — Podés seguir jugando; los pagos necesitan internet.',
    cloudSaveTitle: 'Guardado en la nube',
    cloudSaveDesc: 'Conectá tu cuenta de Google para respaldar tu progreso y tus comprobantes de Mercado Pago entre celular y PC.',
    cloudSignInGoogle: 'Guardar en la nube (Google)',
    cloudAccount: 'Cuenta de Google',
    cloudSignOut: 'Cerrar sesión',
    cloudSyncNow: 'Sincronizar ahora',
    cloudSyncing: 'Guardando...',
    cloudSynced: 'Al día',
    cloudReceiptsTitle: 'Comprobantes confirmados',
    cloudReceiptTip: 'Colaboración Mercado Pago',
    cloudQuotaError: 'Se alcanzó el límite gratuito diario de guardado en la nube. Tu progreso sigue seguro en este dispositivo.',
    cloudSyncError: 'No se pudo sincronizar con la nube. Revisá tu conexión e intentá de nuevo.',
    cloudPopupError: 'No se pudo abrir el inicio de sesión con Google. Verificá que las ventanas emergentes estén permitidas.',
  },
  en: {
    language: 'Language',
    chooseLanguage: 'Choose language',
    playGame: 'Play Game',
    dailyRun: 'Daily Run',
    mutators: 'Mutators',
    stages: 'Stages',
    powers: 'Powers',
    trophies: 'Trophies',
    ready: 'Ready',
    leaderboard: 'Leaderboard',
    best: 'Best',
    stageUnlocked: 'Stage',
    bossRushReady: 'Boss Rush ready',
    reachStage5BossRush: 'Reach Stage 5 for Boss Rush',
    dayStreak: '-day streak',
    tagline:
      'Chain combos into Fever Overdrive, draft upgrades after bosses, unlock skins and medals, and conquer five distinct boss encounters.',
    controlsDrag: 'Drag',
    controlsMove: 'Move',
    controlsTap: 'Tap',
    controlsLaunchFire: 'Launch & Fire',
    controlsCornerButtons: 'Corner buttons',
    controlsStartLaunch: 'Start & Launch',
    controlsPowers: 'Powers',
    controlsDash: 'Dash',
    controlsPause: 'Pause',
    controlsDoubleTap: 'Button / 2× Tap',
    controlsClick: 'Click',
    controlsSpace: 'Space',
    touchNote:
      'Supports portrait & landscape · Drag anywhere to steer with thumb offset',
    desktopNote:
      'Mouse / Touch drag supported · Double-tap to dash · M / N toggle audio',
    score: 'Score',
    coins: 'Coins',
    stage: 'Stage',
    wave: 'Wave',
    daily: 'Daily',
    fever: 'Fever',
    overdrive: 'Overdrive',
    combo: 'Combo',
    phase: 'Phase',
    dodge: 'Dodge!',
    balls: 'balls',
    dashReady: 'Dash ready',
    dashCharging: 'Dash charging',
    livesRemaining: 'lives remaining',
    settings: 'Settings',
    music: 'Music',
    audio: 'Audio',
    pause: 'Pause',
    resume: 'Resume',
    muteAudio: 'Mute audio',
    unmuteAudio: 'Unmute audio',
    muteMusic: 'Mute music',
    enableMusic: 'Enable music',
    paused: 'Paused',
    bossWave: 'Boss Wave',
    dailyStage: 'Daily Stage',
    restartRun: 'Restart Run',
    mainMenu: 'Main Menu',
    bossDefeated: 'Boss Defeated',
    stageComplete: 'Stage Complete',
    clear: 'Clear',
    bossRushUnlocked: 'Boss Rush mode unlocked!',
    dailyBountyClaimed: 'Daily Bounty claimed',
    stageUnlockedPlus1: '+1 Stage Unlocked',
    clearBonus: 'Clear Bonus',
    bossBounty: 'Boss Bounty',
    dailyBonus: 'Daily Bonus',
    peakCombo: 'Peak Combo',
    hits: 'hits',
    reward: 'Reward',
    extraLife: '+1 Extra Life',
    next: 'Next',
    bossRush: 'Boss Rush',
    endlessMode: 'Endless Mode',
    dailyModifierRun: 'Daily Modifier Run',
    gameOver: 'Game Over',
    dailyBountyEarned: 'Daily Bounty earned',
    finalScore: 'Final Score',
    bricks: 'Bricks',
    bosses: 'Bosses',
    newHighScore: 'New High Score — Enter Your Name',
    saveScore: 'Save Score',
    scoreSaved: 'Score saved to local leaderboard.',
    playAgain: 'Play Again',
    scores: 'Scores',
    medals: 'Medals',
    menu: 'Menu',
    audioSection: 'Audio',
    soundEffects: 'Sound Effects',
    test: 'Test',
    muted: 'Muted',
    synthwaveMusic: 'Synthwave Music',
    visualsSection: 'Visuals & Accessibility',
    screenShake: 'Screen Shake',
    off: 'Off',
    colorblindShapes: 'Colorblind Shapes',
    colorblindDesc: 'Adds distinct geometric symbols inside brick types.',
    crtScanlines: 'CRT Scanlines',
    scanlinesDesc: 'Subtle horizontal arcade monitor lines over the arena.',
    resetDefaults: 'Reset Defaults',
    done: 'Done',
    close: 'Close',
    cancel: 'Cancel',
    confirm: 'Confirm',
    locked: 'Locked',
    owned: 'Owned',
    equipped: 'Equipped',
    equip: 'Equip',
    unequip: 'Unequip',
    remove: 'Remove',
    active: 'Active',
    earned: 'Earned',
    claimed: 'Claimed',
    claim: 'Claim',
    inProgress: 'In progress',
    emptySlot: 'Empty slot',
    slotsFull: '3 slots full',
    buy: 'Buy',
    needMore: 'Need',
    key: 'Key',
    slot: 'Slot',
    cooldown: 'cooldown',
    dailyResetsIn: 'Resets in',
    dailyDesc: 'Fixed daily stage layout with 3 active modifiers · Boss every',
    hazard: 'Hazard',
    boost: 'Boost',
    stage3Bounty: 'Stage 3 Boss Bounty',
    claimedToday: 'Claimed today',
    dailyStreakLabel: 'Daily Streak',
    day: 'day',
    days: 'days',
    scoreMultiplier: 'Score Multiplier',
    dailyFootNote:
      'Complete 3 daily runs for the Daily Striker medal and Neon Dusk skin.',
    dailyRankings: 'Daily Rankings',
    startDailyRun: 'Start Daily Run',
    weeklyMutators: 'Weekly Mutators',
    rotatesIn: 'Rotates in',
    weeklyDesc:
      'Optional Endless Mode challenges · Stack mutators to boost every coin drop and boss payout',
    activeForEndless: 'Active for Endless',
    tapToEnable: 'Tap to enable',
    endlessCoinBonus: 'Endless Coin Bonus',
    clearAll: 'Clear All',
    saveAndClose: 'Save & Close',
    startEndless: 'Start Endless',
    trophyRoom: 'Trophy Room',
    trophiesClaimed: 'Trophies Claimed',
    readyToClaim: 'Ready to Claim',
    trophyDesc:
      'Complete lifetime milestones to earn bonus coins and custom paddle decals',
    achievements: 'Achievements',
    paddleDecals: 'Paddle Decals',
    readyToEquip: 'Ready to equip on any skin',
    lifetime: 'Lifetime',
    peak: 'peak',
    powersCollection: 'Powers & Collection',
    powersEquipped: 'powers equipped',
    activeLoadout: 'Active Loadout (Keys 1, 2, 3 in play)',
    combosSpeedUp: 'Cooldowns speed up with combos',
    skins: 'Skins',
    earnMedalFirst: 'Earn medal first',
    collectionFooter: 'Rare coins drop from bricks and bosses (+3 per boss).',
    stageSelect: 'Stage Select',
    stageSelectDesc:
      'Start from any stage you have reached · Bosses appear every 5 stages',
    escalatingBosses: 'Back-to-back escalating bosses',
    reachStage5Desc: 'Reach Stage 5 in Endless mode to unlock Boss Rush.',
    playBossRush: 'Play Boss Rush',
    unlockedUpTo: 'Unlocked up to Stage',
    boss: 'Boss',
    localHighScores: 'Local High Scores',
    endless: 'Endless',
    today: 'Today',
    allDays: 'All Days',
    noScoresYet: 'No scores yet in this mode',
    claimTopSpot: 'Finish a run to claim the top spot on this device.',
    rank: 'Rank',
    player: 'Player',
    date: 'Date',
    clearAllPrompt: 'Clear all saved scores?',
    clearScores: 'Clear Scores',
    top10PerMode: 'Top 10 per mode',
    chooseUpgrade: 'Choose an Upgrade',
    pickOnePerk: 'Pick one stackable perk for the rest of this run.',
    rankLabel: 'Rank',
    equipUpgrade: 'Equip Upgrade',
    store: 'Store',
    reviveWithAd: 'Revive with Ad (+1 Life)',
    reviveDesc: 'Continue this stage · 1 per run',
    doubleCoinsWithAd: '2× Coins (Ad)',
    coinsDoubled: 'Coins doubled',
    watchAd: 'Watch Ad',
    dailyAdChest: 'Free Daily Chest',
    dailyAdChestDesc: 'Watch a short rewarded ad to earn +40 coins immediately.',
    dailyLimitReached: 'Daily limit reached',
    claimsLeftToday: 'left today',
    coinPacks: 'Optional Coin Packs',
    bestValue: 'Best value',
    includesPower: 'Includes power',
    demoPurchase: 'Preview pack (demo)',
    buyPack: 'Get Pack',
    demoStoreNote:
      'Preview mode with no real charges. Set your Stripe / Ko-fi URLs or connect the portal / mobile store SDK to go live.',
    supportGame: 'Support the Game',
    supportGameDesc: 'Enjoying Prism Breaker? Leave a tip to support future updates.',
    supportConfigHint: 'Set VITE_SUPPORT_URL (Ko-fi / Stripe) to enable this link.',
    adPreviewKicker: 'Rewarded Ad · Preview',
    adTitleRevive: 'Revive This Run',
    adTitleDoubleCoins: 'Double Coins',
    adTitleDailyCoins: 'Daily Coin Chest',
    adPlayingPreview: 'Playing ad preview...',
    adRewardReady: 'Reward ready!',
    adCompleted: 'Completed',
    adPreviewNote:
      'On Poki, CrazyGames, or mobile (AdMob), the real rewarded video plays here.',
    claimReward: 'Claim Reward',
    cancelNoReward: 'Cancel (no reward)',
    adCancelledNotice: 'Ad cancelled · No reward granted.',
    adFailedNotice: 'Ad unavailable right now. Please try again later.',
    bundleGrantedNotice: 'Demo pack credited',
    payWithMercadoPago: 'Pay with Mercado Pago',
    sendTipWithMp: 'Send tip',
    creatingPayment: 'Preparing payment...',
    mpWaitingTitle: 'Waiting for payment confirmation',
    mpWaitingDesc:
      'Finish paying in Mercado Pago. Once approved, rewards credit automatically here.',
    openMercadoPago: 'Open Mercado Pago',
    checkPaymentNow: 'Check now',
    mpApprovedPack: 'Payment approved! Pack credited',
    mpApprovedTip: 'Thank you so much for supporting the game!',
    mpRejectedNotice: 'Payment was cancelled or rejected.',
    mpNotConfiguredHint:
      'To collect real payments automatically, add your Mercado Pago credentials in server secrets.',
    collaborateWithMp: 'Support with Mercado Pago',
    tipAmountLabel: 'Choose support amount',
    simKicker: 'Test simulation · No real charge',
    simTitle: 'Mercado Pago Simulator',
    simDesc:
      'Choose how to resolve this test order to verify the full server payment flow.',
    simStatusPending: 'Pending',
    simTipSummary: 'Creator support tip (no extra coins)',
    simNoRealCharge:
      'No real money is charged and no bank details are shown. Adding real keys automatically disables this simulator.',
    simApproveBtn: 'Simulate approved payment',
    simRejectBtn: 'Simulate rejected payment',
    simLeavePendingBtn: 'Leave pending & close',
    simProcessing: 'Processing...',
    simOpenBtn: 'Open simulator',
    simBadgeNote: 'Simulation mode active: no real charges while live keys are unset.',
    installApp: 'Install Game',
    installOnIOS: 'Install on iPhone',
    iosGuideTitle: 'Install on iPhone or iPad',
    iosGuideStep1: 'Tap the Share button in Safari toolbar.',
    iosGuideStep2: 'Scroll down and tap "Add to Home Screen".',
    iosGuideStep3: 'Tap "Add" to place the game icon on your screen.',
    offlineBanner: 'Offline — You can keep playing; payments require internet.',
    cloudSaveTitle: 'Cloud Save',
    cloudSaveDesc: 'Connect your Google account to back up progress and confirmed Mercado Pago receipts across devices.',
    cloudSignInGoogle: 'Save to Cloud (Google)',
    cloudAccount: 'Google Account',
    cloudSignOut: 'Sign out',
    cloudSyncNow: 'Sync now',
    cloudSyncing: 'Saving...',
    cloudSynced: 'Synced',
    cloudReceiptsTitle: 'Confirmed Receipts',
    cloudReceiptTip: 'Mercado Pago Support',
    cloudQuotaError: 'Daily free cloud save quota reached. Your progress remains safely stored on this device.',
    cloudSyncError: 'Could not sync with the cloud. Check your connection and try again.',
    cloudPopupError: 'Could not open Google sign-in. Please allow pop-ups and try again.',
  },
  fr: {
    language: 'Langue',
    chooseLanguage: 'Choisir la langue',
    playGame: 'Jouer',
    dailyRun: 'Quotidien',
    mutators: 'Mutateurs',
    stages: 'Niveaux',
    powers: 'Pouvoirs',
    trophies: 'Trophées',
    ready: 'prêts',
    leaderboard: 'Classement',
    best: 'Record',
    stageUnlocked: 'Niveau',
    bossRushReady: 'Boss Rush prêt',
    reachStage5BossRush: 'Atteins le Niveau 5 pour Boss Rush',
    dayStreak: 'jours de série',
    tagline:
      'Enchaîne les combos en Surchauffe, choisis des améliorations après chaque boss, débloque apparences et médailles.',
    controlsDrag: 'Glisser',
    controlsMove: 'Bouger',
    controlsTap: 'Toucher',
    controlsLaunchFire: 'Lancer et tirer',
    controlsCornerButtons: 'Boutons en coin',
    controlsStartLaunch: 'Lancer la balle',
    controlsPowers: 'Pouvoirs',
    controlsDash: 'Élan',
    controlsPause: 'Pause',
    controlsDoubleTap: 'Bouton / 2× Tap',
    controlsClick: 'Clic',
    controlsSpace: 'Espace',
    touchNote:
      'Portrait et paysage compatibles · Glisse n’importe où pour diriger',
    desktopNote:
      'Souris / Tactile compatible · Double tap pour élan · M / N audio',
    score: 'Score',
    coins: 'Pièces',
    stage: 'Niveau',
    wave: 'Vague',
    daily: 'Quotidien',
    fever: 'Fièvre',
    overdrive: 'Surchauffe',
    combo: 'Combo',
    phase: 'Phase',
    dodge: 'Esquive !',
    balls: 'billes',
    dashReady: 'Élan prêt',
    dashCharging: 'Élan en charge',
    livesRemaining: 'vies restantes',
    settings: 'Paramètres',
    music: 'Musique',
    audio: 'Audio',
    pause: 'Pause',
    resume: 'Reprendre',
    muteAudio: 'Couper le son',
    unmuteAudio: 'Activer le son',
    muteMusic: 'Couper la musique',
    enableMusic: 'Activer la musique',
    paused: 'En pause',
    bossWave: 'Vague Boss',
    dailyStage: 'Niveau Quotidien',
    restartRun: 'Recommencer',
    mainMenu: 'Menu principal',
    bossDefeated: 'Boss vaincu',
    stageComplete: 'Niveau terminé',
    clear: 'réussi',
    bossRushUnlocked: 'Mode Boss Rush débloqué !',
    dailyBountyClaimed: 'Prime quotidienne réclamée',
    stageUnlockedPlus1: '+1 Niveau débloqué',
    clearBonus: 'Bonus niveau',
    bossBounty: 'Prime boss',
    dailyBonus: 'Bonus quotidien',
    peakCombo: 'Combo max',
    hits: 'coups',
    reward: 'Récompense',
    extraLife: '+1 Vie extra',
    next: 'Suivant',
    bossRush: 'Boss Rush',
    endlessMode: 'Mode Infini',
    dailyModifierRun: 'Défi Quotidien',
    gameOver: 'Partie terminée',
    dailyBountyEarned: 'Prime quotidienne gagnée',
    finalScore: 'Score final',
    bricks: 'Briques',
    bosses: 'Boss',
    newHighScore: 'Nouveau record — Entre ton nom',
    saveScore: 'Sauver',
    scoreSaved: 'Score enregistré dans le classement local.',
    playAgain: 'Rejouer',
    scores: 'Scores',
    medals: 'Médailles',
    menu: 'Menu',
    audioSection: 'Audio',
    soundEffects: 'Effets sonores',
    test: 'Tester',
    muted: 'Muet',
    synthwaveMusic: 'Musique Synthwave',
    visualsSection: 'Visuels et accessibilité',
    screenShake: 'Secousses d’écran',
    off: 'Non',
    colorblindShapes: 'Symboles daltoniens',
    colorblindDesc: 'Ajoute des formes géométriques sur chaque type de brique.',
    crtScanlines: 'Lignes CRT',
    scanlinesDesc: 'Fines lignes horizontales style borne arcade.',
    resetDefaults: 'Réinitialiser',
    done: 'OK',
    close: 'Fermer',
    cancel: 'Annuler',
    confirm: 'Confirmer',
    locked: 'Verrouillé',
    owned: 'Possédé',
    equipped: 'Équipé',
    equip: 'Équiper',
    unequip: 'Retirer',
    remove: 'Retirer',
    active: 'Actif',
    earned: 'Obtenue',
    claimed: 'Réclamé',
    claim: 'Réclamer',
    inProgress: 'En cours',
    emptySlot: 'Emplacement vide',
    slotsFull: '3 emplacements pleins',
    buy: 'Acheter',
    needMore: 'Manque',
    key: 'Touche',
    slot: 'Slot',
    cooldown: 'recharge',
    dailyResetsIn: 'Réinitialisation dans',
    dailyDesc: 'Niveau quotidien fixe avec 3 modificateurs · Boss tous les',
    hazard: 'Danger',
    boost: 'Bonus',
    stage3Bounty: 'Prime Boss Niveau 3',
    claimedToday: 'Réclamé aujourd’hui',
    dailyStreakLabel: 'Série quotidienne',
    day: 'jour',
    days: 'jours',
    scoreMultiplier: 'Multiplicateur',
    dailyFootNote:
      'Termine 3 défis quotidiens pour la médaille Frappeur Quotidien et l’apparence Crépuscule Néon.',
    dailyRankings: 'Classement du jour',
    startDailyRun: 'Lancer le défi',
    weeklyMutators: 'Mutateurs Hebdo',
    rotatesIn: 'Rotation dans',
    weeklyDesc:
      'Défis optionnels du Mode Infini · Cumule les mutateurs pour multiplier chaque pièce',
    activeForEndless: 'Actif en Infini',
    tapToEnable: 'Toucher pour activer',
    endlessCoinBonus: 'Bonus de pièces Infini',
    clearAll: 'Tout effacer',
    saveAndClose: 'Enregistrer',
    startEndless: 'Lancer Infini',
    trophyRoom: 'Salle des Trophées',
    trophiesClaimed: 'Trophées réclamés',
    readyToClaim: 'à réclamer',
    trophyDesc:
      'Atteins des paliers cumulés pour gagner des pièces et des autocollants de raquette',
    achievements: 'Succès',
    paddleDecals: 'Autocollants',
    readyToEquip: 'Prêt à équiper sur toute apparence',
    lifetime: 'Total',
    peak: 'max',
    powersCollection: 'Pouvoirs et Collection',
    powersEquipped: 'pouvoirs équipés',
    activeLoadout: 'Équipement actif (Touches 1, 2, 3)',
    combosSpeedUp: 'Les combos accélèrent la recharge',
    skins: 'Apparences',
    earnMedalFirst: 'Débloque la médaille d’abord',
    collectionFooter: 'Pièces rares lâchées par briques et boss (+3 par boss).',
    stageSelect: 'Choix du niveau',
    stageSelectDesc:
      'Reprends à tout niveau atteint · Un boss tous les 5 niveaux',
    escalatingBosses: 'Boss consécutifs de plus en plus forts',
    reachStage5Desc: 'Atteins le Niveau 5 en Infini pour débloquer Boss Rush.',
    playBossRush: 'Jouer Boss Rush',
    unlockedUpTo: 'Débloqué jusqu’au Niveau',
    boss: 'Boss',
    localHighScores: 'Meilleurs Scores Locaux',
    endless: 'Infini',
    today: 'Aujourd’hui',
    allDays: 'Tous',
    noScoresYet: 'Aucun score dans ce mode',
    claimTopSpot: 'Termine une partie pour prendre la première place.',
    rank: 'Rang',
    player: 'Joueur',
    date: 'Date',
    clearAllPrompt: 'Effacer tous les scores ?',
    clearScores: 'Effacer',
    top10PerMode: 'Top 10 par mode',
    chooseUpgrade: 'Choisis une amélioration',
    pickOnePerk: 'Choisis un bonus cumulable pour le reste de la partie.',
    rankLabel: 'Rang',
    equipUpgrade: 'Équiper',
    store: 'Boutique',
    reviveWithAd: 'Revivre avec pub (+1 vie)',
    reviveDesc: 'Reprendre ce niveau · 1 par partie',
    doubleCoinsWithAd: 'Pièces x2 (pub)',
    coinsDoubled: 'Pièces doublées',
    watchAd: 'Voir la pub',
    dailyAdChest: 'Coffre quotidien gratuit',
    dailyAdChestDesc: 'Regarde une courte pub pour gagner +40 pièces tout de suite.',
    dailyLimitReached: 'Limite du jour atteinte',
    claimsLeftToday: 'restants aujourd’hui',
    coinPacks: 'Packs optionnels',
    bestValue: 'Meilleure offre',
    includesPower: 'Inclut le pouvoir',
    demoPurchase: 'Tester le pack (démo)',
    buyPack: 'Obtenir',
    demoStoreNote:
      'Mode aperçu sans paiement réel. Configure tes liens Stripe / Ko-fi ou connecte le SDK du portail ou store mobile.',
    supportGame: 'Soutenir le jeu',
    supportGameDesc: 'Tu aimes Prism Breaker ? Offre un café pour les futures mises à jour.',
    supportConfigHint: 'Ajoute VITE_SUPPORT_URL (Ko-fi / Stripe) pour activer ce lien.',
    adPreviewKicker: 'Publicité récompensée · Aperçu',
    adTitleRevive: 'Revivre dans la partie',
    adTitleDoubleCoins: 'Doubler les pièces',
    adTitleDailyCoins: 'Coffre de pièces',
    adPlayingPreview: 'Lecture de la publicité...',
    adRewardReady: 'Récompense prête !',
    adCompleted: 'Terminé',
    adPreviewNote:
      'Sur Poki, CrazyGames ou mobile (AdMob), la vraie publicité s’affichera ici.',
    claimReward: 'Réclamer',
    cancelNoReward: 'Annuler (sans récompense)',
    adCancelledNotice: 'Pub annulée · Aucune récompense.',
    adFailedNotice: 'Publicité indisponible. Réessaie plus tard.',
    bundleGrantedNotice: 'Pack démo crédité',
    payWithMercadoPago: 'Payer avec Mercado Pago',
    sendTipWithMp: 'Envoyer un pourboire',
    creatingPayment: 'Préparation du paiement...',
    mpWaitingTitle: 'En attente de confirmation',
    mpWaitingDesc:
      'Termine le paiement sur Mercado Pago. Une fois validé, la récompense arrive automatiquement.',
    openMercadoPago: 'Ouvrir Mercado Pago',
    checkPaymentNow: 'Vérifier maintenant',
    mpApprovedPack: 'Paiement approuvé ! Pack crédité',
    mpApprovedTip: 'Merci beaucoup pour ton soutien !',
    mpRejectedNotice: 'Le paiement a été annulé ou refusé.',
    mpNotConfiguredHint:
      'Pour encaisser automatiquement, ajoute tes identifiants Mercado Pago dans les secrets du serveur.',
    collaborateWithMp: 'Soutenir via Mercado Pago',
    tipAmountLabel: 'Choisir un montant',
    simKicker: 'Test fictif · Sans frais réels',
    simTitle: 'Simulateur Mercado Pago',
    simDesc:
      'Choisis l’issue de cette commande de test pour vérifier tout le parcours serveur.',
    simStatusPending: 'En attente',
    simTipSummary: 'Soutien au créateur (sans pièces extra)',
    simNoRealCharge:
      'Aucun argent réel n’est débité. Dès que les vraies clés sont ajoutées, ce simulateur se désactive.',
    simApproveBtn: 'Simuler paiement approuvé',
    simRejectBtn: 'Simuler paiement refusé',
    simLeavePendingBtn: 'Laisser en attente',
    simProcessing: 'Traitement...',
    simOpenBtn: 'Ouvrir le simulateur',
    simBadgeNote: 'Mode simulation actif : aucun débit réel sans clés actives.',
    installApp: 'Installer le jeu',
    installOnIOS: 'Installer sur iPhone',
    iosGuideTitle: 'Installer sur iPhone ou iPad',
    iosGuideStep1: 'Appuie sur le bouton Partager dans Safari.',
    iosGuideStep2: 'Fais défiler et choisis « Sur l’écran d’accueil ».',
    iosGuideStep3: 'Confirme avec « Ajouter » pour créer l’icône.',
    offlineBanner: 'Hors ligne — Tu peux jouer ; les paiements demandent internet.',
    cloudSaveTitle: 'Sauvegarde cloud',
    cloudSaveDesc: 'Connecte ton compte Google pour sauvegarder ta progression et tes reçus Mercado Pago.',
    cloudSignInGoogle: 'Sauvegarder (Google)',
    cloudAccount: 'Compte Google',
    cloudSignOut: 'Se déconnecter',
    cloudSyncNow: 'Synchroniser',
    cloudSyncing: 'Enregistrement...',
    cloudSynced: 'À jour',
    cloudReceiptsTitle: 'Reçus confirmés',
    cloudReceiptTip: 'Soutien Mercado Pago',
    cloudQuotaError: 'Quota quotidien gratuit atteint. Ta progression reste enregistrée sur cet appareil.',
    cloudSyncError: 'Impossible de synchroniser avec le cloud. Vérifie ta connexion.',
    cloudPopupError: 'Impossible d’ouvrir la connexion Google. Autorise les fenêtres pop-up.',
  },
  pt: {
    language: 'Idioma',
    chooseLanguage: 'Escolher idioma',
    playGame: 'Jogar',
    dailyRun: 'Diário',
    mutators: 'Mutadores',
    stages: 'Fases',
    powers: 'Poderes',
    trophies: 'Troféus',
    ready: 'prontos',
    leaderboard: 'Placar',
    best: 'Recorde',
    stageUnlocked: 'Fase',
    bossRushReady: 'Boss Rush pronto',
    reachStage5BossRush: 'Chegue à Fase 5 para Boss Rush',
    dayStreak: 'dias seguidos',
    tagline:
      'Encadeie combos até Sobrecarga, escolha melhorias após chefes, desbloqueie visuais e medalhas.',
    controlsDrag: 'Arrastar',
    controlsMove: 'Mover',
    controlsTap: 'Tocar',
    controlsLaunchFire: 'Lançar e atirar',
    controlsCornerButtons: 'Botões no canto',
    controlsStartLaunch: 'Iniciar e lançar',
    controlsPowers: 'Poderes',
    controlsDash: 'Impulso',
    controlsPause: 'Pausa',
    controlsDoubleTap: 'Botão / 2× Toque',
    controlsClick: 'Clique',
    controlsSpace: 'Espaço',
    touchNote:
      'Suporta vertical e horizontal · Arraste em qualquer lugar para guiar',
    desktopNote:
      'Mouse / Toque compatível · Toque duplo para impulso · M / N áudio',
    score: 'Pontos',
    coins: 'Moedas',
    stage: 'Fase',
    wave: 'Onda',
    daily: 'Diário',
    fever: 'Febre',
    overdrive: 'Sobrecarga',
    combo: 'Combo',
    phase: 'Fase',
    dodge: 'Desvie!',
    balls: 'bolas',
    dashReady: 'Impulso pronto',
    dashCharging: 'Carregando impulso',
    livesRemaining: 'vidas restantes',
    settings: 'Ajustes',
    music: 'Música',
    audio: 'Áudio',
    pause: 'Pausa',
    resume: 'Continuar',
    muteAudio: 'Silenciar áudio',
    unmuteAudio: 'Ativar áudio',
    muteMusic: 'Silenciar música',
    enableMusic: 'Ativar música',
    paused: 'Pausado',
    bossWave: 'Onda Chefe',
    dailyStage: 'Fase Diária',
    restartRun: 'Reiniciar',
    mainMenu: 'Menu principal',
    bossDefeated: 'Chefe derrotado',
    stageComplete: 'Fase concluída',
    clear: 'concluída',
    bossRushUnlocked: 'Modo Boss Rush desbloqueado!',
    dailyBountyClaimed: 'Recompensa diária resgatada',
    stageUnlockedPlus1: '+1 Fase desbloqueada',
    clearBonus: 'Bônus de fase',
    bossBounty: 'Recompensa chefe',
    dailyBonus: 'Bônus diário',
    peakCombo: 'Combo máx.',
    hits: 'acertos',
    reward: 'Recompensa',
    extraLife: '+1 Vida extra',
    next: 'Próxima',
    bossRush: 'Boss Rush',
    endlessMode: 'Modo Infinito',
    dailyModifierRun: 'Corrida Diária',
    gameOver: 'Fim de jogo',
    dailyBountyEarned: 'Recompensa diária ganha',
    finalScore: 'Pontuação final',
    bricks: 'Blocos',
    bosses: 'Chefes',
    newHighScore: 'Novo recorde — Digite seu nome',
    saveScore: 'Salvar',
    scoreSaved: 'Pontuação salva no placar local.',
    playAgain: 'Jogar novamente',
    scores: 'Placar',
    medals: 'Medalhas',
    menu: 'Menu',
    audioSection: 'Áudio',
    soundEffects: 'Efeitos sonoros',
    test: 'Testar',
    muted: 'Mudo',
    synthwaveMusic: 'Música Synthwave',
    visualsSection: 'Visuais e acessibilidade',
    screenShake: 'Tremor de tela',
    off: 'Não',
    colorblindShapes: 'Símbolos para daltônicos',
    colorblindDesc: 'Adiciona símbolos geométricos em cada tipo de bloco.',
    crtScanlines: 'Linhas CRT',
    scanlinesDesc: 'Linhas horizontais sutis estilo fliperama.',
    resetDefaults: 'Restaurar',
    done: 'Pronto',
    close: 'Fechar',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    locked: 'Bloqueado',
    owned: 'Obtido',
    equipped: 'Equipado',
    equip: 'Equipar',
    unequip: 'Remover',
    remove: 'Remover',
    active: 'Ativo',
    earned: 'Conquistada',
    claimed: 'Resgatado',
    claim: 'Resgatar',
    inProgress: 'Em progresso',
    emptySlot: 'Espaço vazio',
    slotsFull: '3 espaços cheios',
    buy: 'Comprar',
    needMore: 'Faltam',
    key: 'Tecla',
    slot: 'Slot',
    cooldown: 'recarga',
    dailyResetsIn: 'Reinicia em',
    dailyDesc: 'Layout diário fixo com 3 modificadores ativos · Chefe a cada',
    hazard: 'Perigo',
    boost: 'Bônus',
    stage3Bounty: 'Recompensa Chefe Fase 3',
    claimedToday: 'Resgatado hoje',
    dailyStreakLabel: 'Sequência diária',
    day: 'dia',
    days: 'dias',
    scoreMultiplier: 'Multiplicador',
    dailyFootNote:
      'Complete 3 corridas diárias para a medalha Atacante Diário e visual Crepúsculo Neon.',
    dailyRankings: 'Ranking diário',
    startDailyRun: 'Iniciar Diário',
    weeklyMutators: 'Mutadores Semanais',
    rotatesIn: 'Alterna em',
    weeklyDesc:
      'Desafios opcionais do Modo Infinito · Combine mutadores para multiplicar cada moeda',
    activeForEndless: 'Ativo no Infinito',
    tapToEnable: 'Toque para ativar',
    endlessCoinBonus: 'Bônus de moedas no Infinito',
    clearAll: 'Limpar tudo',
    saveAndClose: 'Salvar e fechar',
    startEndless: 'Iniciar Infinito',
    trophyRoom: 'Sala de Troféus',
    trophiesClaimed: 'Troféus resgatados',
    readyToClaim: 'prontos para resgate',
    trophyDesc:
      'Complete marcos acumulados para ganhar moedas extras e adesivos para sua barra',
    achievements: 'Conquistas',
    paddleDecals: 'Adesivos',
    readyToEquip: 'Pronto para equipar em qualquer visual',
    lifetime: 'Total',
    peak: 'máx',
    powersCollection: 'Poderes e Coleção',
    powersEquipped: 'poderes equipados',
    activeLoadout: 'Equipamento ativo (Teclas 1, 2, 3)',
    combosSpeedUp: 'Combos aceleram a recarga',
    skins: 'Visuais',
    earnMedalFirst: 'Conquiste a medalha primeiro',
    collectionFooter: 'Moedas raras caem de blocos e chefes (+3 por chefe).',
    stageSelect: 'Selecionar fase',
    stageSelectDesc:
      'Comece em qualquer fase alcançada · Um chefe a cada 5 fases',
    escalatingBosses: 'Chefes consecutivos cada vez mais difíceis',
    reachStage5Desc: 'Chegue à Fase 5 no Infinito para liberar Boss Rush.',
    playBossRush: 'Jogar Boss Rush',
    unlockedUpTo: 'Liberado até a Fase',
    boss: 'Chefe',
    localHighScores: 'Recordes Locais',
    endless: 'Infinito',
    today: 'Hoje',
    allDays: 'Todos',
    noScoresYet: 'Nenhum recorde neste modo ainda',
    claimTopSpot: 'Conclua uma partida para liderar este dispositivo.',
    rank: 'Pos.',
    player: 'Jogador',
    date: 'Data',
    clearAllPrompt: 'Apagar todos os recordes?',
    clearScores: 'Apagar',
    top10PerMode: 'Top 10 por modo',
    chooseUpgrade: 'Escolha uma melhoria',
    pickOnePerk: 'Escolha um benefício acumulável para o resto da partida.',
    rankLabel: 'Nível',
    equipUpgrade: 'Equipar melhoria',
    store: 'Loja',
    reviveWithAd: 'Reviver com anúncio (+1 vida)',
    reviveDesc: 'Continuar esta fase · 1 por partida',
    doubleCoinsWithAd: 'Moedas 2× (anúncio)',
    coinsDoubled: 'Moedas dobradas',
    watchAd: 'Ver anúncio',
    dailyAdChest: 'Baú diário grátis',
    dailyAdChestDesc: 'Assista a um anúncio curto para ganhar +40 moedas na hora.',
    dailyLimitReached: 'Limite diário atingido',
    claimsLeftToday: 'restantes hoje',
    coinPacks: 'Pacotes opcionais',
    bestValue: 'Melhor valor',
    includesPower: 'Inclui poder',
    demoPurchase: 'Testar pacote (demo)',
    buyPack: 'Obter',
    demoStoreNote:
      'Modo prévia sem cobranças reais. Configure seus links Stripe / Ko-fi ou conecte o SDK do portal ou loja mobile.',
    supportGame: 'Apoiar o jogo',
    supportGameDesc: 'Curtiu o Prism Breaker? Deixe uma gorjeta para futuras novidades.',
    supportConfigHint: 'Defina VITE_SUPPORT_URL (Ko-fi / Stripe) para ativar este link.',
    adPreviewKicker: 'Anúncio premiado · Prévia',
    adTitleRevive: 'Reviver na partida',
    adTitleDoubleCoins: 'Dobrar moedas',
    adTitleDailyCoins: 'Baú de moedas',
    adPlayingPreview: 'Reproduzindo prévia do anúncio...',
    adRewardReady: 'Recompensa pronta!',
    adCompleted: 'Concluído',
    adPreviewNote:
      'No Poki, CrazyGames ou mobile (AdMob), o anúncio real será exibido aqui.',
    claimReward: 'Resgatar',
    cancelNoReward: 'Cancelar (sem prêmio)',
    adCancelledNotice: 'Anúncio cancelado · Nenhuma recompensa.',
    adFailedNotice: 'Anúncio indisponível agora. Tente novamente mais tarde.',
    bundleGrantedNotice: 'Pacote demo creditado',
    payWithMercadoPago: 'Pagar com Mercado Pago',
    sendTipWithMp: 'Enviar gorjeta',
    creatingPayment: 'Preparando pagamento...',
    mpWaitingTitle: 'Aguardando confirmação',
    mpWaitingDesc:
      'Conclua o pagamento no Mercado Pago. Quando aprovado, será creditado automaticamente.',
    openMercadoPago: 'Abrir Mercado Pago',
    checkPaymentNow: 'Verificar agora',
    mpApprovedPack: 'Pagamento aprovado! Pacote creditado',
    mpApprovedTip: 'Muito obrigado pelo seu apoio!',
    mpRejectedNotice: 'O pagamento foi cancelado ou recusado.',
    mpNotConfiguredHint:
      'Para receber automaticamente, adicione suas credenciais do Mercado Pago nos segredos do servidor.',
    collaborateWithMp: 'Apoiar com Mercado Pago',
    tipAmountLabel: 'Escolher valor',
    simKicker: 'Teste fictício · Sem cobrança real',
    simTitle: 'Simulador Mercado Pago',
    simDesc:
      'Escolha como concluir este pedido de teste para verificar todo o fluxo do servidor.',
    simStatusPending: 'Pendente',
    simTipSummary: 'Apoio ao criador (sem moedas extras)',
    simNoRealCharge:
      'Nenhum valor real é cobrado. Ao configurar as chaves reais, este simulador é desativado automaticamente.',
    simApproveBtn: 'Simular pagamento aprovado',
    simRejectBtn: 'Simular pagamento recusado',
    simLeavePendingBtn: 'Deixar pendente e fechar',
    simProcessing: 'Processando...',
    simOpenBtn: 'Abrir simulador',
    simBadgeNote: 'Modo simulação ativo: sem cobranças reais enquanto faltam chaves.',
    installApp: 'Instalar jogo',
    installOnIOS: 'Instalar no iPhone',
    iosGuideTitle: 'Instalar no iPhone ou iPad',
    iosGuideStep1: 'Toque no botão Compartilhar na barra do Safari.',
    iosGuideStep2: 'Role e toque em «Adicionar à Tela de Início».',
    iosGuideStep3: 'Confirme em «Adicionar» para criar o ícone do jogo.',
    offlineBanner: 'Sem internet — Você pode jogar; pagamentos precisam de conexão.',
    cloudSaveTitle: 'Salvamento na nuvem',
    cloudSaveDesc: 'Conecte sua conta Google para salvar seu progresso e comprovantes do Mercado Pago.',
    cloudSignInGoogle: 'Salvar na nuvem (Google)',
    cloudAccount: 'Conta Google',
    cloudSignOut: 'Sair',
    cloudSyncNow: 'Sincronizar agora',
    cloudSyncing: 'Salvando...',
    cloudSynced: 'Atualizado',
    cloudReceiptsTitle: 'Comprovantes confirmados',
    cloudReceiptTip: 'Apoio Mercado Pago',
    cloudQuotaError: 'Limite diário gratuito atingido. Seu progresso continua salvo neste dispositivo.',
    cloudSyncError: 'Não foi possível sincronizar com a nuvem. Verifique sua conexão.',
    cloudPopupError: 'Não foi possível abrir o login com Google. Permita pop-ups e tente novamente.',
  },
};

export const COIN_PACK_I18N: Record<
  Locale,
  Record<'starterCoins' | 'prismChest' | 'blazeBundle', { name: string; description: string }>
> = {
  es: {
    starterCoins: {
      name: 'Puñado de Monedas',
      description: 'Impulso rápido para desbloquear tu próximo poder o aspecto.',
    },
    prismChest: {
      name: 'Cofre Prisma',
      description: 'Reserva ideal para equipar hasta 3 poderes activos y aspectos.',
    },
    blazeBundle: {
      name: 'Paquete Iniciación',
      description: 'Monedas extra más el poder Triple Cometa desbloqueado al instante.',
    },
  },
  en: {
    starterCoins: {
      name: 'Coin Pouch',
      description: 'A quick boost toward your next active power or paddle skin.',
    },
    prismChest: {
      name: 'Prism Chest',
      description: 'Great value reserve for unlocking active powers and skins.',
    },
    blazeBundle: {
      name: 'Starter Bundle',
      description: 'Bonus coins plus instant unlock of the Triple Comet power.',
    },
  },
  fr: {
    starterCoins: {
      name: 'Bourse de Pièces',
      description: 'Un coup de pouce rapide pour ton prochain pouvoir ou skin.',
    },
    prismChest: {
      name: 'Coffre Prisme',
      description: 'Réserve idéale pour débloquer pouvoirs actifs et apparences.',
    },
    blazeBundle: {
      name: 'Pack Départ',
      description: 'Pièces bonus plus le pouvoir Triple Comète débloqué.',
    },
  },
  pt: {
    starterCoins: {
      name: 'Bolsa de Moedas',
      description: 'Impulso rápido para seu próximo poder ou visual.',
    },
    prismChest: {
      name: 'Baú Prisma',
      description: 'Ótima reserva para liberar poderes ativos e visuais.',
    },
    blazeBundle: {
      name: 'Pacote Inicial',
      description: 'Moedas extras mais desbloqueio imediato do Triplo Cometa.',
    },
  },
};

export interface LocalizedPair {
  name: string;
  description?: string;
}

export const POWER_I18N: Record<Locale, Record<ActivePowerId, { name: string; description: string }>> = {
  es: {
    cometVolley: { name: 'Triple Cometa', description: 'Lanza 3 esferas ardientes en abanico que atraviesan todo hasta el techo.' },
    aegisDome: { name: 'Domo Aegis', description: 'Genera +2 cargas de Escudo y destruye proyectiles enemigos.' },
    prismBolt: { name: 'Rayo Prisma', description: 'Dispara una columna vertical de rayos que vaporiza ladrillos.' },
    chronoFreeze: { name: 'Pulso Crono', description: 'Ralentiza jefes, disparos y bolas un 45% durante 7 segundos.' },
    solarBarrage: { name: 'Tormenta Láser', description: 'Barre la arena con 5 haces ascendentes perforantes.' },
    singularity: { name: 'Singularidad', description: 'Abre un vórtice que atrae chispas e inflige gran daño en área.' },
  },
  en: {
    cometVolley: { name: 'Triple Comet', description: 'Launches 3 burning spheres in different directions that pierce everything to the top wall.' },
    aegisDome: { name: 'Aegis Dome', description: 'Generates +2 Energy Shield charges and clears incoming enemy projectiles below mid.' },
    prismBolt: { name: 'Prism Bolt', description: 'Fires a wide vertical lightning column from your paddle that vaporizes bricks.' },
    chronoFreeze: { name: 'Chrono Pulse', description: 'Slows bosses, enemy bolts, and balls by 45% for 7 seconds.' },
    solarBarrage: { name: 'Laser Storm', description: 'Sweeps 5 ascending piercing laser beams across the arena.' },
    singularity: { name: 'Singularity', description: 'Opens an imploding vortex in the upper arena dealing heavy area damage.' },
  },
  fr: {
    cometVolley: { name: 'Triple Comète', description: 'Lance 3 sphères brûlantes qui traversent tout jusqu’au haut.' },
    aegisDome: { name: 'Dôme Aegis', description: 'Génère +2 charges de Bouclier et détruit les tirs ennemis.' },
    prismBolt: { name: 'Éclair Prisme', description: 'Tire une colonne verticale d’éclairs vaporisant les briques.' },
    chronoFreeze: { name: 'Pulso Chrono', description: 'Ralentit boss, tirs et billes de 45% pendant 7 secondes.' },
    solarBarrage: { name: 'Tempête Laser', description: 'Envoie 5 rayons ascendants perforants à travers l’arène.' },
    singularity: { name: 'Singularité', description: 'Ouvre un vortex qui inflige de lourds dégâts de zone.' },
  },
  pt: {
    cometVolley: { name: 'Triplo Cometa', description: 'Lança 3 esferas flamejantes que perfuram tudo até o topo.' },
    aegisDome: { name: 'Domo Aegis', description: 'Gera +2 cargas de Escudo e limpa projéteis inimigos.' },
    prismBolt: { name: 'Raio Prisma', description: 'Dispara uma coluna vertical de raios que vaporiza blocos.' },
    chronoFreeze: { name: 'Pulso Crono', description: 'Desacelera chefes, tiros e bolas em 45% por 7 segundos.' },
    solarBarrage: { name: 'Tempestade Laser', description: 'Dispara 5 feixes ascendentes perfurantes pela arena.' },
    singularity: { name: 'Singularidade', description: 'Abre um vórtice com alto dano em área no topo.' },
  },
};

export const SKIN_I18N: Record<Locale, Record<SkinId, { name: string; unlockHint: string }>> = {
  es: {
    prismCyan: { name: 'Cian Prisma', unlockHint: 'Predeterminado' },
    solarFlare: { name: 'Llamarada Solar', unlockHint: 'Medalla Rompefiebre · 80 monedas' },
    crimsonPulse: { name: 'Pulso Carmesí', unlockHint: 'Medalla Cazajefes · 110 monedas' },
    ultraviolet: { name: 'Ultravioleta', unlockHint: 'Medalla Maestro Prisma · 140 monedas' },
    glacierVector: { name: 'Vector Glaciar', unlockHint: 'Medalla Leyenda Arcade · 210 monedas' },
    neonDusk: { name: 'Ocaso Neón', unlockHint: 'Medalla Atacante Diario · 160 monedas' },
  },
  en: {
    prismCyan: { name: 'Prism Cyan', unlockHint: 'Default' },
    solarFlare: { name: 'Solar Flare', unlockHint: 'Fever Breaker medal · 80 coins' },
    crimsonPulse: { name: 'Crimson Pulse', unlockHint: 'Boss Slayer medal · 110 coins' },
    ultraviolet: { name: 'Ultraviolet', unlockHint: 'Prism Master medal · 140 coins' },
    glacierVector: { name: 'Glacier Vector', unlockHint: 'Arcade Legend medal · 210 coins' },
    neonDusk: { name: 'Neon Dusk', unlockHint: 'Daily Striker medal · 160 coins' },
  },
  fr: {
    prismCyan: { name: 'Cyan Prisme', unlockHint: 'Par défaut' },
    solarFlare: { name: 'Éruption Solaire', unlockHint: 'Médaille Brise-Fièvre · 80 pièces' },
    crimsonPulse: { name: 'Pouls Carmin', unlockHint: 'Médaille Tueur de Boss · 110 pièces' },
    ultraviolet: { name: 'Ultraviolet', unlockHint: 'Médaille Maître Prisme · 140 pièces' },
    glacierVector: { name: 'Vecteur Glacier', unlockHint: 'Médaille Légende Arcade · 210 pièces' },
    neonDusk: { name: 'Crépuscule Néon', unlockHint: 'Médaille Frappeur Quotidien · 160 pièces' },
  },
  pt: {
    prismCyan: { name: 'Ciano Prisma', unlockHint: 'Padrão' },
    solarFlare: { name: 'Chama Solar', unlockHint: 'Medalha Quebra-Febre · 80 moedas' },
    crimsonPulse: { name: 'Pulso Carmesim', unlockHint: 'Medalha Caça-Chefes · 110 moedas' },
    ultraviolet: { name: 'Ultravioleta', unlockHint: 'Medalha Mestre Prisma · 140 moedas' },
    glacierVector: { name: 'Vetor Glacial', unlockHint: 'Medalha Lenda Arcade · 210 moedas' },
    neonDusk: { name: 'Crepúsculo Neon', unlockHint: 'Medalha Atacante Diário · 160 moedas' },
  },
};

export const MEDAL_I18N: Record<Locale, Record<MedalId, { name: string; description: string }>> = {
  es: {
    firstBreak: { name: 'Primer Golpe', description: 'Supera el Nivel 3 en modo Infinito.' },
    prismMaster: { name: 'Maestro Prisma', description: 'Rompe 15 ladrillos Prisma en una partida.' },
    comboSurge: { name: 'Oleada de Combo', description: 'Alcanza una racha de 45 combos.' },
    feverBreaker: { name: 'Rompefiebre', description: 'Activa Sobrecarga Fiebre 4 veces en una partida.' },
    bossSlayer: { name: 'Cazajefes', description: 'Derrota a 5 jefes en total.' },
    stormChaser: { name: 'Cazatormentas', description: 'Derrota a 6 jefes en una sola partida.' },
    stageFive: { name: 'Veterano Vanguardia', description: 'Llega al Nivel 10 en modo Infinito.' },
    legendTier: { name: 'Leyenda Arcade', description: 'Consigue 120,000+ puntos en una partida.' },
    dailyChallenger: { name: 'Atacante Diario', description: 'Completa 3 partidas diarias en días distintos.' },
    dailyStreak: { name: 'Pulso Constante', description: 'Mantén una racha diaria de 7 días.' },
  },
  en: {
    firstBreak: { name: 'First Break', description: 'Clear Stage 3 in Endless mode.' },
    prismMaster: { name: 'Prism Master', description: 'Shatter 15 Prism Splitter bricks in one run.' },
    comboSurge: { name: 'Combo Surge', description: 'Reach a 45-hit combo streak.' },
    feverBreaker: { name: 'Fever Breaker', description: 'Trigger Fever Overdrive 4 times in one run.' },
    bossSlayer: { name: 'Boss Slayer', description: 'Defeat 5 bosses across your runs.' },
    stormChaser: { name: 'Storm Chaser', description: 'Defeat 6 bosses in a single run.' },
    stageFive: { name: 'Vanguard Veteran', description: 'Reach Stage 10 in Endless mode.' },
    legendTier: { name: 'Arcade Legend', description: 'Score 120,000+ points in a single run.' },
    dailyChallenger: { name: 'Daily Striker', description: 'Complete 3 Daily Modifier runs on different days.' },
    dailyStreak: { name: 'Steady Pulse', description: 'Keep a 7-day Daily Run streak going.' },
  },
  fr: {
    firstBreak: { name: 'Premier Impact', description: 'Termine le Niveau 3 en mode Infini.' },
    prismMaster: { name: 'Maître Prisme', description: 'Brise 15 briques Prisme en une partie.' },
    comboSurge: { name: 'Vague de Combo', description: 'Atteins une série de 45 combos.' },
    feverBreaker: { name: 'Brise-Fièvre', description: 'Active la Surchauffe 4 fois en une partie.' },
    bossSlayer: { name: 'Tueur de Boss', description: 'Bats 5 boss au total.' },
    stormChaser: { name: 'Chasse-Tempête', description: 'Bats 6 boss en une seule partie.' },
    stageFive: { name: 'Vétéran Avant-Garde', description: 'Atteins le Niveau 10 en Infini.' },
    legendTier: { name: 'Légende Arcade', description: 'Marque 120 000+ points en une partie.' },
    dailyChallenger: { name: 'Frappeur Quotidien', description: 'Termine 3 défis quotidiens différents.' },
    dailyStreak: { name: 'Pouls Régulier', description: 'Tiens une série quotidienne de 7 jours.' },
  },
  pt: {
    firstBreak: { name: 'Primeiro Impacto', description: 'Conclua a Fase 3 no modo Infinito.' },
    prismMaster: { name: 'Mestre Prisma', description: 'Quebre 15 blocos Prisma em uma partida.' },
    comboSurge: { name: 'Surto de Combo', description: 'Alcance uma sequência de 45 combos.' },
    feverBreaker: { name: 'Quebra-Febre', description: 'Ative Sobrecarga 4 vezes em uma partida.' },
    bossSlayer: { name: 'Caça-Chefes', description: 'Derrote 5 chefes no total.' },
    stormChaser: { name: 'Caça-Tempestades', description: 'Derrote 6 chefes em uma só partida.' },
    stageFive: { name: 'Veterano Vanguarda', description: 'Chegue à Fase 10 no Infinito.' },
    legendTier: { name: 'Lenda Arcade', description: 'Faça 120.000+ pontos em uma partida.' },
    dailyChallenger: { name: 'Atacante Diário', description: 'Complete 3 corridas diárias em dias distintos.' },
    dailyStreak: { name: 'Pulso Constante', description: 'Mantenha uma sequência de 7 dias.' },
  },
};

export const PERK_I18N: Record<Locale, Record<PerkId, { name: string; description: string }>> = {
  es: {
    overclock: { name: 'Núcleo Sobrecargado', description: '+1 de daño extra contra ladrillos blindados, dorados y jefes.' },
    triBeam: { name: 'Ala Tri-Haz', description: 'Dispara un láser central extra y acelera la cadencia.' },
    arcCapacitor: { name: 'Condensador de Arco', description: 'Cada 4 ladrillos rotos lanza rayos a 2 ladrillos cercanos.' },
    aegisGen: { name: 'Generador Aegis', description: 'Empieza cada nivel con +1 carga de Escudo.' },
    thermalCharge: { name: 'Carga Térmica', description: 'La barra Fiebre carga 35% más rápido y dura +3 segundos.' },
    magneticRim: { name: 'Borde Magnético', description: 'Atrae cápsulas positivas y mejora su aparición.' },
    kineticFrame: { name: 'Marco Cinético', description: '+18px de ancho de barra y recarga de impulso 30% más rápida.' },
    prismResonance: { name: 'Resonancia Prisma', description: 'Los ladrillos Prisma generan una bola extra y duplican sus puntos.' },
  },
  en: {
    overclock: { name: 'Overclocked Core', description: '+1 bonus damage against armored, gold bricks, and bosses.' },
    triBeam: { name: 'Tri-Beam Wing', description: 'Fires an extra center laser bolt and speeds up laser rate.' },
    arcCapacitor: { name: 'Arc Capacitor', description: 'Every 4th brick break arcs chain lightning to 2 nearby bricks.' },
    aegisGen: { name: 'Aegis Generator', description: 'Start every stage and wave with +1 Energy Shield charge.' },
    thermalCharge: { name: 'Thermal Charge', description: 'Fever meter fills 35% faster and Overdrive lasts +3 seconds.' },
    magneticRim: { name: 'Magnetic Rim', description: 'Pulls falling capsules toward your paddle and boosts drop rate.' },
    kineticFrame: { name: 'Kinetic Frame', description: '+18px base paddle width and 30% faster Dash recharge.' },
    prismResonance: { name: 'Prism Resonance', description: 'Prism Splitters spawn an extra ball and double their shard points.' },
  },
  fr: {
    overclock: { name: 'Cœur Surchargé', description: '+1 dégât bonus contre briques blindées, dorées et boss.' },
    triBeam: { name: 'Aile Tri-Faisceau', description: 'Tire un laser central en plus et accélère la cadence.' },
    arcCapacitor: { name: 'Condensateur d’Arc', description: 'Toutes les 4 briques brisées, arc électrique sur 2 cibles.' },
    aegisGen: { name: 'Générateur Aegis', description: 'Commence chaque niveau avec +1 charge de Bouclier.' },
    thermalCharge: { name: 'Charge Thermique', description: 'La jauge Fièvre charge 35% plus vite et dure +3s.' },
    magneticRim: { name: 'Bord Magnétique', description: 'Attire les capsules positives et augmente leur taux.' },
    kineticFrame: { name: 'Cadre Cinétique', description: '+18px de largeur de raquette et élan 30% plus rapide.' },
    prismResonance: { name: 'Résonance Prisme', description: 'Les briques Prisme ajoutent une bille et doublent leurs points.' },
  },
  pt: {
    overclock: { name: 'Núcleo Overclock', description: '+1 de dano extra em blocos blindados, dourados e chefes.' },
    triBeam: { name: 'Asa Tri-Feixe', description: 'Dispara um laser central extra e acelera a cadência.' },
    arcCapacitor: { name: 'Capacitor de Arco', description: 'A cada 4 blocos quebrados, solta raios em 2 próximos.' },
    aegisGen: { name: 'Gerador Aegis', description: 'Comece cada fase com +1 carga de Escudo.' },
    thermalCharge: { name: 'Carga Térmica', description: 'A barra Febre carrega 35% mais rápido e dura +3s.' },
    magneticRim: { name: 'Borda Magnética', description: 'Atrai cápsulas positivas e aumenta sua taxa de queda.' },
    kineticFrame: { name: 'Quadro Cinético', description: '+18px na largura da barra e impulso 30% mais rápido.' },
    prismResonance: { name: 'Ressonância Prisma', description: 'Blocos Prisma criam uma bola extra e dobram os pontos.' },
  },
};

export const WEEKLY_MUTATOR_I18N: Record<Locale, Record<WeeklyMutatorId, { name: string; description: string }>> = {
  es: {
    glassBalls: { name: 'Bolas de Cristal', description: 'Empiezas con 2 vidas en vez de 3, pero las bolas hacen +1 daño extra.' },
    doubleHazards: { name: 'Doble Caída de Peligros', description: 'Las cápsulas negativas caen el doble de veces desde los ladrillos.' },
    zeroGravity: { name: 'Gravedad Cero', description: 'Cápsulas y monedas flotan lentamente; las bolas curvan con suavidad.' },
    armoredSurge: { name: 'Oleada Blindada', description: 'Los ladrillos normales aguantan +1 golpe extra en niveles infinitos.' },
  },
  en: {
    glassBalls: { name: 'Glass Balls', description: 'Start with 2 lives instead of 3, but balls deal +1 bonus damage.' },
    doubleHazards: { name: 'Double Hazard Drop Rate', description: 'Negative hazard capsules drop twice as often from bricks.' },
    zeroGravity: { name: 'Zero Gravity', description: 'Capsules and coins drift slowly; balls carry a floaty curve.' },
    armoredSurge: { name: 'Armored Surge', description: 'Standard bricks take +1 extra hit on Endless stages.' },
  },
  fr: {
    glassBalls: { name: 'Billes de Verre', description: 'Commence avec 2 vies au lieu de 3, mais +1 dégât bonus.' },
    doubleHazards: { name: 'Double Taux de Dangers', description: 'Les capsules négatives tombent deux fois plus souvent.' },
    zeroGravity: { name: 'Zéro Gravité', description: 'Capsules et pièces dérivent lentement; trajectoire flottante.' },
    armoredSurge: { name: 'Vague Blindée', description: 'Les briques standard demandent +1 coup en Infini.' },
  },
  pt: {
    glassBalls: { name: 'Bolas de Vidro', description: 'Comece com 2 vidas em vez de 3, mas com +1 de dano extra.' },
    doubleHazards: { name: 'Dobro de Perigos', description: 'Cápsulas negativas caem o dobro de vezes dos blocos.' },
    zeroGravity: { name: 'Gravidade Zero', description: 'Cápsulas e moedas flutuam devagar; curvas suaves na bola.' },
    armoredSurge: { name: 'Surto Blindado', description: 'Blocos normais levam +1 acerto extra no modo Infinito.' },
  },
};

export const DAILY_MOD_I18N: Record<Locale, Partial<Record<DailyModifierId, { name: string; description: string }>>> = {
  es: {
    velocityRush: { name: 'Velocidad Extrema', description: 'Las bolas viajan un 22% más rápido.' },
    narrowEdge: { name: 'Borde Estrecho', description: 'Tu barra base es un 22% más compacta.' },
    glassCannon: { name: 'Cañón de Cristal', description: 'Empiezas con 2 vidas pero infliges +1 daño.' },
    prismStorm: { name: 'Tormenta Prisma', description: 'Más ladrillos Prisma y +10% probabilidad de cápsula.' },
    solarFever: { name: 'Fiebre Solar', description: 'La barra Fiebre carga 50% más rápido.' },
    ironWall: { name: 'Muro de Hierro', description: 'Más ladrillos blindados y jefes más duros.' },
    twinStart: { name: 'Inicio Gemelo', description: 'Empiezas cada nivel con 2 bolas.' },
    magnetField: { name: 'Campo Magnético', description: 'Atrae cápsulas positivas y monedas.' },
    overclocked: { name: 'Sobrecarga Inicial', description: 'Empiezas con Núcleo Sobrecargado.' },
    arcSurge: { name: 'Pulso Eléctrico', description: 'Empiezas con Condensador de Arco.' },
  },
  en: {},
  fr: {
    velocityRush: { name: 'Vitesse Extrême', description: 'Les billes vont 22% plus vite.' },
    narrowEdge: { name: 'Bord Étroit', description: 'Ta raquette est 22% plus étroite.' },
    glassCannon: { name: 'Canon de Verre', description: '2 vies au départ mais +1 dégât.' },
    prismStorm: { name: 'Tempête Prisme', description: 'Plus de briques Prisme et +10% de capsules.' },
    solarFever: { name: 'Fièvre Solaire', description: 'La jauge Fièvre charge 50% plus vite.' },
    ironWall: { name: 'Mur de Fer', description: 'Plus de briques blindées et boss coriaces.' },
    twinStart: { name: 'Départ Double', description: 'Commence chaque niveau avec 2 billes.' },
    magnetField: { name: 'Champ Magnétique', description: 'Attire les capsules positives et pièces.' },
    overclocked: { name: 'Surcharge Initiale', description: 'Commence avec Cœur Surchargé.' },
    arcSurge: { name: 'Décharge d’Arc', description: 'Commence avec Condensateur d’Arc.' },
  },
  pt: {
    velocityRush: { name: 'Velocidade Extrema', description: 'As bolas ficam 22% mais rápidas.' },
    narrowEdge: { name: 'Borda Estreita', description: 'Sua barra base é 22% menor.' },
    glassCannon: { name: 'Canhão de Vidro', description: 'Comece com 2 vidas mas +1 dano.' },
    prismStorm: { name: 'Tempestade Prisma', description: 'Mais blocos Prisma e +10% cápsulas.' },
    solarFever: { name: 'Febre Solar', description: 'A barra Febre carrega 50% mais rápido.' },
    ironWall: { name: 'Muro de Ferro', description: 'Mais blocos blindados e chefes mais fortes.' },
    twinStart: { name: 'Início Duplo', description: 'Comece cada fase com 2 bolas.' },
    magnetField: { name: 'Campo Magnético', description: 'Atrai cápsulas positivas e moedas.' },
    overclocked: { name: 'Overclock Inicial', description: 'Comece com Núcleo Overclock.' },
    arcSurge: { name: 'Surto Elétrico', description: 'Comece com Capacitor de Arco.' },
  },
};

export const ACHIEVEMENT_I18N: Record<Locale, Record<AchievementId, { name: string; description: string; unitLabel: string }>> = {
  es: {
    brickBreaker10k: { name: 'Demolición', description: 'Rompe 10,000 ladrillos entre todas tus partidas.', unitLabel: 'ladrillos' },
    bossSurvivor10: { name: 'Veterano de Jefes', description: 'Sobrevive y derrota a 10 jefes en total.', unitLabel: 'jefes' },
    comboX16: { name: 'Sobrecarga Máxima', description: 'Alcanza un combo x16 (racha x8 + Fiebre).', unitLabel: 'x combo' },
    prismArchitect: { name: 'Arquitecto Prisma', description: 'Rompe 100 ladrillos Prisma en total.', unitLabel: 'prismas' },
    feverAddict: { name: 'As de Sobrecarga', description: 'Activa Sobrecarga Fiebre 25 veces en total.', unitLabel: 'fiebres' },
    coinHoarder: { name: 'Coleccionista Arcade', description: 'Reúne 500 monedas totales en tus partidas.', unitLabel: 'monedas' },
  },
  en: {
    brickBreaker10k: { name: 'Demolitionist', description: 'Break 10,000 Bricks across all runs.', unitLabel: 'bricks' },
    bossSurvivor10: { name: 'Boss Veteran', description: 'Survive and defeat 10 Bosses across all runs.', unitLabel: 'bosses' },
    comboX16: { name: 'Peak Overdrive', description: 'Achieve a x16 Combo multiplier (x8 streak + Fever).', unitLabel: 'x combo' },
    prismArchitect: { name: 'Prism Architect', description: 'Shatter 100 Prism Splitter bricks across all runs.', unitLabel: 'prisms' },
    feverAddict: { name: 'Overdrive Ace', description: 'Trigger Fever Overdrive 25 times across all runs.', unitLabel: 'fevers' },
    coinHoarder: { name: 'Arcade Collector', description: 'Collect 500 total Coins across all runs.', unitLabel: 'coins' },
  },
  fr: {
    brickBreaker10k: { name: 'Démolisseur', description: 'Brise 10 000 briques sur l’ensemble des parties.', unitLabel: 'briques' },
    bossSurvivor10: { name: 'Vétéran des Boss', description: 'Survis et bats 10 boss au total.', unitLabel: 'boss' },
    comboX16: { name: 'Surchauffe Ultime', description: 'Atteins un multiplicateur x16 (série x8 + Fièvre).', unitLabel: 'x combo' },
    prismArchitect: { name: 'Architecte Prisme', description: 'Brise 100 briques Prisme au total.', unitLabel: 'prismes' },
    feverAddict: { name: 'As de la Surchauffe', description: 'Active la Surchauffe 25 fois au total.', unitLabel: 'fièvres' },
    coinHoarder: { name: 'Collectionneur', description: 'Récolte 500 pièces au total.', unitLabel: 'pièces' },
  },
  pt: {
    brickBreaker10k: { name: 'Demolidor', description: 'Quebre 10.000 blocos em todas as partidas.', unitLabel: 'blocos' },
    bossSurvivor10: { name: 'Veterano de Chefes', description: 'Sobreviva e derrote 10 chefes no total.', unitLabel: 'chefes' },
    comboX16: { name: 'Sobrecarga Máxima', description: 'Alcance multiplicador x16 (combo x8 + Febre).', unitLabel: 'x combo' },
    prismArchitect: { name: 'Arquiteto Prisma', description: 'Quebre 100 blocos Prisma no total.', unitLabel: 'prismas' },
    feverAddict: { name: 'Ás da Sobrecarga', description: 'Ative Sobrecarga 25 vezes no total.', unitLabel: 'febres' },
    coinHoarder: { name: 'Colecionador Arcade', description: 'Reúna 500 moedas no total.', unitLabel: 'moedas' },
  },
};

export const DECAL_I18N: Record<Locale, Record<PaddleDecalId, { name: string; unlockHint: string }>> = {
  es: {
    none: { name: 'Casco Limpio', unlockHint: 'Predeterminado' },
    chevrons: { name: 'Galones de Peligro', unlockHint: 'Rompe 10,000 ladrillos' },
    twinFangs: { name: 'Colmillos Gemelos', unlockHint: 'Sobrevive a 10 jefes' },
    solarCrest: { name: 'Emblema Solar', unlockHint: 'Alcanza combo x16' },
    prismCore: { name: 'Núcleo Prismático', unlockHint: 'Rompe 100 ladrillos Prisma' },
    pulseWave: { name: 'Onda de Pulso', unlockHint: 'Activa Fiebre 25 veces' },
    starlightWing: { name: 'Ala Estelar', unlockHint: 'Reúne 500 monedas' },
  },
  en: {
    none: { name: 'Clean Hull', unlockHint: 'Default' },
    chevrons: { name: 'Hazard Chevrons', unlockHint: 'Break 10,000 Bricks' },
    twinFangs: { name: 'Twin Fangs', unlockHint: 'Survive 10 Bosses' },
    solarCrest: { name: 'Solar Crest', unlockHint: 'Achieve x16 Combo' },
    prismCore: { name: 'Prismatic Core', unlockHint: 'Shatter 100 Prism Bricks' },
    pulseWave: { name: 'Pulse Wave', unlockHint: 'Trigger Fever 25 Times' },
    starlightWing: { name: 'Starlight Wing', unlockHint: 'Earn 500 Total Coins' },
  },
  fr: {
    none: { name: 'Coque Épurée', unlockHint: 'Par défaut' },
    chevrons: { name: 'Chevrons Danger', unlockHint: 'Brise 10 000 briques' },
    twinFangs: { name: 'Crocs Jumeaux', unlockHint: 'Survis à 10 boss' },
    solarCrest: { name: 'Crête Solaire', unlockHint: 'Atteins combo x16' },
    prismCore: { name: 'Cœur Prismatique', unlockHint: 'Brise 100 briques Prisme' },
    pulseWave: { name: 'Onde de Pouls', unlockHint: 'Active la Fièvre 25 fois' },
    starlightWing: { name: 'Aile Stellaire', unlockHint: 'Récolte 500 pièces' },
  },
  pt: {
    none: { name: 'Casco Limpo', unlockHint: 'Padrão' },
    chevrons: { name: 'Divisas de Perigo', unlockHint: 'Quebre 10.000 blocos' },
    twinFangs: { name: 'Presas Gêmeas', unlockHint: 'Sobreviva a 10 chefes' },
    solarCrest: { name: 'Crista Solar', unlockHint: 'Alcance combo x16' },
    prismCore: { name: 'Núcleo Prismático', unlockHint: 'Quebre 100 blocos Prisma' },
    pulseWave: { name: 'Onda de Pulso', unlockHint: 'Ative a Febre 25 vezes' },
    starlightWing: { name: 'Asa Estelar', unlockHint: 'Reúna 500 moedas' },
  },
};

export const POWERUP_LABEL_I18N: Record<Locale, Record<PowerUpType, string>> = {
  es: {
    multiBall: 'Multibola',
    laser: 'Láser Doble',
    wide: 'Barra Ancha',
    slow: 'Bola Lenta',
    shield: 'Escudo',
    fireball: 'Bola de Fuego',
    shrink: 'Barra Pequeña',
    freeze: 'Barra Congelada',
    invert: 'Invertido',
    turbo: 'Velocidad Extrema',
  },
  en: {
    multiBall: 'Multi-Ball',
    laser: 'Twin Lasers',
    wide: 'Wide Paddle',
    slow: 'Slow Ball',
    shield: 'Energy Shield',
    fireball: 'Fireball',
    shrink: 'Shrink Paddle',
    freeze: 'Paddle Lock',
    invert: 'Reversed',
    turbo: 'Speed Surge',
  },
  fr: {
    multiBall: 'Multibille',
    laser: 'Double Laser',
    wide: 'Raquette Large',
    slow: 'Bille Lente',
    shield: 'Bouclier',
    fireball: 'Boule de Feu',
    shrink: 'Raquette Réduite',
    freeze: 'Raquette Bloquée',
    invert: 'Inversé',
    turbo: 'Turbo Danger',
  },
  pt: {
    multiBall: 'Multibola',
    laser: 'Laser Duplo',
    wide: 'Barra Larga',
    slow: 'Bola Lenta',
    shield: 'Escudo',
    fireball: 'Bola de Fogo',
    shrink: 'Barra Pequena',
    freeze: 'Barra Travada',
    invert: 'Invertido',
    turbo: 'Velocidade Alta',
  },
};

export const ENGINE_I18N: Record<
  Locale,
  {
    revived: string;
    wave: string;
    dailyBoss: string;
    dailyStage: string;
    bossStage: string;
    stage: string;
    feverOverdrive: string;
    prismSplit: string;
    dronesDeployed: string;
    phase2Overdrive: string;
    shieldSave: string;
    shieldAbsorbed: string;
    hit: string;
    dodged: string;
    lifeLeft: string;
    livesLeft: string;
    coin: string;
    coins: string;
    bonus: string;
    comboMax: string;
  }
> = {
  es: {
    revived: '+1 VIDA · REVIVISTE',
    wave: 'Oleada',
    dailyBoss: 'Jefe Diario',
    dailyStage: 'Nivel Diario',
    bossStage: 'Nivel de Jefe',
    stage: 'Nivel',
    feverOverdrive: 'Sobrecarga Fiebre · x2',
    prismSplit: 'DIVISIÓN PRISMA',
    dronesDeployed: 'DRONES DESPLEGADOS',
    phase2Overdrive: 'Fase 2 · Sobrecarga',
    shieldSave: 'SALVADO POR ESCUDO',
    shieldAbsorbed: 'ESCUDO ABSORBIÓ',
    hit: '¡GOLPE!',
    dodged: '¡ESQUIVADO!',
    lifeLeft: 'vida restante',
    livesLeft: 'vidas restantes',
    coin: 'MONEDA',
    coins: 'MONEDAS',
    bonus: '+BONO',
    comboMax: 'COMBO x8 MÁX!',
  },
  en: {
    revived: '+1 LIFE · REVIVED',
    wave: 'Wave',
    dailyBoss: 'Daily Boss',
    dailyStage: 'Daily Stage',
    bossStage: 'Boss Stage',
    stage: 'Stage',
    feverOverdrive: 'Fever Overdrive · x2',
    prismSplit: 'PRISM SPLIT',
    dronesDeployed: 'DRONES DEPLOYED',
    phase2Overdrive: 'Phase 2 · Overdrive',
    shieldSave: 'SHIELD SAVE',
    shieldAbsorbed: 'SHIELD ABSORBED',
    hit: 'HIT!',
    dodged: 'DODGED!',
    lifeLeft: 'Life Left',
    livesLeft: 'Lives Left',
    coin: 'COIN',
    coins: 'COINS',
    bonus: '+BONUS',
    comboMax: 'COMBO x8 MAX!',
  },
  fr: {
    revived: '+1 VIE · REVÉCU',
    wave: 'Vague',
    dailyBoss: 'Boss Quotidien',
    dailyStage: 'Niveau Quotidien',
    bossStage: 'Niveau Boss',
    stage: 'Niveau',
    feverOverdrive: 'Surchauffe · x2',
    prismSplit: 'DIVISION PRISME',
    dronesDeployed: 'DRONES DÉPLOYÉS',
    phase2Overdrive: 'Phase 2 · Surchauffe',
    shieldSave: 'BOUCLIER SAUVEUR',
    shieldAbsorbed: 'BOUCLIER ABSORBÉ',
    hit: 'TOUCHÉ !',
    dodged: 'ESQUIVÉ !',
    lifeLeft: 'vie restante',
    livesLeft: 'vies restantes',
    coin: 'PIÈCE',
    coins: 'PIÈCES',
    bonus: '+BONUS',
    comboMax: 'COMBO x8 MAX !',
  },
  pt: {
    revived: '+1 VIDA · REVIVEU',
    wave: 'Onda',
    dailyBoss: 'Chefe Diário',
    dailyStage: 'Fase Diária',
    bossStage: 'Fase do Chefe',
    stage: 'Fase',
    feverOverdrive: 'Sobrecarga · x2',
    prismSplit: 'DIVISÃO PRISMA',
    dronesDeployed: 'DRONES IMPLANTADOS',
    phase2Overdrive: 'Fase 2 · Sobrecarga',
    shieldSave: 'SALVO PELO ESCUDO',
    shieldAbsorbed: 'ESCUDO ABSORVEU',
    hit: 'ACERTO!',
    dodged: 'DESVIOU!',
    lifeLeft: 'vida restante',
    livesLeft: 'vidas restantes',
    coin: 'MOEDA',
    coins: 'MOEDAS',
    bonus: '+BÔNUS',
    comboMax: 'COMBO x8 MÁX!',
  },
};

export function loadInitialLocale(): Locale {
  try {
    const saved = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (saved === 'es' || saved === 'en' || saved === 'fr' || saved === 'pt') {
      return saved;
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_LOCALE;
}

export function saveLocale(locale: Locale): void {
  try {
    window.localStorage.setItem(LOCALE_STORAGE_KEY, locale);
  } catch {
    // ignore storage errors
  }
}
