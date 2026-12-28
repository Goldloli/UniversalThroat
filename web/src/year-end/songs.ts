// Each phrase starts a bar. The onset precedes the written beat, exactly as in planSong.
// Toned pinyin keeps these choruses independent of the Studio's downloadable lexicons.
export interface Phrase {
  text: string;
  pinyin: string;
  melody: number[];
  beats: number[];
}

export interface Song {
  id: string;
  bpm: number;
  female: number;
  chords: number[][];
  lines: Phrase[];
  result: string;
}

export const songs: Song[] = [
  {
    id: "horse", bpm: 116, female: 0.08,
    chords: [[38, 54, 57, 62], [43, 55, 59, 62], [38, 54, 57, 62]],
    lines: [
      {text: "都说马上有钱", pinyin: "dou1 shuo1 ma3 shang4 you3 qian2",
        melody: [57, 62, 59, 57, 54, 57], beats: [.5, .75, .5, .5, .5, 1]},
      {text: "年底才知道", pinyin: "nian2 di3 cai2 zhi1 dao4",
        melody: [59, 55, 59, 62, 59], beats: [.5, .5, .5, .5, .86]},
      {text: "我是那匹马", pinyin: "wo3 shi4 na4 pi3 ma3",
        melody: [54, 57, 62, 64, 62], beats: [.5, .85, .65, .5, 1.35]},
    ], result: "都说马上有钱，年底才知道，我是那匹马。",
  },
  {
    id: "savings", bpm: 112, female: 0.23,
    chords: [[41, 57, 60, 64], [43, 55, 59, 62], [36, 55, 60, 64]],
    lines: [
      {text: "年初说好存十万", pinyin: "nian2 chu1 shuo1 hao3 cun2 shi2 wan4",
        melody: [57, 60, 60, 57, 57, 60, 65], beats: [.5, .5, .5, .5, .5, .5, .85]},
      {text: "忙到年底", pinyin: "mang2 dao4 nian2 di3",
        melody: [62, 59, 62, 55], beats: [.5, 1, .5, .85]},
      {text: "还差十一万", pinyin: "hai2 cha4 shi2 yi1 wan4",
        melody: [60, 64, 67, 64, 60], beats: [.5, .5, 1, .5, 1.4]},
    ], result: "年初说好存十万，忙到年底还差十一万。",
  },
  {
    id: "company", bpm: 120, female: 0.84,
    chords: [[38, 57, 60, 65], [43, 55, 59, 62], [36, 55, 60, 64]],
    lines: [
      {text: "一人公司开年会", pinyin: "yi4 ren2 gong1 si1 kai1 nian2 hui4",
        melody: [65, 62, 65, 65, 69, 67, 65], beats: [.5, .5, .5, .5, .5, .5, .9]},
      {text: "八个同事", pinyin: "ba1 ge4 tong2 shi4",
        melody: [67, 62, 67, 62], beats: [.75, .75, .5, .9]},
      {text: "全都要续费", pinyin: "quan2 dou1 yao4 xu4 fei4",
        melody: [64, 67, 72, 69, 67], beats: [.5, 1, .5, .5, 1.3]},
    ], result: "一人公司开年会，八个同事全都要续费。",
  },
  {
    id: "raise", bpm: 106, female: 0.05,
    chords: [[39, 55, 58, 62], [41, 57, 60, 63], [34, 53, 58, 62]],
    lines: [
      {text: "老板说年底给我涨", pinyin: "lao3 ban3 shuo1 nian2 di3 gei3 wo3 zhang3",
        melody: [55, 55, 58, 60, 55, 58, 60, 63], beats: [.5, .5, .5, .5, .5, .5, .5, .5]},
      {text: "真的涨了", pinyin: "zhen1 de5 zhang3 le5",
        melody: [60, 57, 65, 60], beats: [.75, .75, 1, .5]},
      {text: "工龄涨了一年", pinyin: "gong1 ling2 zhang3 le5 yi4 nian2",
        melody: [58, 62, 65, 62, 60, 58], beats: [.5, .5, .75, .5, .5, 1.15]},
    ], result: "老板说年底给我涨。真涨了，工龄涨了一年。",
  },
  {
    id: "midnight", bpm: 115, female: 0.64,
    chords: [[45, 57, 60, 64], [41, 57, 60, 65], [40, 56, 59, 64]],
    lines: [
      {text: "跨年倒数", pinyin: "kua4 nian2 dao4 shu3",
        melody: [64, 69, 67, 64], beats: [.75, 1.25, .75, 1]},
      {text: "三二一", pinyin: "san1 er4 yi1",
        melody: [65, 64, 60], beats: [1, 1, .65]},
      {text: "在吗改一版", pinyin: "zai4 ma5 gai3 yi4 ban3",
        melody: [71, 68, 64, 59, 64], beats: [.5, 1.25, .5, .5, 1]},
    ], result: "跨年倒数三、二、一……“在吗？改一版。”",
  },
];

export const downbeat = 0.24;
export const mixRate = 24000;
export const bar = (song: Song) => 240 / song.bpm;
export type Mix = { solo: string; chorus: string };
