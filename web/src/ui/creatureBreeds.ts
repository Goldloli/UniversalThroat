/**
 * Mainstream Dog (8 breeds), Cat (7 breeds), and Songbird (3 archetypes) physical vocal-tract
 * presets & automatic closest-breed matching for Animal Voice Cloning.
 *
 * Allometry & acoustic anchors follow Riede & Fitch (1999) for domestic dog vocal tract length
 * variation (toy ~10 cm to giant ~35 cm) and feline vocal-tract/glottal acoustics (kitten to
 * Maine Coon, brachycephalic British Shorthair/Persian to reedy nasal Siamese).
 */

import type { CallKey, CreatureBodyProfile } from "../wasm/types.ts";
import type { CloneSpeciesId } from "./creatureCloneDsp.ts";

interface DogBarkPulse {
  t0: number;
  dur: number;
  f0Start: number;
  f0Peak: number;
  f0End: number;
  mouth: number;
  tongue: number;
  roughOn: number;
  roughMid: number;
  roughOff: number;
  press: number;
  nasal?: number;
}

/**
 * Build a multi-bark CallKey sequence aligned to real canine bark acoustics (`esc50` / `fsd_bark`
 * CHBC0002 manifold: crisp 24ms jaw snap, steady/arched 350–915 Hz bark pitch instead of low
 * growl drop, neutral tongue 0.46–0.56, and natural inter-bark cadence asymmetry).
 */
function makeDogBarkKeys(pulses: DogBarkPulse[]): CallKey[] {
  const keys: CallKey[] = [];
  for (const p of pulses) {
    const t0 = p.t0;
    const nasal = p.nasal ?? 0.04;
    const tAtt = t0 + Math.min(0.024, p.dur * 0.18);
    const tPk1 = t0 + p.dur * 0.36;
    const tPk2 = t0 + p.dur * 0.78;
    const tRel = t0 + p.dur;
    keys.push({ t: t0, v: { gate: 0.0, pitch: p.f0Start, mouth: 0.22, tongue: p.tongue - 0.04, rough: p.roughOn, nasal, pressure: 11.5 } });
    keys.push({ t: tAtt, v: { gate: 0.96, pitch: p.f0Peak * 0.96, mouth: p.mouth * 0.84, tongue: p.tongue + 0.01, rough: p.roughOn, nasal, pressure: p.press * 0.92 }, curve: "exp" });
    keys.push({ t: tPk1, v: { gate: 1.0, pitch: p.f0Peak, mouth: p.mouth, tongue: p.tongue + 0.03, rough: p.roughMid, nasal, pressure: p.press }, curve: "exp" });
    keys.push({ t: tPk2, v: { gate: 0.84, pitch: p.f0Peak * 0.95, mouth: p.mouth * 0.72, tongue: p.tongue - 0.01, rough: p.roughOff, nasal, pressure: p.press * 0.80 }, curve: "exp" });
    keys.push({ t: tRel, v: { gate: 0.0, pitch: p.f0End, mouth: 0.20, tongue: p.tongue - 0.05, rough: p.roughOff, nasal, pressure: 9.0 }, curve: "exp" });
  }
  return keys;
}

/** Realistic canine bark contour for the default Wolf/Dog "Bark" button (verified with CHBC0002). */
export const WOLF_DEFAULT_BARK_PITCH_REF = 460;
export const WOLF_DEFAULT_BARK_KEYS: CallKey[] = makeDogBarkKeys([
  { t0: 0.05, dur: 0.175, f0Start: 410, f0Peak: 475, f0End: 400, mouth: 0.95, tongue: 0.49, roughOn: 0.60, roughMid: 0.51, roughOff: 0.57, press: 27.5, nasal: 0.03 },
  { t0: 0.38, dur: 0.195, f0Start: 390, f0Peak: 455, f0End: 375, mouth: 0.97, tongue: 0.48, roughOn: 0.63, roughMid: 0.54, roughOff: 0.60, press: 28.0, nasal: 0.03 },
]);

