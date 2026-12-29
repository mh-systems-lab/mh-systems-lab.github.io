export type Lang = 'es' | 'en';

export interface BiText {
  es: string;
  en: string;
}

export interface OpticalRegime {
  id: string;
  label: BiText;
  formula: string;
  curvature: number;
  flowShear: number;
  dispersion: number;
  thermalMix: number;
  harmonicOrder: number;
}

export interface ComparatorSpec {
  leftImage: string;
  rightImage: string;
  leftLabel: BiText;
  rightLabel: BiText;
  caption: BiText;
  aspect?: string;
}

export interface GalleryPlate {
  type: 'image' | 'video';
  src: string;
  webm?: string;
  poster?: string;
  caption: BiText;
  aspect?: string;
}

export interface Tier1Project {
  id: string;
  code: string;
  year: string;
  title: BiText;
  subtitle: BiText;
  category: BiText;
  loc: string;
  repoUrl?: string;
  layout: 'wide' | 'split';
  heroVideo: {
    mp4: string;
    webm: string;
    poster: string;
    aspect: string;
    alt: BiText;
  };
  summary: BiText;
  challenge: BiText;
  architecture: BiText[];
  metrics: Array<{ label: BiText; value: string }>;
  stack: string[];
  comparator?: ComparatorSpec;
  gallery: GalleryPlate[];
  optical: OpticalRegime;
}

export type ArchiveCategory = 'all' | 'simulation' | 'ai' | 'games' | 'media' | 'education';

export interface ArchiveItem {
  id: string;
  code: string;
  category: Exclude<ArchiveCategory, 'all'>;
  categoryLabel: BiText;
  title: BiText;
  stack: string[];
  loc: string;
  summary: BiText;
  previewImage: string;
  previewVideo?: { mp4: string; webm: string };
}

export const SITE_IDENTITY = {
  alias: 'mh-systems',
  githubUrl: 'https://github.com/mh-systems-lab',
  email: 'contact.mhsystems@gmail.com',
} as const;

export const UI_STRINGS = {
  nav: {
    specimens: { es: 'Especímenes 01—06', en: 'Specimens 01—06' },
    archive: { es: 'Archivo', en: 'Archive' },
    colophon: { es: 'Colofón', en: 'Colophon' },
    themeToDark: { es: 'Cámara Oscura', en: 'Darkroom' },
    themeToLight: { es: 'Placa Diurna', en: 'Daylight Plate' },
    themeAria: { es: 'Alternar filtro óptico entre Placa Diurna y Cámara Oscura', en: 'Toggle optical filter between Daylight Plate and Darkroom' },
    langAria: { es: 'Cambiar idioma entre Español e Inglés', en: 'Switch language between Spanish and English' },
    skipLink: { es: 'Saltar al contenido principal', en: 'Skip to main content' },
    benchShort: { es: '00 · Banco Óptico', en: '00 · Optical Bench' },
    archiveShort: { es: '07 · Archivo', en: '07 · Archive' },
    colophonShort: { es: '08 · Colofón', en: '08 · Colophon' },
  },
  hero: {
    kicker: { es: 'EXPEDIENTE DE SISTEMAS · OBSERVATORIO DE INSTRUMENTOS VIVOS', en: 'SYSTEMS DOSSIER · OBSERVATORY OF LIVING INSTRUMENTS' },
    headlineBefore: { es: 'Sistemas físicos, ', en: 'Physical systems, ' },
    headlineItalicA: { es: 'instrumentos científicos', en: 'scientific instruments' },
    headlineMid: { es: ' y mundos en ', en: ' and worlds in ' },
    headlineItalicB: { es: 'tiempo real.', en: 'real time.' },
    subcopy: {
      es: 'Ingeniería gráfica en GPU, simulación física desde primeros principios, ciencia de datos astronómica real y motores nativos. Sin atajos visuales ni plantillas.',
      en: 'GPU graphics engineering, first-principles physics simulation, real astronomical data pipelines, and native engines. No shortcuts, no templates.',
    },
    ctaPrimary: { es: 'Explorar especímenes', en: 'Explore specimens' },
    ctaGithub: { es: 'GitHub', en: 'GitHub' },
    apertureTag: { es: 'CAMPO ÓPTICO WEBGL2 · REGÍMENES CONTINUOS', en: 'WEBGL2 OPTICAL FIELD · CONTINUOUS REGIMES' },
    selectorHint: { es: 'Pasa el cursor o selecciona un espécimen para modular el campo óptico:', en: 'Hover or focus a specimen to smoothly morph the optical field:' },
    dialsAria: { es: 'Parámetros físicos del campo óptico', en: 'Optical field physical parameters' },
    resetDial: { es: 'Restablecer calibración del régimen', en: 'Reset regime calibration' },
  },
  manifesto: {
    label: { es: '00 // METODOLOGÍA', en: '00 // METHODOLOGY' },
    lead: {
      es: 'Física antes que atajos. Código medido. Estética como consecuencia directa de sistemas bien construidos.',
      en: 'Physics before shortcuts. Measured code. Aesthetics as the direct consequence of well-engineered systems.',
    },
    body: {
      es: 'Cada pieza de este catálogo nace de un problema matemático, físico o computacional real: desde resolver Navier-Stokes en WebGL2 y detectar asteroides en placas FITS de telescopio hasta compilar integradores simplécticos en Numba o motores Vulkan procedurales.',
      en: 'Every piece in this catalog grows from a concrete mathematical, physical, or computational problem: from solving Navier-Stokes in WebGL2 and detecting asteroids on real telescope FITS plates to JIT-compiled symplectic integrators and procedural Vulkan engines.',
    },
    stats: [
      { value: '230K+', label: { es: 'Líneas de código auditadas', en: 'Audited lines of code' } },
      { value: '61M/s', label: { es: 'Pasos físicos Verlet en Numba', en: 'Verlet physics steps/sec in Numba' } },
      { value: '172 + 6', label: { es: 'Asteroides y candidatos reales', en: 'Verified asteroids & candidates' } },
      { value: '0.86 ms', label: { es: 'Streaming de mundo por frame', en: 'World streaming cost per frame' } },
    ],
  },
  specimens: {
    sectionKicker: { es: '01—06 // ESPECÍMENES SELECCIONADOS', en: '01—06 // SELECTED SPECIMENS' },
    sectionTitle: { es: 'Obra principal', en: 'Selected Works' },
    openMonograph: { es: 'Abrir monografía técnica', en: 'Open technical monograph' },
    viewRepo: { es: 'Código fuente', en: 'Source code' },
    pauseVideo: { es: 'Pausar', en: 'Pause' },
    playVideo: { es: 'Reproducir', en: 'Play' },
    scrubAria: { es: 'Explorar línea temporal del fotograma', en: 'Scrub video frame timeline' },
    comparatorHint: { es: 'Arrastra o usa las flechas para comparar lentes', en: 'Drag or use arrow keys to compare lenses' },
  },
  dialog: {
    close: { es: 'Cerrar', en: 'Close' },
    challenge: { es: 'El reto', en: 'The challenge' },
    architecture: { es: 'Arquitectura bajo el capó', en: 'Architecture under the hood' },
    evidence: { es: 'Galería y evidencias verificadas', en: 'Verified gallery & evidence' },
    stack: { es: 'Stack técnico', en: 'Technical stack' },
    lensComparator: { es: 'Comparador interactivo de lentes', en: 'Interactive lens comparator' },
    prevSpecimen: { es: 'Anterior', en: 'Previous' },
    nextSpecimen: { es: 'Siguiente', en: 'Next' },
    archivePlateKicker: { es: 'LÁMINA DE ARCHIVO', en: 'ARCHIVE INSPECTION PLATE' },
    archiveVolume: { es: 'Volumen auditado', en: 'Audited volume' },
    archiveNotes: { es: 'Notas de ingeniería', en: 'Engineering notes' },
  },
  archive: {
    kicker: { es: '07 // ARCHIVO DE LABORATORIO', en: '07 // LABORATORY ARCHIVE' },
    title: { es: 'Experimentos, motores y herramientas', en: 'Experiments, engines & tools' },
    recordsBadge: { es: '12 REGISTROS VERIFICADOS', en: '12 VERIFIED RECORDS' },
    subtitle: {
      es: 'Selección adicional de prototipos funcionales, motores 3D, IA evolutiva y pipelines audiovisuales. Pasa el cursor para previsualizar o haz clic en cualquier fila para abrir su lámina completa.',
      en: 'Additional selection of working prototypes, 3D engines, evolutionary AI, and audiovisual pipelines. Hover any row to preview or click to open its full inspection plate.',
    },
    filters: [
      { id: 'all' as ArchiveCategory, label: { es: 'Todos (12)', en: 'All (12)' } },
      { id: 'simulation' as ArchiveCategory, label: { es: 'Simulación', en: 'Simulation' } },
      { id: 'ai' as ArchiveCategory, label: { es: 'IA', en: 'AI' } },
      { id: 'games' as ArchiveCategory, label: { es: 'Videojuegos & Narrativa', en: 'Games & Narrative' } },
      { id: 'media' as ArchiveCategory, label: { es: 'Audio & Cine 3D', en: 'Audio & 3D Motion' } },
      { id: 'education' as ArchiveCategory, label: { es: 'Accesibilidad', en: 'Accessibility' } },
    ],
    columns: {
      code: { es: 'Ref.', en: 'Ref.' },
      project: { es: 'Proyecto', en: 'Project' },
      discipline: { es: 'Disciplina', en: 'Discipline' },
      stack: { es: 'Stack', en: 'Stack' },
      notes: { es: 'Enfoque técnico', en: 'Technical focus' },
    },
    tapPreview: { es: 'Ver lámina', en: 'Inspect plate' },
    hidePreview: { es: 'Ocultar', en: 'Hide' },
  },
  colophon: {
    kicker: { es: '08 // COLOFÓN & CONTACTO', en: '08 // COLOPHON & CONTACT' },
    headline: {
      es: 'Disponible para colaborar en gráficos en tiempo real, simulación y sistemas interactivos de alta exigencia.',
      en: 'Available for collaborations in real-time graphics, physical simulation, and high-craft interactive systems.',
    },
    copyEmail: { es: 'Copiar correo', en: 'Copy email' },
    copied: { es: 'Correo copiado', en: 'Email copied' },
    githubLabel: { es: 'Repositorios', en: 'Repositories' },
    builtWith: {
      es: 'Construido con Vite, TypeScript, CSS moderno y campo óptico WebGL2 nativo. Cero rastreadores.',
      en: 'Built with Vite, TypeScript, modern CSS, and a native WebGL2 optical field. Zero trackers.',
    },
  },
} as const;

