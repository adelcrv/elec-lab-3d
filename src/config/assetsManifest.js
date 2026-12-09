/**
 * Centralized Assets, CAD Geometry, Textures, Materials, Atlas & Library Path Manifest.
 * Eliminates scattered GLB/JPG/PNG/CDN URLs across builders and enables automated offline bundling.
 */

export const THREE_VERSION = '0.170.0';
export const THREE_VENDOR_BASE = './vendor/three';

export const FINISH_PRESETS = Object.freeze([
  Object.freeze({ id: 'white', label: 'أبيض مطفي', file: 'Modelec Matt White.jpg', color: 0xf8fafc, metal: 0.04, rough: 0.46, logo: '#64748b', shadow: 0xdbe0e6 }),
  Object.freeze({ id: 'black', label: 'أسود مطفي', file: 'Modelec Matt Black.jpg', color: 0x383c42, metal: 0.08, rough: 0.56, logo: '#e2e8f0', shadow: 0x1f2937 }),
  Object.freeze({ id: 'nickel', label: 'نيكل مصقول', file: 'Modelec Brushed Nickel.jpg', color: 0xe2e8f0, metal: 0.82, rough: 0.28, logo: '#1e293b', shadow: 0x94a3b8 }),
  Object.freeze({ id: 'brass', label: 'نحاس مصقول', file: 'Modelec Brushed Brass.jpg', color: 0xf5d07a, metal: 0.84, rough: 0.26, logo: '#3f2e12', shadow: 0x926c24 }),
  Object.freeze({ id: 'gun', label: 'فولاذي داكن', file: 'Modelec Gun Metal.jpg', color: 0x9ca3af, metal: 0.78, rough: 0.34, logo: '#f1f5f9', shadow: 0x374151 })
]);

export const BOARD_FINISH_PRESETS = Object.freeze([
  Object.freeze({ id: 'dark_black', label: 'أسود قاتم' }),
  Object.freeze({ id: 'emerald_glass', label: 'أخضر زمردي زجاجي' }),
  Object.freeze({ id: 'orange', label: 'برتقالي' }),
  Object.freeze({ id: 'varnished_wood', label: 'بني خشبي مطلي بالبرنيق' })
]);

export const ASSETS_MANIFEST = Object.freeze({
  breakerGeometryUrl: './disjoncteur_406771.js',
  dracoDecoderPath: `${THREE_VENDOR_BASE}/examples/jsm/libs/draco/gltf/`,
  fonts: Object.freeze({
    oswald: './assets/fonts/oswald-latin.woff2',
    jetbrainsMono: './assets/fonts/jetbrains-mono-latin.woff2',
    cairoArabic: './assets/fonts/cairo-arabic-wght-normal.woff2',
    cairoLatin: './assets/fonts/cairo-latin-wght-normal.woff2'
  }),
  models: Object.freeze({
    driviaBox: './assets/models/drivia_box.glb',
    driviaPlastron: './assets/models/drivia_plastron.glb',
    driviaEarthBar: './assets/models/drivia_earth_bar.glb'
  }),
  textures: Object.freeze({
    atlas: './assets/textures/labels_atlas.png',
    modelecBaseDir: './textures/Modelec/',
    modelecFiles: Object.freeze([
      'Modelec Brushed Brass.jpg',
      'Modelec Brushed Nickel.jpg',
      'Modelec Gun Metal.jpg',
      'Modelec Matt Black.jpg',
      'Modelec Matt White.jpg',
      'Modelec Stabilized steel.jpg'
    ])
  }),
  branding: Object.freeze({
    cfpaLogo: './assets/branding/cfpa_logo.jpg',
    sanaaCampaign: './assets/branding/sanaa_campaign.jpg'
  }),
  edu: Object.freeze({
    earthingRcd: './assets/edu/earthing_rcd.jpg',
    rcdBreaker: './assets/edu/rcd_breaker.jpg',
    ppeHelmet: './assets/edu/ppe_gloves_helmet.jpg',
    ppeBoots: './assets/edu/ppe_workwear_boots.jpg',
    efficiencyLed: './assets/edu/efficiency_led_panel.jpg',
    toolsPliers: './assets/edu/tools_insulated_vde.jpg',
    toolsMultimeter: './assets/edu/tools_multimeter.jpg',
    toolsChaser: './assets/edu/tools_rotary_chaser.jpg',
    toolsTrowel: './assets/edu/tools_mortar_plaster.jpg',
    toolsLaser: './assets/edu/tools_laser_level.jpg',
    careerElectrician: './assets/edu/career_electrician.jpg'
  }),
  atlas: Object.freeze({
    size: 1024,
    paddingPx: 1,
    rects: Object.freeze({
      mc_upper: Object.freeze({ x: 0, y: 0, w: 1020, h: 210 }),
      mc_lower: Object.freeze({ x: 0, y: 212, w: 1020, h: 338 }),
      rcd_upper: Object.freeze({ x: 0, y: 554, w: 512, h: 180 }),
      rcd_lower: Object.freeze({ x: 512, y: 554, w: 512, h: 210 }),
      sw_logo: Object.freeze({ x: 0, y: 766, w: 256, h: 64 }),
      on_badge: Object.freeze({ x: 256, y: 766, w: 256, h: 64 }),
      off_badge: Object.freeze({ x: 512, y: 766, w: 256, h: 64 }),
      badge_L_red: Object.freeze({ x: 0, y: 832, w: 128, h: 128 }),
      badge_L_orange: Object.freeze({ x: 128, y: 832, w: 128, h: 128 }),
      badge_1_orange: Object.freeze({ x: 256, y: 832, w: 128, h: 128 }),
      badge_2_purple: Object.freeze({ x: 384, y: 832, w: 128, h: 128 }),
      badge_N_blue: Object.freeze({ x: 512, y: 832, w: 128, h: 128 }),
      badge_N_box: Object.freeze({ x: 640, y: 832, w: 128, h: 128 })
    })
  })
});

export function getModelecTextureUrl(file) {
  return `${ASSETS_MANIFEST.textures.modelecBaseDir}${encodeURIComponent(file)}`;
}