export interface BreedPreset {
  id: string;
  speciesId: CloneSpeciesId;
  emoji: string;
  name: { zh: string; en: string; ja: string };
  tag: { zh: string; en: string; ja: string };
  /** Built-in call id that best showcases this breed's signature voice. */
  showcaseCall: string;
  /** Optional breed-authentic CallKey contour (used for crisp canine barks calibrated to CHBC0002). */
  showcaseKeys?: CallKey[];
  showcasePitchRef?: number;
  body: CreatureBodyProfile;
}

export const BREED_PRESETS: readonly BreedPreset[] = [
  // ── 8 Mainstream Dog Breeds (`wolf` canine airway) ──────────────────────────
  {
    id: "dog_chihuahua",
    speciesId: "wolf",
    emoji: "🐕",
    name: { zh: "吉娃娃 / 博美", en: "Chihuahua / Pom", ja: "チワワ / ポメ" },
    tag: { zh: "超小型·尖亮连吠", en: "Toy · high yip", ja: "超小型・高音" },
    showcaseCall: "bark",
    showcasePitchRef: 810,
    showcaseKeys: makeDogBarkKeys([
      { t0: 0.04, dur: 0.115, f0Start: 730, f0Peak: 825, f0End: 690, mouth: 0.88, tongue: 0.54, roughOn: 0.56, roughMid: 0.48, roughOff: 0.54, press: 25.5, nasal: 0.05 },
      { t0: 0.23, dur: 0.148, f0Start: 785, f0Peak: 915, f0End: 740, mouth: 0.94, tongue: 0.56, roughOn: 0.58, roughMid: 0.50, roughOff: 0.58, press: 27.5, nasal: 0.06 },
      { t0: 0.51, dur: 0.100, f0Start: 700, f0Peak: 780, f0End: 650, mouth: 0.82, tongue: 0.52, roughOn: 0.54, roughMid: 0.46, roughOff: 0.52, press: 23.0, nasal: 0.04 },
    ]),
    body: {
      tractScale: 0.45,
      muzzleRatio: 0.78,
      pitchScale: 1.85,
      brightnessDb: 1.4,
      roughnessBias: -0.14,
      nasalBias: 0.0,
      softness: 0.08,
      eqGainsDb: [-3.0, -1.8, 0.8, 1.4, 0.6, -0.4],
    },
  },
  {
    id: "dog_teddy",
    speciesId: "wolf",
    emoji: "🐩",
    name: { zh: "泰迪 / 比熊", en: "Toy Poodle / Bichon", ja: "トイプードル" },
    tag: { zh: "小型·清脆活泼", en: "Small · crisp", ja: "小型・軽快" },
    showcaseCall: "bark",
    showcasePitchRef: 685,
    showcaseKeys: makeDogBarkKeys([
      { t0: 0.04, dur: 0.130, f0Start: 610, f0Peak: 685, f0End: 590, mouth: 0.90, tongue: 0.53, roughOn: 0.55, roughMid: 0.47, roughOff: 0.52, press: 26.0, nasal: 0.05 },
      { t0: 0.26, dur: 0.150, f0Start: 650, f0Peak: 745, f0End: 625, mouth: 0.94, tongue: 0.54, roughOn: 0.57, roughMid: 0.49, roughOff: 0.55, press: 27.5, nasal: 0.05 },
      { t0: 0.55, dur: 0.115, f0Start: 590, f0Peak: 660, f0End: 560, mouth: 0.86, tongue: 0.51, roughOn: 0.54, roughMid: 0.46, roughOff: 0.52, press: 24.0, nasal: 0.04 },
    ]),
    body: {
      tractScale: 0.56,
      muzzleRatio: 0.86,
      pitchScale: 1.54,
      brightnessDb: 1.4,
      roughnessBias: -0.10,
      nasalBias: 0.02,
      softness: 0.06,
      eqGainsDb: [-1.8, -0.4, 1.2, 1.2, 0.6, -0.2],
    },
  },
  {
    id: "dog_corgi",
    speciesId: "wolf",
    emoji: "🦊",
    name: { zh: "柯基 / 柴犬", en: "Corgi / Shiba Inu", ja: "コーギー / 柴犬" },
    tag: { zh: "中小型·亮朗警报吠", en: "Medium · bright", ja: "中小型・明るい" },
    showcaseCall: "bark",
    showcasePitchRef: 545,
    showcaseKeys: makeDogBarkKeys([
      { t0: 0.05, dur: 0.155, f0Start: 475, f0Peak: 540, f0End: 465, mouth: 0.92, tongue: 0.50, roughOn: 0.58, roughMid: 0.49, roughOff: 0.55, press: 26.5, nasal: 0.04 },
      { t0: 0.34, dur: 0.175, f0Start: 495, f0Peak: 590, f0End: 485, mouth: 0.96, tongue: 0.52, roughOn: 0.60, roughMid: 0.52, roughOff: 0.58, press: 28.0, nasal: 0.04 },
    ]),
    body: {
      tractScale: 0.72,
      muzzleRatio: 0.92,
      pitchScale: 1.24,
      brightnessDb: 0.6,
      roughnessBias: -0.06,
      nasalBias: 0.0,
      softness: 0.06,
      eqGainsDb: [-0.2, 1.0, 1.2, 0.4, -0.4, -0.8],
    },
  },
  {
    id: "dog_bulldog",
    speciesId: "wolf",
    emoji: "🐶",
    name: { zh: "法斗 / 巴哥 / 斗牛", en: "Bulldog / Pug", ja: "フレブル / パグ" },
    tag: { zh: "短鼻扁脸·沙哑短吠", en: "Flat-face · gruff", ja: "短頭種・ハスキー" },
    showcaseCall: "bark",
    showcasePitchRef: 425,
    showcaseKeys: makeDogBarkKeys([
      { t0: 0.05, dur: 0.145, f0Start: 375, f0Peak: 435, f0End: 365, mouth: 0.88, tongue: 0.48, roughOn: 0.64, roughMid: 0.56, roughOff: 0.60, press: 26.5, nasal: 0.03 },
      { t0: 0.34, dur: 0.195, f0Start: 345, f0Peak: 405, f0End: 330, mouth: 0.95, tongue: 0.46, roughOn: 0.68, roughMid: 0.60, roughOff: 0.64, press: 28.0, nasal: 0.03 },
    ]),
    body: {
      tractScale: 0.78,
      muzzleRatio: 0.66,
      pitchScale: 0.94,
      brightnessDb: -1.0,
      roughnessBias: 0.14,
      nasalBias: -0.04,
      softness: -0.10,
      eqGainsDb: [2.0, 2.2, 0.8, -0.8, -1.6, -1.6],
    },
  },
  {
    id: "dog_husky",
    speciesId: "wolf",
    emoji: "🐺",
    name: { zh: "哈士奇", en: "Siberian Husky", ja: "ハスキー" },
    tag: { zh: "话痨长嚎·顺滑元音", en: "Talkative howl", ja: "おしゃべり遠吠え" },
    showcaseCall: "howl",
    body: {
      tractScale: 0.94,
      muzzleRatio: 1.06,
      pitchScale: 1.06,
      brightnessDb: 0.4,
      roughnessBias: -0.02,
      nasalBias: 0.16,
      softness: 0.18,
      eqGainsDb: [-0.4, 1.0, 1.2, 0.5, -0.5, -0.6],
    },
  },
  {
    id: "dog_golden",
    speciesId: "wolf",
    emoji: "🦮",
    name: { zh: "金毛 / 拉布拉多", en: "Golden / Labrador", ja: "ゴールデン / ラブ" },
    tag: { zh: "中大型·浑厚温暖", en: "Large · warm bark", ja: "大型・温厚" },
    showcaseCall: "bark",
    showcasePitchRef: 430,
    showcaseKeys: makeDogBarkKeys([
      // Organic asymmetric greeting pair: brisk warm alert bark -> fuller, deeper resonant answering woof
      { t0: 0.05, dur: 0.175, f0Start: 385, f0Peak: 452, f0End: 365, mouth: 0.95, tongue: 0.48, roughOn: 0.58, roughMid: 0.48, roughOff: 0.54, press: 27.2, nasal: 0.03 },
      { t0: 0.41, dur: 0.235, f0Start: 355, f0Peak: 418, f0End: 315, mouth: 0.98, tongue: 0.45, roughOn: 0.63, roughMid: 0.53, roughOff: 0.60, press: 28.0, nasal: 0.04 },
    ]),
    body: {
      tractScale: 1.06,
      muzzleRatio: 1.02,
      pitchScale: 0.98,
      brightnessDb: -0.4,
      roughnessBias: -0.05,
      nasalBias: -0.05,
      softness: 0.0,
      eqGainsDb: [2.4, 2.4, 0.8, -0.6, -1.2, -1.4],
    },
  },
  {
    id: "dog_shepherd",
    speciesId: "wolf",
    emoji: "🐕‍🦺",
    name: { zh: "德牧 / 罗威纳", en: "German Shepherd", ja: "シェパード" },
    tag: { zh: "大型·威严警报吠", en: "Guard · punchy", ja: "大型・力強い" },
    showcaseCall: "bark",
    showcasePitchRef: 430,
    showcaseKeys: makeDogBarkKeys([
      { t0: 0.05, dur: 0.175, f0Start: 390, f0Peak: 455, f0End: 380, mouth: 0.95, tongue: 0.48, roughOn: 0.62, roughMid: 0.53, roughOff: 0.58, press: 28.0, nasal: 0.03 },
      { t0: 0.37, dur: 0.195, f0Start: 375, f0Peak: 435, f0End: 360, mouth: 0.98, tongue: 0.47, roughOn: 0.65, roughMid: 0.56, roughOff: 0.62, press: 28.0, nasal: 0.03 },
    ]),
    body: {
      tractScale: 1.12,
      muzzleRatio: 1.04,
      pitchScale: 0.88,
      brightnessDb: -0.3,
      roughnessBias: 0.04,
      nasalBias: -0.05,
      softness: -0.06,
      eqGainsDb: [2.4, 2.0, 0.8, 0.0, -1.0, -1.4],
    },
  },
  {
    id: "dog_mastiff",
    speciesId: "wolf",
    emoji: "🦁",
    name: { zh: "藏獒 / 圣伯纳", en: "Mastiff / Giant", ja: "マスチフ / 超大型" },
    tag: { zh: "巨型·胸腔低频轰鸣", en: "Giant · deep boom", ja: "超大型・重低音" },
    showcaseCall: "bark",
    showcasePitchRef: 365,
    showcaseKeys: makeDogBarkKeys([
      // In-manifold giant-breed asymmetric pair (360-405 Hz): brisk authoritative first woof ->
      // fuller, heavier, slightly lower answering boom with extended chest decay.
      { t0: 0.05, dur: 0.192, f0Start: 338, f0Peak: 402, f0End: 340, mouth: 0.95, tongue: 0.49, roughOn: 0.62, roughMid: 0.54, roughOff: 0.60, press: 27.6, nasal: 0.03 },
      { t0: 0.45, dur: 0.242, f0Start: 302, f0Peak: 365, f0End: 290, mouth: 0.98, tongue: 0.45, roughOn: 0.68, roughMid: 0.62, roughOff: 0.67, press: 28.0, nasal: 0.04 },
    ]),
    body: {
      tractScale: 1.32,
      muzzleRatio: 0.96,
      pitchScale: 0.78,
      brightnessDb: -0.5,
      roughnessBias: 0.02,
      nasalBias: -0.06,
      softness: -0.06,
      eqGainsDb: [3.6, 2.8, 1.2, 0.2, -1.2, -1.8],
    },
  },

  // ── 7 Mainstream Cat Breeds (`cat` feline airway) ───────────────────────────
  {
    id: "cat_kitten",
    speciesId: "cat",
    emoji: "🍼",
    name: { zh: "小奶猫 / 幼猫", en: "Kitten", ja: "子猫" },
    tag: { zh: "幼年·清细高音", en: "Tiny · high mew", ja: "小さい・高音" },
    showcaseCall: "meow",
    body: {
      tractScale: 0.62,
      muzzleRatio: 0.85,
      pitchScale: 1.46,
      brightnessDb: 1.4,
      roughnessBias: 0.0,
      nasalBias: 0.06,
      softness: 0.30,
      eqGainsDb: [-2.4, -1.0, 0.8, 1.6, 0.8, -0.4],
    },
  },
  {
    id: "cat_munchkin",
    speciesId: "cat",
    emoji: "🐾",
    name: { zh: "曼基康 / 矮脚猫", en: "Munchkin", ja: "マンチカン" },
    tag: { zh: "娇小·甜脆活泼", en: "Petite · sweet", ja: "小柄・甘い声" },
    showcaseCall: "meow",
    body: {
      tractScale: 0.78,
      muzzleRatio: 0.90,
      pitchScale: 1.24,
      brightnessDb: 1.4,
      roughnessBias: 0.0,
      nasalBias: 0.06,
      softness: 0.12,
      eqGainsDb: [-1.5, -0.5, 0.8, 1.4, 0.8, 0.2],
    },
  },
  {
    id: "cat_tabby",
    speciesId: "cat",
    emoji: "🐱",
    name: { zh: "中华田园猫 / 橘猫 / 美短", en: "Tabby / Domestic", ja: "茶トラ / アメショ" },
    tag: { zh: "标准家猫·均衡清晰", en: "Classic · balanced", ja: "標準・クリア" },
    showcaseCall: "meow",
    body: {
      tractScale: 1.0,
      muzzleRatio: 1.0,
      pitchScale: 1.0,
      brightnessDb: 0.0,
      roughnessBias: 0.0,
      nasalBias: 0.0,
      softness: 0.0,
      eqGainsDb: [0, 0, 0, 0, 0, 0],
    },
  },
  {
    id: "cat_british",
    speciesId: "cat",
    emoji: "🧸",
    name: { zh: "英短 / 加菲 / 波斯", en: "British / Persian", ja: "ブリショー / ペルシャ" },
    tag: { zh: "圆脸短鼻·温柔醇厚", en: "Round-face · velvety", ja: "丸顔・まろやか" },
    showcaseCall: "meow",
    body: {
      tractScale: 0.98,
      muzzleRatio: 0.82,
      pitchScale: 0.88,
      brightnessDb: -2.8,
      roughnessBias: 0.0,
      nasalBias: -0.22,
      softness: 0.36,
      eqGainsDb: [2.2, 2.6, -0.4, -2.4, -2.8, -2.4],
    },
  },
  {
    id: "cat_ragdoll",
    speciesId: "cat",
    emoji: "🎀",
    name: { zh: "布偶猫", en: "Ragdoll", ja: "ラグドール" },
    tag: { zh: "柔美轻气声·软糯", en: "Silky · soft & airy", ja: "柔らかく甘い" },
    showcaseCall: "meow",
    body: {
      tractScale: 1.04,
      muzzleRatio: 0.88,
      pitchScale: 1.10,
      brightnessDb: -0.8,
      roughnessBias: 0.0,
      nasalBias: 0.08,
      softness: 0.35,
      eqGainsDb: [0.5, 0.8, 0.6, 0.0, -1.2, -1.2],
    },
  },
  {
    id: "cat_siamese",
    speciesId: "cat",
    emoji: "🐈‍⬛",
    name: { zh: "暹罗猫 / 东方短毛猫", en: "Siamese / Oriental", ja: "シャム / オリエンタル" },
    tag: { zh: "长吻强鼻音·大嗓门", en: "Reedy · loud nasal", ja: "鼻声・通る声" },
    showcaseCall: "meow",
    body: {
      tractScale: 0.98,
      muzzleRatio: 1.16,
      pitchScale: 0.88,
      brightnessDb: 2.6,
      roughnessBias: 0.0,
      nasalBias: 0.42,
      softness: -0.28,
      eqGainsDb: [-1.0, -0.5, 2.2, 2.4, 1.2, 0.0],
    },
  },
  {
    id: "cat_mainecoon",
    speciesId: "cat",
    emoji: "🐯",
    name: { zh: "缅因猫 / 挪威森林猫", en: "Maine Coon", ja: "メインクーン" },
    tag: { zh: "巨型大猫·醇厚共鸣", en: "Giant · deep resonant", ja: "大型・深い響き" },
    showcaseCall: "meow",
    body: {
      tractScale: 1.38,
      muzzleRatio: 1.08,
      pitchScale: 0.76,
      brightnessDb: -2.2,
      roughnessBias: 0.0,
      nasalBias: 0.04,
      softness: 0.16,
      eqGainsDb: [3.6, 3.0, 0.8, -1.0, -2.0, -2.2],
    },
  },

  // ── 3 Songbird Archetypes (`songbird`) ──────────────────────────────────────
  {
    id: "bird_canary",
    speciesId: "songbird",
    emoji: "🐤",
    name: { zh: "金丝雀 / 柳莺", en: "Canary / Warbler", ja: "カナリア / ウグイス" },
    tag: { zh: "清脆高音颤鸣", en: "Bright high trill", ja: "澄んだ高音トリル" },
    showcaseCall: "trill",
    showcasePitchRef: 3600,
    showcaseKeys: (() => {
      // Authentic 2-phrase musical Canary song:
      // Phrase 1: 3 crystal-clear liquid pitched whistles (curved arches, zero metallic buzz)
      // Phrase 2: Fluid accelerating-decelerating sparkling canary trill resolving on a bright sweet bell note.
      const keys: CallKey[] = [
        { t: 0.0, v: { gate: 0.0, pitch: 2850, voices: 0.0, drive: 0.11, tension: 0.48, purity: 0.96, gape: 0.42, pressure: 0.66 } },
        // Whistle 1: warm rising flute chirp
        { t: 0.02, v: { gate: 0.0, pitch: 2880, drive: 0.11, purity: 0.96, gape: 0.42, pressure: 0.72 }, curve: "step" },
        { t: 0.045, v: { gate: 0.80, pitch: 3180, gape: 0.52, pressure: 0.86 }, curve: "exp" },
        { t: 0.145, v: { gate: 0.72, pitch: 3580, gape: 0.58, pressure: 0.78 }, curve: "exp" },
        { t: 0.185, v: { gate: 0.0, pitch: 3340, gape: 0.36, pressure: 0.52 }, curve: "exp" },
        // Whistle 2: expressive liquid canary arch
        { t: 0.24, v: { gate: 0.0, pitch: 3620, drive: 0.11, gape: 0.46, pressure: 0.76 }, curve: "step" },
        { t: 0.265, v: { gate: 0.86, pitch: 4180, gape: 0.62, pressure: 0.92 }, curve: "exp" },
        { t: 0.34, v: { gate: 0.80, pitch: 4480, gape: 0.66, pressure: 0.86 }, curve: "exp" },
        { t: 0.41, v: { gate: 0.62, pitch: 3820, gape: 0.52, pressure: 0.72 }, curve: "exp" },
        { t: 0.455, v: { gate: 0.0, pitch: 3560, gape: 0.34, pressure: 0.50 }, curve: "exp" },
        // Whistle 3: bright playful upbeat scoop into the trill
        { t: 0.51, v: { gate: 0.0, pitch: 3920, drive: 0.12, gape: 0.48, pressure: 0.78 }, curve: "step" },
        { t: 0.535, v: { gate: 0.84, pitch: 4680, gape: 0.64, pressure: 0.90 }, curve: "exp" },
        { t: 0.61, v: { gate: 0.0, pitch: 4240, gape: 0.36, pressure: 0.54 }, curve: "exp" },
      ];
      // Phrase 2: Organic non-periodic 2-part canary trill (eliminating any mechanical regularity!):
      // Mini-trill A: 5 accelerating curved upsweeps -> brief 52ms avian breath catch ->
      // Mini-trill B: 4 higher-register sparkling warbles resolving into a sweet rising bell whistle.
      let t = 0.68;
      const trillA: Array<[number, number, number, number]> = [
        [0.078, 2940, 3920, 0.72],
        [0.064, 3120, 4180, 0.84],
        [0.058, 3260, 4380, 0.92],
        [0.066, 3180, 4260, 0.86],
        [0.076, 3040, 4050, 0.76],
      ];
      for (const [per, fLo, fHi, amp] of trillA) {
        const pres = 0.72 + 0.22 * amp;
        keys.push({ t, v: { gate: 0.0, pitch: fLo, drive: 0.12, purity: 0.95, gape: 0.44, pressure: pres }, curve: "step" });
        keys.push({ t: t + per * 0.17, v: { gate: amp, pitch: fLo * 1.09, gape: 0.56 }, curve: "exp" });
        keys.push({ t: t + per * 0.58, v: { gate: amp * 0.86, pitch: fHi, gape: 0.66 }, curve: "exp" });
        keys.push({ t: t + per * 0.78, v: { gate: 0.0, pitch: fHi * 0.93, gape: 0.36 }, curve: "exp" });
        t += per;
      }
      t += 0.052; // natural mini-breath catch between trill motifs
      const trillB: Array<[number, number, number, number]> = [
        [0.070, 3520, 4620, 0.84],
        [0.056, 3780, 4880, 0.92],
        [0.062, 3660, 4760, 0.88],
        [0.074, 3480, 4520, 0.78],
      ];
      for (const [per, fLo, fHi, amp] of trillB) {
        const pres = 0.74 + 0.20 * amp;
        keys.push({ t, v: { gate: 0.0, pitch: fLo, drive: 0.11, purity: 0.96, gape: 0.48, pressure: pres }, curve: "step" });
        keys.push({ t: t + per * 0.15, v: { gate: amp, pitch: fHi, gape: 0.66 }, curve: "exp" });
        keys.push({ t: t + per * 0.58, v: { gate: amp * 0.84, pitch: fLo * 1.12, gape: 0.54 }, curve: "exp" });
        keys.push({ t: t + per * 0.78, v: { gate: 0.0, pitch: fLo, gape: 0.36 }, curve: "exp" });
        t += per;
      }
      // Joyful sweet resolving canary bell whistle
      t += 0.045;
      keys.push({ t, v: { gate: 0.0, pitch: 4160, drive: 0.10, purity: 0.96, gape: 0.48, pressure: 0.76 }, curve: "step" });
      keys.push({ t: t + 0.028, v: { gate: 0.84, pitch: 4880, gape: 0.64, pressure: 0.88 }, curve: "exp" });
      keys.push({ t: t + 0.145, v: { gate: 0.58, pitch: 4540, gape: 0.50, pressure: 0.70 }, curve: "exp" });
      keys.push({ t: t + 0.205, v: { gate: 0.0, pitch: 4220, gape: 0.32, pressure: 0.46 }, curve: "exp" });
      return keys;
    })(),
    body: {
      tractScale: 0.86,
      muzzleRatio: 1.0,
      pitchScale: 1.15,
      brightnessDb: 0.2,
      roughnessBias: -0.24,
      nasalBias: 0.0,
      softness: 0.42,
      eqGainsDb: [-1.5, -1.0, -0.6, 1.0, 1.2, -0.6],
    },
  },
  {
    id: "bird_thrush",
    speciesId: "songbird",
    emoji: "🐦",
    name: { zh: "画眉 / 知更鸟", en: "Thrush / Robin", ja: "ツグミ / コマドリ" },
    tag: { zh: "圆润双声部笛音", en: "Liquid flute duet", ja: "澄んだフルート声" },
    showcaseCall: "flute",
    body: {
      tractScale: 1.0,
      muzzleRatio: 1.0,
      pitchScale: 1.0,
      brightnessDb: 0.0,
      roughnessBias: 0.0,
      nasalBias: 0.0,
      softness: 0.0,
      eqGainsDb: [0, 0, 0, 0, 0, 0],
    },
  },
  {
    id: "bird_finch",
    speciesId: "songbird",
    emoji: "🦜",
    name: { zh: "文鸟 / 虎皮鹦鹉", en: "Finch / Budgie", ja: "文鳥 / セキセイ" },
    tag: { zh: "活力颗粒啾鸣", en: "Lively raspy chirp", ja: "元気なさえずり" },
    showcaseCall: "buzz",
    body: {
      tractScale: 0.90,
      muzzleRatio: 1.0,
      pitchScale: 0.82,
      brightnessDb: 0.8,
      roughnessBias: 0.22,
      nasalBias: 0.0,
      softness: 0.0,
      eqGainsDb: [0, 0, 0.8, 1.5, 0.8, 0],
    },
  },
] as const;