export const NEUTRAL_OPTICAL: OpticalRegime = {
  id: 'neutral',
  label: { es: 'Reposo · Banco Óptico', en: 'Rest · Optical Bench' },
  formula: 'Φ(r,t) = J₀(kr) · e^(−αr)',
  curvature: 0.28,
  flowShear: 0.22,
  dispersion: 0.18,
  thermalMix: 0.0,
  harmonicOrder: 2.0,
};

export const TIER1_PROJECTS: Tier1Project[] = [
  {
    id: 'aether',
    code: 'EXP. 01',
    year: '2026',
    title: { es: 'Aether Fluid Sim', en: 'Aether Fluid Sim' },
    subtitle: { es: 'Túnel de viento CFD en tiempo real sobre WebGL2', en: 'Real-time GPU CFD wind tunnel on WebGL2' },
    category: { es: 'Gráficos GPU · CFD · WebGL2', en: 'GPU Graphics · CFD · WebGL2' },
    loc: '~17.062 LOC',
    repoUrl: 'https://github.com/mh-systems-lab/webgl2-fluid-simulator',
    layout: 'wide',
    heroVideo: {
      mp4: './media/tier1/01-aether/hero-loop.mp4',
      webm: './media/tier1/01-aether/hero-loop.webm',
      poster: './media/tier1/01-aether/poster.webp',
      aspect: '16 / 9',
      alt: {
        es: 'Simulación aerodinámica en túnel de viento WebGL2 mostrando vórtices detrás de un perfil NACA 2412 con flap ranurado',
        en: 'WebGL2 wind tunnel CFD simulation showing vortex shedding behind a NACA 2412 airfoil with slotted flap',
      },
    },
    summary: {
      es: 'Motor Navier-Stokes sobre FBOs ping-pong con solver de presión Multigrid de 4 niveles, advección MacCormack, turbulencia LES Smagorinsky y telemetría aerodinámica real calculada en GPU.',
      en: 'Navier-Stokes solver on WebGL2 ping-pong FBOs featuring a 4-level Multigrid pressure solver, MacCormack advection, LES Smagorinsky turbulence, and GPU-computed aerodynamic telemetry.',
    },
    challenge: {
      es: 'Superar el techo de los clásicos demos visuales de humo WebGL resolviendo presiones, sustentación y resistencia física sobre perfiles aerodinámicos reales a 60 FPS estables en navegador.',
      en: 'Move past decorative WebGL smoke toys by computing physically accurate pressure fields, lift/drag integrals, and boundary layers around real airfoils at locked 60 FPS in the browser.',
    },
    architecture: [
      {
        es: 'Solver de presión Multigrid geométrico de 4 niveles (restricción de residuo, prolongación y Jacobi amortiguado) combinado con advección MacCormack y cierre sub-malla LES Smagorinsky.',
        en: '4-level geometric Multigrid pressure solver (residual restriction, prolongation, damped Jacobi) paired with MacCormack advection and LES Smagorinsky sub-grid turbulence.',
      },
      {
        es: 'Generador paramétrico de perfiles NACA y lector .dat rasterizados a campos de distancia con signo (SDF) en textura, con soporte para flaps multielemento y efecto suelo.',
        en: 'Parametric NACA airfoil generator and .dat contour loader rasterized into texture Signed Distance Fields (SDF), supporting multi-element Fowler flaps and moving ground planes.',
      },
      {
        es: 'Reducción paralela en GPU para coeficientes CL, CD, curvas de presión superficial Cp(x/c), barridos polares automáticos y hasta 4 sondas Pitot interactivas.',
        en: 'Parallel GPU surface-force reductions computing CL, CD, surface pressure Cp(x/c) plots, automated polar sweeps, and up to 4 interactive Pitot probes.',
      },
    ],
    metrics: [
      { label: { es: 'Solver de presión', en: 'Pressure solver' }, value: 'Multigrid 4×' },
      { label: { es: 'Turbulencia', en: 'Turbulence' }, value: 'LES Smagorinsky' },
      { label: { es: 'Rendimiento RTX', en: 'RTX frame rate' }, value: '60 FPS' },
      { label: { es: 'Código fuente', en: 'Source volume' }, value: '17.0K LOC' },
    ],
    stack: ['TypeScript', 'WebGL2', 'GLSL ES 3.00', 'Multigrid CFD', 'Vite'],
    comparator: {
      leftImage: './media/tier1/01-aether/compare-dye.webp',
      rightImage: './media/tier1/01-aether/compare-vorticity.webp',
      leftLabel: { es: 'Líneas de humo ópticas', en: 'Optical smoke streamlines' },
      rightLabel: { es: 'Campo de vorticidad ω', en: 'Signed vorticity field ω' },
      caption: {
        es: 'Comparación sobre el mismo fotograma congelado: flujo laminar y desprendimiento de vórtices sobre perfil NACA 2412 + flap ranurado.',
        en: 'Exact same frozen simulation step comparing optical smoke ribbons against the instantaneous signed vorticity curl field.',
      },
      aspect: '16 / 9',
    },
    gallery: [
      {
        type: 'image',
        src: './media/tier1/01-aether/detail-telemetry.webp',
        caption: {
          es: 'Telemetría aerodinámica en vivo: sondas Pitot P1/P2, distribución Cp(x/c) y panel de parámetros LES.',
          en: 'Live aerodynamic telemetry: P1/P2 Pitot probes, Cp(x/c) pressure distribution, and LES solver controls.',
        },
      },
    ],
    optical: {
      id: 'aether',
      label: { es: '01 · Aether CFD', en: '01 · Aether CFD' },
      formula: '∂u/∂t + (u·∇)u = −∇p + ν∇²u',
      curvature: 0.18,
      flowShear: 0.88,
      dispersion: 0.14,
      thermalMix: 0.08,
      harmonicOrder: 3.0,
    },
  },
  {
    id: 'horizonte',
    code: 'EXP. 02',
    year: '2026',
    title: { es: 'Horizonte de Sucesos', en: 'Event Horizon' },
    subtitle: { es: 'Raytracing geodésico de Kerr y relatividad general en vivo', en: 'Real-time Kerr geodesic raytracing & general relativity' },
    category: { es: 'Astrofísica · Shaders GLSL · Editorial', en: 'Astrophysics · GLSL Shaders · Editorial' },
    loc: '~6.327 LOC',
    repoUrl: 'https://github.com/mh-systems-lab/event-horizon-kerr',
    layout: 'split',
    heroVideo: {
      mp4: './media/tier1/02-horizonte/hero-loop.mp4',
      webm: './media/tier1/02-horizonte/hero-loop.webm',
      poster: './media/tier1/02-horizonte/poster.webp',
      aspect: '16 / 9',
      alt: {
        es: 'Agujero negro rotante de Kerr en tiempo real con disco de acreción Doppler y chorros polares Blandford-Znajek a 60 FPS',
        en: 'Real-time rotating Kerr black hole with Doppler accretion disk and Blandford-Znajek polar jets at 60 FPS',
      },
    },
    summary: {
      es: 'Integrador geodésico RK4 en shader fullscreen sincronizado con ecuaciones exactas de la métrica de Kerr (Boyer-Lindquist), dilatación temporal ZAMO y laboratorio relativista interactivo.',
      en: 'Fullscreen GLSL RK4 geodesic raytracer mathematically synchronized with Boyer-Lindquist Kerr equations, ZAMO time dilation telemetry, and a live relativistic observatory.',
    },
    challenge: {
      es: 'Llevar la geometría de un agujero negro en rotación extrema (a* → 0.998) con anillo fotónico asimétrico, corrimiento Doppler y jets relativistas a una experiencia web interactiva a 60 FPS.',
      en: 'Bring extremal rotating black hole optics (a* → 0.998), asymmetric photon rings, relativistic Doppler beaming, and polar jets into a fluid 60 FPS interactive web experience.',
    },
    architecture: [
      {
        es: 'Integrador geodésico RK4 en GLSL ES 3.00 acoplado a kerrPhysics.ts: horizonte r+, ergosfera oblata, órbitas fotónicas prógradas/retrógradas e ISCO de Bardeen-Press-Teukolsky.',
        en: 'GLSL RK4 null-geodesic integrator paired with kerrPhysics.ts: event horizon r+, oblate ergosphere, prograde/retrograde photon spheres, and Bardeen-Press-Teukolsky ISCO.',
      },
      {
        es: 'Cielo HDR procedural 3D sin costuras polares (Vía Láctea, polvo interestelar, estrellas espectrales OBAFGKM) y muestreo volumétrico limpio mediante Interleaved Gradient Noise.',
        en: 'Seamless 3D procedural HDR skybox (Milky Way, dust lanes, OBAFGKM spectral stars) with blue-noise Interleaved Gradient Noise volumetric accretion sampling.',
      },
      {
        es: 'Narrativa interactiva por capítulos (00–05) con reloj dual de dilatación temporal gravitacional, emisor de chirp LIGO en Web Audio y laboratorio parametrizable (Gargantua, Sgr A*, M87*).',
        en: 'Chapter-based interactive narrative (00–05) featuring a live dual ZAMO time-dilation clock, procedural Web Audio LIGO chirp emitter, and preset observatory (Gargantua, Sgr A*, M87*).',
      },
    ],
    metrics: [
      { label: { es: 'Integrador', en: 'Integrator' }, value: 'RK4 Geodésico' },
      { label: { es: 'Métrica', en: 'Metric' }, value: 'Kerr a* 0.998' },
      { label: { es: 'Captura GPU', en: 'GPU capture' }, value: '60 FPS HDR' },
      { label: { es: 'Código fuente', en: 'Source volume' }, value: '6.3K LOC' },
    ],
    stack: ['Next.js', 'Three.js', 'R3F', 'GLSL RK4', 'GSAP', 'Web Audio'],
    gallery: [
      {
        type: 'image',
        src: './media/tier1/02-horizonte/still-accretion.webp',
        caption: {
          es: 'Acto 01 — Esfera de fotones: trazado de geodésicas nulas multi-vuelta alrededor de la sombra asimétrica de Kerr.',
          en: 'Act 01 — Photon sphere: multi-orbit null geodesics bending around the asymmetric Kerr shadow.',
        },
      },
      {
        type: 'image',
        src: './media/tier1/02-horizonte/still-dilation.webp',
        caption: {
          es: 'Acto 04 — Reloj de dilatación temporal en vivo comparando tiempo en el infinito frente a sonda a r = 2.40 r_g (dτ/dt = 0.508×).',
          en: 'Act 04 — Live gravitational time dilation clock comparing infinity time vs probe at r = 2.40 r_g (dτ/dt = 0.508×).',
        },
      },
      {
        type: 'image',
        src: './media/tier1/02-horizonte/still-observatory.webp',
        caption: {
          es: 'Acto 05 — Consola de relatividad numérica para manipular espín a*, tasa de acreción, lente y chorros polares.',
          en: 'Act 05 — Numerical relativity console controlling Kerr spin a*, accretion density, lensing strength, and polar jets.',
        },
      },
    ],
    optical: {
      id: 'horizonte',
      label: { es: '02 · Horizonte de Sucesos', en: '02 · Event Horizon' },
      formula: 'ds² = −(1 − 2Mr/Σ)dt² − (4aMr sin²θ/Σ)dtdφ',
      curvature: 0.96,
      flowShear: 0.34,
      dispersion: 0.68,
      thermalMix: 0.20,
      harmonicOrder: 1.0,
    },
  },
  {
    id: 'asteroides',
    code: 'EXP. 03',
    year: '2026',
    title: { es: 'Observatorio Automatizado de Asteroides', en: 'Automated Asteroid Observatory' },
    subtitle: { es: 'Pipeline astronómico sobre placas FITS reales + clasificador IA', en: 'Astronomical pipeline on real FITS telescope plates + AI classifier' },
    category: { es: 'Ciencia de Datos · Astrometría · ML', en: 'Data Science · Astrometry · ML' },
    loc: '~27.136 LOC',
    repoUrl: 'https://github.com/mh-systems-lab/asteroid-detection-pipeline',
    layout: 'wide',
    heroVideo: {
      mp4: './media/tier1/03-asteroides/hero-loop.mp4',
      webm: './media/tier1/03-asteroides/hero-loop.webm',
      poster: './media/tier1/03-asteroides/poster.webp',
      aspect: '16 / 9',
      alt: {
        es: 'Cuatro placas reales de telescopio ZTF y Pan-STARRS parpadeando en sincronía mostrando asteroides en movimiento y un candidato no catalogado',
        en: 'Four real ZTF and Pan-STARRS telescope plates blinking in sync showing moving asteroids and an uncataloged candidate',
      },
    },
    summary: {
      es: 'Pipeline de 7 fases que procesa placas astronómicas .fits reales (ZTF / Pan-STARRS): 20 lotes analizados, 172 asteroides conocidos verificados en MPC/SkyBoT y 6 candidatos no catalogados.',
      en: '7-stage pipeline processing genuine .fits telescope plates (ZTF / Pan-STARRS): 20 batches processed, 172 known asteroids verified against MPC/SkyBoT, and 6 uncataloged candidates.',
    },
    challenge: {
      es: 'Separar objetos móviles reales de baja relación señal-ruido entre decenas de miles de estrellas fijas, rayos cósmicos y artefactos CCD sobre datos astronómicos auténticos.',
      en: 'Isolate faint genuine moving bodies among tens of thousands of fixed stars, cosmic rays, and CCD artifacts using authentic survey FITS imagery.',
    },
    architecture: [
      {
        es: 'Ingesta FITS/WCS tolerante a fallos, alineación astrométrica por triángulos sin Gibbs ringing, sustracción de fondo sep.Background y descarte de estrellas fijas vía cKDTree.',
        en: 'Fault-tolerant FITS/WCS ingestion, triangle-matching astrometric alignment free of Gibbs ringing, sep.Background extraction, and cKDTree stationary-star rejection.',
      },
      {
        es: 'Rastreador rectilíneo a velocidad constante (4/4 y oclusión 3/4) con verificación automática frente a catálogos oficiales SkyBoT y Minor Planet Center (MPChecker).',
        en: 'Constant-velocity linear tracklet linker (4/4 and partial 3/4 occlusion) with automated failover queries against SkyBoT and Minor Planet Center (MPChecker).',
      },
      {
        es: 'Clasificador RandomForest con Median Shift-and-Stack (21×21), comparación frente a la PSF estelar local, simetría 180° y consola FastAPI con bucle de active learning.',
        en: 'RandomForest vetter using 21×21 Median Shift-and-Stack stamps, local stellar PSF comparison, 180° rotational symmetry, and a FastAPI active-learning console.',
      },
    ],
    metrics: [
      { label: { es: 'Asteroides verificados', en: 'Verified asteroids' }, value: '172' },
      { label: { es: 'Candidatos nuevos', en: 'Uncataloged candidates' }, value: '6' },
      { label: { es: 'Mejor RMS lineal', en: 'Best linear RMS' }, value: '0.013 px' },
      { label: { es: 'Código fuente', en: 'Source volume' }, value: '27.1K LOC' },
    ],
    stack: ['Python', 'Astropy', 'SEP', 'Scikit-learn', 'FastAPI', 'Pytest'],
    gallery: [
      {
        type: 'image',
        src: './media/tier1/03-asteroides/detail-dashboard.webp',
        caption: {
          es: 'Galería real del observatorio FastAPI mostrando 178 detecciones, probabilidades del clasificador IA y distancias angulares SkyBoT.',
          en: 'Live FastAPI observatory gallery displaying 178 detections, AI classifier scores, and SkyBoT angular offsets.',
        },
      },
      {
        type: 'image',
        src: './media/tier1/03-asteroides/detail-strips.webp',
        caption: {
          es: 'Tiras astrométricas reales: (3200) Phaethon (5/5 tomas), Candidato no catalogado I41-01 (RMS 0.013 px) y (951) Gaspra (SNR 140.3).',
          en: 'Real astrometric epoch strips: (3200) Phaethon (5/5 epochs), uncataloged Candidate I41-01 (0.013 px RMS), and (951) Gaspra.',
        },
      },
    ],
    optical: {
      id: 'asteroides',
      label: { es: '03 · Observatorio Asteroides', en: '03 · Asteroid Observatory' },
      formula: 'r(t) = r₀ + v·(t − t₀)  |  RMS ≤ 0.013 px',
      curvature: 0.12,
      flowShear: 0.08,
      dispersion: 0.24,
      thermalMix: 0.0,
      harmonicOrder: 5.0,
    },
  },
  {
    id: 'strata',
    code: 'EXP. 04',
    year: '2026',
    title: { es: 'STRATA', en: 'STRATA' },
    subtitle: { es: 'Laboratorio 2D de física celular, termodinámica y audio procedimental', en: '2D cellular physics, thermodynamics & procedural audio lab' },
    category: { es: 'Motores de Simulación · WebGL2 · Audio', en: 'Simulation Engines · WebGL2 · Audio' },
    loc: '~14.723 LOC',
    layout: 'split',
    heroVideo: {
      mp4: './media/tier1/04-strata/hero-loop.mp4',
      webm: './media/tier1/04-strata/hero-loop.webm',
      poster: './media/tier1/04-strata/poster.webp',
      aspect: '16 / 9',
      alt: {
        es: 'Simulación celular STRATA en WebGL2 con lava incandescente calentando cobre, evaporando agua y generando vapor',
        en: 'STRATA WebGL2 cellular physics showing incandescent lava heating copper, boiling water, and rising steam plumes',
      },
    },
    summary: {
      es: 'Arquitectura «Cero magia por pares» en memoria Structure of Arrays (SoA) con pases de cinemática, termodinámica en décimas de Kelvin, química, lentes de cuerpo negro/infrarrojo y osciloscopio en vivo.',
      en: 'Zero-pairwise-magic engine built on Structure of Arrays (SoA) memory with kinematics, tenth-Kelvin thermodynamics, chemistry passes, blackbody/IR lenses, and a live oscilloscope.',
    },
    challenge: {
      es: 'Hacer emerger conducción térmica, ebullición, combustión y condensación sin matrices de excepciones O(N²), sosteniendo 60–120 FPS y acoplando telemetría real a un sintetizador Web Audio.',
      en: 'Generate emergent thermal conduction, boiling, ignition, and condensation without O(N²) ad-hoc rule tables, holding 60–120 FPS while driving procedural Web Audio directly from physics telemetry.',
    },
    architecture: [
      {
        es: 'Memoria plana SoA sin asignaciones por celda (Uint8Array materiales/flags, Uint16Array temperatura en 0.1 K sin NaN, Int8Array velocidades) y dirty rects por chunk con presupuesto adaptativo de CPU.',
        en: 'Zero-allocation flat SoA buffers (Uint8Array materials/flags, Uint16Array 0.1 K temperature free of NaN, Int8Array velocity) plus active chunk dirty rects and adaptive CPU budgeting.',
      },
      {
        es: 'Tres pases físicos acoplados (KineticsPass, ThermalPass, ChemistryPass) + renderizado GPU WebGL2 con radiación de cuerpo negro, bloom y lente radiométrica infrarroja.',
        en: 'Three coupled physics passes (KineticsPass, ThermalPass, ChemistryPass) paired with a WebGL2 blackbody-emission + bloom shader and radiometric infrared lens.',
      },
      {
        es: 'Instrumentación de banco: sondas térmicas pasivas conectadas a osciloscopio en tiempo real (16 s de ventana) y sintetizador Web Audio modulado por energía térmica y flujo.',
        en: 'Bench instrumentation: passive thermal probes feeding a real-time 16-second oscilloscope alongside a procedural Web Audio synthesizer modulated by thermal flux.',
      },
    ],
    metrics: [
      { label: { es: 'Memoria', en: 'Memory layout' }, value: 'Flat SoA' },
      { label: { es: 'Precisión térmica', en: 'Thermal units' }, value: '0.1 K (Uint16)' },
      { label: { es: 'Instrumentación', en: 'Instrumentation' }, value: 'Osciloscopio' },
      { label: { es: 'Código fuente', en: 'Source volume' }, value: '14.7K LOC' },
    ],
    stack: ['TypeScript', 'WebGL2', 'GLSL', 'Web Audio API', 'SoA Physics'],
    comparator: {
      leftImage: './media/tier1/04-strata/compare-optical.webp',
      rightImage: './media/tier1/04-strata/compare-thermal.webp',
      leftLabel: { es: 'Lente Óptica (Cuerpo Negro)', en: 'Optical Lens (Blackbody)' },
      rightLabel: { es: 'Lente Infrarroja (Kelvin)', en: 'Infrared Thermal Lens (K)' },
      caption: {
        es: 'Mismo instante congelado: radiación visible de lava y humo frente al campo térmico infrarrojo propagándose por la barra de cobre.',
        en: 'Exact same paused frame: visible blackbody lava & steam versus the continuous infrared thermal plume conducting through copper.',
      },
      aspect: '16 / 9',
    },
    gallery: [
      {
        type: 'image',
        src: './media/tier1/04-strata/detail-oscilloscope.webp',
        caption: {
          es: 'Experimento del ciclo del agua a 120 fps con sondas A/B midiendo ebullición (87.5 °C) y condensación superior (28.1 °C) en el osciloscopio.',
          en: 'Water-cycle experiment running at 120 fps with probes A/B plotting boiling (87.5 °C) and upper condensation (28.1 °C) on the live oscilloscope.',
        },
      },
    ],
    optical: {
      id: 'strata',
      label: { es: '04 · STRATA', en: '04 · STRATA' },
      formula: '∂T/∂t = α∇²T  |  B(λ,T) = 2hc²/λ⁵',
      curvature: 0.34,
      flowShear: 0.48,
      dispersion: 0.12,
      thermalMix: 0.94,
      harmonicOrder: 4.0,
    },
  },
  {
    id: 'tres-cuerpos',
    code: 'EXP. 05',
    year: '2026',
    title: { es: 'IA Evolutiva: Problema de los 3 Cuerpos', en: 'Evolutionary AI: Three-Body Problem' },
    subtitle: { es: 'Integración simpléctica JIT en Numba + neuroevolución', en: 'Numba JIT symplectic physics + neuroevolution' },
    category: { es: 'HPC · Algoritmos Genéticos · Física', en: 'HPC · Genetic Algorithms · Physics' },
    loc: '~8.876 LOC',
    layout: 'wide',
    heroVideo: {
      mp4: './media/tier1/05-tres-cuerpos/hero-loop.mp4',
      webm: './media/tier1/05-tres-cuerpos/hero-loop.webm',
      poster: './media/tier1/05-tres-cuerpos/poster.webp',
      aspect: '16 / 9',
      alt: {
        es: 'Coreografía gravitacional real de 3 cuerpos con masas desiguales 3:4:6 integrada con Velocity Verlet en Numba',
        en: 'Real unequal-mass 3:4:6 three-body gravitational choreography integrated with Numba Velocity Verlet',
      },
    },
    summary: {
      es: 'Buscador evolutivo de órbitas resonantes estables en el régimen caótico 3:4:6, compilado a código máquina multi-núcleo con Numba (@njit parallel) a >61 millones de pasos físicos por segundo.',
      en: 'Evolutionary search discovering stable resonant orbits in the chaotic 3:4:6 mass regime, compiled to multi-core native code via Numba at >61 million physics steps per second.',
    },
    challenge: {
      es: 'Explorar un espacio de fases altamente caótico donde perturbaciones mínimas eyectan o colisionan los cuerpos, manteniendo conservación simpléctica exacta y evaluando decenas de miles de órbitas por segundo.',
      en: 'Navigate a chaotic phase space where tiny perturbations cause ejection or collision, preserving symplectic energy conservation while evaluating tens of thousands of candidates per second.',
    },
    architecture: [
      {
        es: 'Integrador simpléctico Velocity Verlet en Numba @njit(parallel=True, fastmath=True) sin asignaciones en el bucle: ~24.700 sistemas/s (>61M pasos/s) y deriva energética |ΔE/E₀| ~ 10⁻⁷.',
        en: 'Zero-allocation Numba @njit(parallel=True, fastmath=True) Velocity Verlet symplectic integrator achieving ~24,700 systems/s (>61M steps/s) with energy drift |ΔE/E₀| ~ 10⁻⁷.',
      },
      {
        es: 'Fitness multicriterio con 20 pesos ajustables (supervivencia no-lineal, margen R ∝ ∛m, equilibrio del Teorema del Virial 2K ≈ |U|, entrelazamiento por sicigias y anti-jerarquía) + Novelty Search y generador MLP.',
        en: '20-weight multi-objective fitness (non-linear survival, R ∝ ∛m collision clearance, Virial equilibrium 2K ≈ |U|, syzygy braiding, anti-hierarchy) plus Novelty Search and MLP neuroevolution.',
      },
      {
        es: 'Estudio web interactivo en FastAPI + WebSockets para editar genomas, lanzar benchmarks JIT, inspeccionar el Salón de la Fama y exportar gráficas diagnósticas.',
        en: 'Interactive FastAPI + WebSockets studio for real-time genome tuning, JIT benchmarking, Hall-of-Fame inspection, and diagnostic plotting.',
      },
    ],
    metrics: [
      { label: { es: 'Throughput físico', en: 'Physics throughput' }, value: '61M pasos/s' },
      { label: { es: 'Sistemas evaluados', en: 'Systems evaluated' }, value: '24.7K /s' },
      { label: { es: 'Deriva |ΔE/E₀|', en: 'Energy drift' }, value: '6.3×10⁻⁷' },
      { label: { es: 'Masas', en: 'Mass ratio' }, value: '3 : 4 : 6' },
    ],
    stack: ['Python', 'Numba JIT', 'Velocity Verlet', 'FastAPI', 'WebSockets'],
    gallery: [
      {
        type: 'image',
        src: './media/tier1/05-tres-cuerpos/detail-studio.webp',
        caption: {
          es: 'Estudio interactivo FastAPI + WebSockets ejecutando el campeón con control de masas, pesos de fitness y telemetría en vivo.',
          en: 'Live FastAPI + WebSockets laboratory running the champion with mass controls, fitness weights, and telemetry.',
        },
      },
      {
        type: 'image',
        src: './media/tier1/05-tres-cuerpos/detail-analysis.webp',
        caption: {
          es: 'Diagnóstico científico: trayectorias 2D, distancias mutuas, conservación plana de energía total E = K + U y perfil de velocidades.',
          en: 'Scientific diagnostics: 2D orbital trajectories, pairwise stability bounds, flat symplectic total energy E = K + U, and speed curves.',
        },
      },
    ],
    optical: {
      id: 'tres-cuerpos',
      label: { es: '05 · IA 3 Cuerpos', en: '05 · Three-Body AI' },
      formula: '2⟨K⟩ + ⟨U⟩ = 0  |  |ΔE/E₀| = 6.3×10⁻⁷',
      curvature: 0.62,
      flowShear: 0.56,
      dispersion: 0.36,
      thermalMix: 0.14,
      harmonicOrder: 3.0,
    },
  },
  {
    id: 'corona-de-ceniza',
    code: 'EXP. 06',
    year: '2026',
    title: { es: 'Corona de Ceniza', en: 'Crown of Ash' },
    subtitle: { es: 'Action Roguelike 2D de mundo abierto continuo en Godot 4.3 Vulkan', en: 'Seamless open-world 2D action roguelike in Godot 4.3 Vulkan' },
    category: { es: 'Motor Nativo · Vulkan · PBR 2D Procedural', en: 'Native Engine · Vulkan · Procedural 2D PBR' },
    loc: '~25.529 LOC',
    layout: 'split',
    heroVideo: {
      mp4: './media/tier1/06-corona-de-ceniza/hero-loop.mp4',
      webm: './media/tier1/06-corona-de-ceniza/hero-loop.webm',
      poster: './media/tier1/06-corona-de-ceniza/poster.webp',
      aspect: '16 / 10',
      alt: {
        es: 'Combate táctico contra el jefe Vordak en Corona de Ceniza corriendo en Godot 4.3 Vulkan a 60 FPS con ruptura de postura y transiciones de fase',
        en: 'Tactical boss battle against Vordak in Crown of Ash running on Godot 4.3 Vulkan at 60 FPS with posture breaks and phase transitions',
      },
    },
    summary: {
      es: 'Binario nativo Godot 4.3 Forward+ con streaming determinista de mundo abierto sin cortes (0.86 ms/frame), pipeline 100% procedural de pixel art PBR 2D y audio WAV, más 169 aserciones QA automatizadas.',
      en: 'Native Godot 4.3 Forward+ build with seamless deterministic open-world streaming (0.86 ms/frame), 100% procedural Python 2D PBR art and WAV synthesis, plus 169 automated QA assertions.',
    },
    challenge: {
      es: 'Construir un juego nativo completo de principio a fin sin assets externos: desde la generación en código de mapas normales/especulares/emisivos y stems de audio hasta combate táctico y pruebas Monte Carlo.',
      en: 'Engineer a complete native game end-to-end with zero external art packs—generating PBR normal/specular/emissive maps and multi-stem audio in code alongside tactical combat and Monte Carlo balancing.',
    },
    architecture: [
      {
        es: 'Streaming determinista Voronoi + Simplex + Domain Warping en WorkerThreadPool (anillo activo 3×3, hibernado 5×5) con coste medido de 0.86 ms/frame y cero pantallas de carga.',
        en: 'Deterministic Voronoi + Simplex + Domain Warping streaming on WorkerThreadPool (3×3 active ring, 5×5 hibernated) measured at 0.86 ms/frame with zero loading screens.',
      },
      {
        es: 'Generador Python de pixel art PBR 2D (albedo, normal tangencial, especular y emisivo) acoplado a 7 shaders GLSL propios y sintetizador WAV en 7 buses DSP espaciales.',
        en: 'Procedural Python 2D PBR sprite pipeline (diffuse, tangent normal, specular, emissive) paired with 7 custom GLSL shaders and a 7-bus spatial DSP WAV synthesizer.',
      },
      {
        es: 'Combate con ventana de parry de 140 ms, postura/riposte, química elemental de superficies, balanceo Monte Carlo (1.000 incursiones) y QA Gate con 169 aserciones + soak test de 500 ciclos (0 fugas).',
        en: '140 ms parry window, posture/riposte combat, elemental surface chemistry, 1,000-run Monte Carlo balancing, and an automated QA Gate (169 assertions + 500-cycle zero-leak soak test).',
      },
    ],
    metrics: [
      { label: { es: 'Streaming mundo', en: 'World streaming' }, value: '0.86 ms/f' },
      { label: { es: 'Shaders propios', en: 'Custom shaders' }, value: '7 GLSL' },
      { label: { es: 'QA automatizado', en: 'Automated QA' }, value: '169 tests' },
      { label: { es: 'Código fuente', en: 'Source volume' }, value: '25.5K LOC' },
    ],
    stack: ['Godot 4.3 Vulkan', 'GDScript', 'GLSL Shaders', 'Python PBR/DSP', 'Monte Carlo QA'],
    comparator: {
      leftImage: './media/tier1/06-corona-de-ceniza/compare-albedo.webp',
      rightImage: './media/tier1/06-corona-de-ceniza/compare-normal.webp',
      leftLabel: { es: 'Albedo + Luz PBR + Emisivo', en: 'Lit PBR Albedo + Emissive' },
      rightLabel: { es: 'Mapa Normal Tangencial (_n)', en: 'Procedural Normal Map (_n)' },
      caption: {
        es: 'Comparación sobre los tres jefes de dominio y mampostería de ruinas: iluminación dinámica 2D frente a sus mapas normales generados en Python.',
        en: 'Direct comparison across the three domain bosses and ruin tiles: dynamic 2D torch lighting versus procedural tangent-space normal maps.',
      },
      aspect: '16 / 9',
    },
    gallery: [
      {
        type: 'video',
        src: './media/tier1/06-corona-de-ceniza/detail-worldmap.mp4',
        webm: './media/tier1/06-corona-de-ceniza/detail-worldmap.webm',
        poster: './media/tier1/06-corona-de-ceniza/detail-worldmap.webp',
        aspect: '16 / 10',
        caption: {
          es: 'Transición continua sin cortes desde el Bastión de Vaelgard iluminado por antorchas PBR hacia el Anillo 1 del mundo abierto.',
          en: 'Seamless zero-load transition from torchlit PBR stonework inside Vaelgard Bastion straight into Ring 1 of the open world.',
        },
      },
      {
        type: 'video',
        src: './media/tier1/06-corona-de-ceniza/pbr-relight-loop.mp4',
        webm: './media/tier1/06-corona-de-ceniza/pbr-relight-loop.webm',
        poster: './media/tier1/06-corona-de-ceniza/compare-albedo.webp',
        aspect: '16 / 9',
        caption: {
          es: 'Prueba de reiluminación dinámica 2D Blinn-Phong sobre los canales difuso, normal, especular y emisivo generados por código.',
          en: 'Dynamic 2D Blinn-Phong torchlight relighting pass over code-generated diffuse, normal, specular, and emissive channels.',
        },
      },
      {
        type: 'image',
        src: './media/tier1/06-corona-de-ceniza/detail-pbr-pipeline.webp',
        caption: {
          es: 'Disección de los 4 canales PBR procedurales (Albedo, Normal, Especular y Emisivo) producidos por gen_art.py.',
          en: '4-channel procedural PBR breakdown (Albedo, Normal, Specular, Emissive) synthesized by gen_art.py.',
        },
      },
    ],
    optical: {
      id: 'corona-de-ceniza',
      label: { es: '06 · Corona de Ceniza', en: '06 · Crown of Ash' },
      formula: 'L = A·(N·L_t) + S·(N·H)^n + E  |  0.86 ms/f',
      curvature: 0.22,
      flowShear: 0.42,
      dispersion: 0.08,
      thermalMix: 0.60,
      harmonicOrder: 6.0,
    },
  },
];

