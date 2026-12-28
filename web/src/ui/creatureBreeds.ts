/**
 * Mainstream Dog (8 breeds), Cat (7 breeds), and Songbird (3 archetypes) physical vocal-tract
 * presets & automatic closest-breed matching for Animal Voice Cloning.
 *
 * Allometry & acoustic anchors follow Riede & Fitch (1999) for domestic dog vocal tract length
 * variation (toy ~10 cm to giant ~35 cm) and feline vocal-tract/glottal acoustics (kitten to
 * Maine Coon, brachycephalic British Shorthair/Persian to reedy nasal Siamese).
 */

import type { CreatureBodyProfile } from "../wasm/types.ts";
import type { CloneSpeciesId } from "./creatureCloneDsp.ts";

export interface BreedPreset {
  id: string;
  speciesId: CloneSpeciesId;
  emoji: string;
  name: { zh: string; en: string; ja: string };
  tag: { zh: string; en: string; ja: string };
  /** Built-in call id that best showcases this breed's signature voice. */
  showcaseCall: string;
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
    body: {
      tractScale: 0.42,
      muzzleRatio: 0.76,
      pitchScale: 1.92,
      brightnessDb: 2.6,
      roughnessBias: -0.20,
      nasalBias: 0.04,
      softness: 0.06,
      eqGainsDb: [-3.6, -2.6, 0.4, 2.6, 2.0, 0.8],
    },
  },
  {
    id: "dog_teddy",
    speciesId: "wolf",
    emoji: "🐩",
    name: { zh: "泰迪 / 比熊", en: "Toy Poodle / Bichon", ja: "トイプードル" },
    tag: { zh: "小型·清脆活泼", en: "Small · crisp", ja: "小型・軽快" },
    showcaseCall: "bark",
    body: {
      tractScale: 0.54,
      muzzleRatio: 0.85,
      pitchScale: 1.58,
      brightnessDb: 2.2,
      roughnessBias: -0.10,
      nasalBias: 0.08,
      softness: 0.05,
      eqGainsDb: [-2.2, -0.8, 1.2, 1.8, 1.2, 0.4],
    },
  },
  {
    id: "dog_corgi",
    speciesId: "wolf",
    emoji: "🦊",
    name: { zh: "柯基 / 柴犬", en: "Corgi / Shiba Inu", ja: "コーギー / 柴犬" },
    tag: { zh: "中小型·亮朗鼻音", en: "Medium · bright", ja: "中小型・明るい" },
    showcaseCall: "bark",
    body: {
      tractScale: 0.68,
      muzzleRatio: 0.90,
      pitchScale: 1.28,
      brightnessDb: 1.5,
      roughnessBias: -0.10,
      nasalBias: 0.06,
      softness: 0.10,
      eqGainsDb: [-0.8, 0.6, 1.4, 1.2, 0.6, 0.0],
    },
  },
  {
    id: "dog_bulldog",
    speciesId: "wolf",
    emoji: "🐶",
    name: { zh: "法斗 / 巴哥 / 斗牛", en: "Bulldog / Pug", ja: "フレブル / パグ" },
    tag: { zh: "短鼻扁脸·沙哑咕噜", en: "Flat-face · gruff", ja: "短頭種・ハスキー" },
    showcaseCall: "bark",
    body: {
      tractScale: 0.74,
      muzzleRatio: 0.62,
      pitchScale: 0.94,
      brightnessDb: -1.4,
      roughnessBias: 0.18,
      nasalBias: 0.14,
      softness: -0.08,
      eqGainsDb: [1.8, 2.4, 1.0, -0.8, -1.6, -1.5],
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
    body: {
      tractScale: 1.02,
      muzzleRatio: 1.02,
      pitchScale: 1.00,
      brightnessDb: 0.4,
      roughnessBias: -0.14,
      nasalBias: -0.04,
      softness: -0.02,
      eqGainsDb: [1.8, 2.2, 1.4, 0.2, -0.8, -1.0],
    },
  },
  {
    id: "dog_shepherd",
    speciesId: "wolf",
    emoji: "🐕‍🦺",
    name: { zh: "德牧 / 罗威纳", en: "German Shepherd", ja: "シェパード" },
    tag: { zh: "大型·威严警报吠", en: "Guard · punchy", ja: "大型・力強い" },
    showcaseCall: "bark",
    body: {
      tractScale: 1.12,
      muzzleRatio: 1.04,
      pitchScale: 0.88,
      brightnessDb: -0.6,
      roughnessBias: 0.04,
      nasalBias: -0.04,
      softness: -0.04,
      eqGainsDb: [2.2, 1.8, 0.8, -0.2, -1.0, -1.4],
    },
  },
  {
    id: "dog_mastiff",
    speciesId: "wolf",
    emoji: "🦁",
    name: { zh: "藏獒 / 圣伯纳", en: "Mastiff / Giant", ja: "マスチフ / 超大型" },
    tag: { zh: "巨型·胸腔低频轰鸣", en: "Giant · deep boom", ja: "超大型・重低音" },
    showcaseCall: "bark",
    body: {
      tractScale: 1.32,
      muzzleRatio: 0.96,
      pitchScale: 0.78,
      brightnessDb: -0.5,
      roughnessBias: -0.04,
      nasalBias: -0.05,
      softness: -0.06,
      eqGainsDb: [3.6, 2.8, 1.4, 0.4, -1.2, -1.8],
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
    body: {
      tractScale: 0.84,
      muzzleRatio: 1.0,
      pitchScale: 1.20,
      brightnessDb: 0.4,
      roughnessBias: -0.22,
      nasalBias: 0.0,
      softness: 0.40,
      eqGainsDb: [-1.5, -1.0, -0.6, 1.2, 1.4, -0.5],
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