export function breedsForSpecies(speciesId: CloneSpeciesId): BreedPreset[] {
  return BREED_PRESETS.filter((b) => b.speciesId === speciesId);
}

export function breedById(id: string): BreedPreset | undefined {
  return BREED_PRESETS.find((b) => b.id === id);
}

/** Find the closest breed preset to an extracted `CreatureBodyProfile` within a species. */
export function matchClosestBreed(
  speciesId: CloneSpeciesId,
  body: CreatureBodyProfile,
): { breed: BreedPreset; confidence: number; distance: number } {
  const candidates = breedsForSpecies(speciesId);
  let best = candidates[0];
  let bestDist = Infinity;

  const s = Math.max(0.3, body.tractScale);
  const p = Math.max(0.3, body.pitchScale);
  const mr = body.muzzleRatio ?? 1.0;
  const br = body.brightnessDb ?? 0.0;
  const rg = body.roughnessBias ?? 0.0;
  const ns = body.nasalBias ?? 0.0;
  const sf = body.softness ?? 0.0;

  for (const b of candidates) {
    const bp = b.body;
    const dTract = Math.log(s / bp.tractScale) * 2.2;
    const dPitch = Math.log(p / bp.pitchScale) * 2.4;
    const dMuzzle = (mr - (bp.muzzleRatio ?? 1.0)) * 2.0;
    const dBright = (br - bp.brightnessDb) / 3.5;
    const dRough = (rg - bp.roughnessBias) * 2.6;
    const dNasal = (ns - (bp.nasalBias ?? 0.0)) * 2.2;
    const dSoft = (sf - (bp.softness ?? 0.0)) * 2.2;
    const dist = Math.sqrt(
      dTract * dTract +
        dPitch * dPitch +
        dMuzzle * dMuzzle +
        dBright * dBright +
        dRough * dRough +
        dNasal * dNasal +
        dSoft * dSoft,
    );
    if (dist < bestDist) {
      bestDist = dist;
      best = b;
    }
  }
  const confidence = Math.round(Math.max(0, Math.min(1, Math.exp(-bestDist * 0.65))) * 100) / 100;
  return { breed: best, confidence, distance: Math.round(bestDist * 100) / 100 };
}