export const ARCHIVE_ITEMS: ArchiveItem[] = [
  {
    id: 'nocturno-obsidiana',
    code: 'A-01',
    category: 'games',
    categoryLabel: { es: 'UI Táctil · IA', en: 'Tactile UI · AI' },
    title: { es: 'Nocturno en el Obsidiana', en: 'Nocturne at the Obsidian' },
    stack: ['React', 'TypeScript', 'Node', 'Web Audio'],
    loc: '8.5K',
    summary: {
      es: 'Aventura noir de 1952 sobre escritorio físico sin burbujas de chat: lámpara reactiva, mesa de pruebas 3D, plano cianográfico y foley procedimental.',
      en: '1952 noir investigation built as a physical desk with zero chat bubbles: reactive lamp, 3D evidence tray, cyanotype blueprint, and procedural foley.',
    },
    previewImage: './media/archive/nocturno-obsidiana.webp',
  },
  {
    id: 'simulador-urbano-25d',
    code: 'A-02',
    category: 'simulation',
    categoryLabel: { es: 'Simulación · 3D', en: 'Simulation · 3D' },
    title: { es: 'Simulador Urbano 2.5D', en: '2.5D Urban Traffic Simulator' },
    stack: ['Three.js', 'TypeScript', 'Vite', 'Bloom'],
    loc: '50.3K',
    summary: {
      es: 'Motor urbano masivo con grafo viario (RoadGraph), tráfico autónomo, iluminación nocturna dinámica, IA táctica y constructor procedural de manzanas.',
      en: 'Large-scale urban engine featuring a RoadGraph network, autonomous traffic, dynamic night headlights, tactical AI, and procedural city blocks.',
    },
    previewImage: './media/archive/simulador-urbano-25d.webp',
  },
  {
    id: 'parabole',
    code: 'A-03',
    category: 'games',
    categoryLabel: { es: 'Motor Nativo 3D', en: 'Native 3D Engine' },
    title: { es: 'Parabole', en: 'Parabole' },
    stack: ['Unity 6', 'URP 17', 'C#', 'HLSL'],
    loc: '15.8K',
    summary: {
      es: 'Experiencia narrativa 3D en primera persona con escenas construidas por código en C#, iluminación URP atmosférica y verificador automático de caminabilidad.',
      en: 'First-person 3D narrative experience with code-built C# scenes, atmospheric URP lighting, and an automated walkability verifier.',
    },
    previewImage: './media/archive/parabole.webp',
  },
  {
    id: 'neurodrive-2d',
    code: 'A-04',
    category: 'ai',
    categoryLabel: { es: 'IA Evolutiva', en: 'Evolutionary AI' },
    title: { es: 'NeuroDrive 2D', en: 'NeuroDrive 2D' },
    stack: ['ES Modules', 'Canvas', 'NS-NEAT'],
    loc: '9.7K',
    summary: {
      es: 'Conducción autónoma por neuroevolución con canales MoTeC, círculo de adherencia de Kamm, sensores LiDAR, física seco/lluvia y editor de circuitos.',
      en: 'Neuroevolution autonomous racing with MoTeC telemetry channels, Kamm traction circle, LiDAR rays, dry/wet physics, and track editor.',
    },
    previewImage: './media/archive/neurodrive-2d.webp',
  },
  {
    id: 'audiolab-videoclips',
    code: 'A-05',
    category: 'media',
    categoryLabel: { es: 'Audio & Vídeo IA', en: 'AI Audio & Video' },
    title: { es: 'AudioLab AI & Motor de Videoclips', en: 'AudioLab AI & Music Video Engine' },
    stack: ['PyTorch CUDA', 'Demucs', 'Whisper', 'FastAPI'],
    loc: '5.7K',
    summary: {
      es: 'Separación en 4 stems optimizada para 4 GB VRAM, análisis LUFS EBU R128, extracción MIDI pYIN y generador procedural 2D reactivo a stems y BPM.',
      en: '4-stem source separation tuned for 4 GB VRAM, EBU R128 LUFS metering, pYIN MIDI extraction, and a stem/BPM-reactive procedural motion engine.',
    },
    previewImage: './media/archive/audiolab-videoclips.webp',
    previewVideo: {
      mp4: './media/archive/audiolab-videoclips.mp4',
      webm: './media/archive/audiolab-videoclips.webm',
    },
  },
  {
    id: 'topografia-dem-3d',
    code: 'A-06',
    category: 'media',
    categoryLabel: { es: 'Motion 3D · GIS', en: '3D Motion · GIS' },
    title: { es: 'Animación 3D Topográfica (DEM)', en: '3D Topographic DEM Animation' },
    stack: ['Blender bpy', 'bmesh', 'DEM', 'NumPy'],
    loc: '2.7K',
    summary: {
      es: 'Relieve alpino de alta precisión generado íntegramente por código a partir de modelos digitales de elevación reales y texturas satelitales.',
      en: 'High-precision alpine relief synthesized entirely via Python bpy/bmesh from real digital elevation models and satellite atlases.',
    },
    previewImage: './media/archive/topografia-dem-3d.webp',
    previewVideo: {
      mp4: './media/archive/topografia-dem-3d.mp4',
      webm: './media/archive/topografia-dem-3d.webm',
    },
  },
  {
    id: 'telescopio-roman',
    code: 'A-07',
    category: 'media',
    categoryLabel: { es: 'Visualización Científica', en: 'Scientific Viz' },
    title: { es: 'Render Gigapíxel Telescopio Roman', en: 'Roman Telescope Gigapixel Render' },
    stack: ['Python', 'TIFF Piramidal', 'FFmpeg 60fps'],
    loc: 'Pipeline',
    summary: {
      es: 'Motor piramidal y recorrido cinematográfico a 60 FPS sobre mosaicos astronómicos gigapíxel de campo profundo (Orión, Carina y Centro Galáctico).',
      en: 'Pyramidal tile engine and 60 FPS cinematic camera flight across gigapixel deep-space astronomical mosaics (Orion, Carina, Galactic Center).',
    },
    previewImage: './media/archive/telescopio-roman.webp',
    previewVideo: {
      mp4: './media/archive/telescopio-roman.mp4',
      webm: './media/archive/telescopio-roman.webm',
    },
  },
  {
    id: 'aventura-en-calma',
    code: 'A-08',
    category: 'education',
    categoryLabel: { es: 'Accesibilidad · Web', en: 'Accessibility · Web' },
    title: { es: 'Aventura en Calma', en: 'Calm Adventure' },
    stack: ['HTML5', 'CSS3', 'JS Vanilla', 'SVG'],
    loc: '9.9K',
    summary: {
      es: 'Colección de minijuegos educativos inclusivos sin cronómetros ni sobrecarga sensorial, con biblioteca propia de pictogramas vectoriales.',
      en: 'Inclusive educational minigames designed without timers or sensory overload, featuring a custom vector pictogram library.',
    },
    previewImage: './media/archive/aventura-en-calma.webp',
  },
  {
    id: 'f1-3d-ai',
    code: 'A-09',
    category: 'ai',
    categoryLabel: { es: 'IA · 3D Web', en: 'AI · Web 3D' },
    title: { es: 'F1 3D AI', en: 'F1 3D AI' },
    stack: ['Three.js', 'Blender GLB', 'EXR', 'GA'],
    loc: '11.9K',
    summary: {
      es: 'Circuito 3D con iluminación HDR y entrenamiento poblacional de 20 monoplazas autónomos guiados por rayos láser y telemetría de vuelta.',
      en: 'HDR-lit 3D circuit with population-level neuroevolution training 20 autonomous formula cars via raycast sensors and lap telemetry.',
    },
    previewImage: './media/archive/f1-3d-ai.webp',
  },
  {
    id: 'booster-catch',
    code: 'A-10',
    category: 'ai',
    categoryLabel: { es: 'IA Evolutiva · Física', en: 'Evolutionary AI · Physics' },
    title: { es: 'Booster Catch 2D', en: 'Booster Catch 2D' },
    stack: ['Canvas', 'MLP + GA', 'JS Vanilla'],
    loc: '3.7K',
    summary: {
      es: 'Simulador 2D de aterrizaje vertical y captura de propulsor entrenado con enjambres de 100 redes neuronales y modo de control manual.',
      en: '2D vertical rocket landing and tower-catch simulator trained with 100-agent neural swarms alongside manual flight telemetry.',
    },
    previewImage: './media/archive/booster-catch.webp',
  },
  {
    id: 'mini-llm-numpy',
    code: 'A-11',
    category: 'ai',
    categoryLabel: { es: 'Arquitectura IA', en: 'AI Architecture' },
    title: { es: 'Mini-LLM en NumPy Puro', en: 'Pure-NumPy Mini-LLM' },
    stack: ['Python', 'NumPy', 'Backprop Manual'],
    loc: '2.2K',
    summary: {
      es: 'Transformer decoder-only causal implementado íntegramente desde cero en NumPy puro: Pre-LN, atención multi-cabeza enmascarada, GELU, weight tying y gradientes analíticos.',
      en: 'Causal decoder-only Transformer written completely from scratch in pure NumPy: Pre-LN, masked multi-head attention, GELU, weight tying, and manual analytic backprop.',
    },
    previewImage: './media/archive/mini-llm-numpy.webp',
  },
  {
    id: 'desfasado-0714',
    code: 'A-12',
    category: 'games',
    categoryLabel: { es: 'Narrativa · Audio', en: 'Narrative · Audio' },
    title: { es: 'Desfasado: 07:14', en: 'Out of Phase: 07:14' },
    stack: ['JS Vanilla', 'Parser', 'Web Audio'],
    loc: '8.9K',
    summary: {
      es: 'Motor narrativo de terror psicológico slow-burn con analizador de comandos en lenguaje natural, métricas sensoriales y atmósfera sonora procedimental.',
      en: 'Slow-burn psychological narrative engine with natural-language command parser, live sensory metrics, and procedural Web Audio soundscapes.',
    },
    previewImage: './media/archive/desfasado-0714.webp',
  },
];
