/**
 * Animal Singing & Interactive Melody Arranger (`CreatureSingStudio`).
 *
 * Lets users pick classic melodies or click-compose custom note sequences on a compact
 * diatonic piano-roll (C4–E5 + rests + beat lengths), adjust BPM & transposition, and hear
 * any of the 8 physical animal vocal tracts (or active dog/cat breed) sing in tune via
 * Rust `plan_creature_song` (`__song__`).
 */
import { useEffect, useRef, useState } from "react";
import { engine } from "../../audio/AudioEngine.ts";
import { creatureById } from "../../wasm/engine.ts";
import { useLiveCreature } from "../creatureLive.ts";
import { useUiLang, type UiLang } from "../i18n.ts";
import { useStore } from "../store.ts";

interface MelodyStep {
  /** MIDI note (60 = C4 .. 76 = E5), or 0 for a rest. */
  midi: number;
  /** Duration in beats (0.5, 1, or 2). */
  beats: number;
}

interface AnimalSongPreset {
  id: string;
  emoji: string;
  name: Record<UiLang, string>;
  bpm: number;
  steps: MelodyStep[];
}

const SCALE_ROWS: readonly { midi: number; label: string }[] = [
  { midi: 76, label: "E5" },
  { midi: 74, label: "D5" },
  { midi: 72, label: "C5" },
  { midi: 71, label: "B4" },
  { midi: 69, label: "A4" },
  { midi: 67, label: "G4" },
  { midi: 65, label: "F4" },
  { midi: 64, label: "E4" },
  { midi: 62, label: "D4" },
  { midi: 60, label: "C4" },
];

const SONG_PRESETS: readonly AnimalSongPreset[] = [
  {
    id: "twinkle",
    emoji: "⭐",
    name: { zh: "小星星", en: "Twinkle", ja: "きらきら星" },
    bpm: 112,
    steps: [
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 69, beats: 1 }, { midi: 69, beats: 1 }, { midi: 67, beats: 2 },
      { midi: 65, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
    ],
  },
  {
    id: "ode",
    emoji: "🎵",
    name: { zh: "欢乐颂", en: "Ode to Joy", ja: "歓喜の歌" },
    bpm: 118,
    steps: [
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 65, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 60, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 },
      { midi: 64, beats: 1.5 }, { midi: 62, beats: 0.5 }, { midi: 62, beats: 2 },
    ],
  },
  {
    id: "jingle",
    emoji: "🔔",
    name: { zh: "铃儿响叮当", en: "Jingle Bells", ja: "ジングルベル" },
    bpm: 132,
    steps: [
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 67, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 64, beats: 2 },
    ],
  },
  {
    id: "birthday",
    emoji: "🎂",
    name: { zh: "生日快乐", en: "Birthday", ja: "ハッピーバースデー" },
    bpm: 114,
    steps: [
      { midi: 60, beats: 0.5 }, { midi: 60, beats: 0.5 }, { midi: 62, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 65, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 60, beats: 0.5 }, { midi: 60, beats: 0.5 }, { midi: 62, beats: 1 }, { midi: 60, beats: 1 },
      { midi: 67, beats: 1 }, { midi: 65, beats: 2 },
    ],
  },
  {
    id: "lamb",
    emoji: "🐑",
    name: { zh: "小羊羔", en: "Little Lamb", ja: "メリーさんの羊" },
    bpm: 120,
    steps: [
      { midi: 64, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 1 }, { midi: 62, beats: 1 },
      { midi: 64, beats: 1 }, { midi: 64, beats: 1 }, { midi: 64, beats: 2 },
      { midi: 62, beats: 1 }, { midi: 62, beats: 1 }, { midi: 62, beats: 2 },
      { midi: 64, beats: 1 }, { midi: 67, beats: 1 }, { midi: 67, beats: 2 },
    ],
  },
  {
    id: "penta",
    emoji: "🐾",
    name: { zh: "五声小调", en: "Pentatonic", ja: "五音階" },
    bpm: 108,
    steps: [
      { midi: 60, beats: 1 }, { midi: 62, beats: 1 }, { midi: 64, beats: 1 }, { midi: 67, beats: 1 },
      { midi: 69, beats: 1 }, { midi: 72, beats: 2 }, { midi: 0, beats: 0.5 },
      { midi: 69, beats: 0.5 }, { midi: 67, beats: 1 }, { midi: 64, beats: 1 }, { midi: 62, beats: 1 }, { midi: 60, beats: 2 },
    ],
  },
];

const COPY: Record<UiLang, {
  title: string;
  sing: string;
  stop: string;
  arrangeToggle: string;
  hideArrange: string;
  bpm: string;
  key: string;
  shuffle: string;
  addStep: string;
  removeStep: string;
  clear: string;
  hint: string;
}> = {
  zh: {
    title: "动物唱歌 · 旋律编排",
    sing: "开唱",
    stop: "停止",
    arrangeToggle: "编排音符",
    hideArrange: "收起编排",
    bpm: "速度",
    key: "移调",
    shuffle: "随机旋律",
    addStep: "+ 音符",
    removeStep: "− 音符",
    clear: "清空",
    hint: "点击格子编排音高（再点设休止），点底部节拍切换 ½/1/2 拍；演唱时可随时切换上方物种。",
  },
  en: {
    title: "Animal Singing & Arranger",
    sing: "Sing",
    stop: "Stop",
    arrangeToggle: "Arrange",
    hideArrange: "Hide Grid",
    bpm: "BPM",
    key: "Key",
    shuffle: "Random",
    addStep: "+ Step",
    removeStep: "− Step",
    clear: "Clear",
    hint: "Click cells to set pitch (click again for rest), tap beat badges to cycle ½/1/2 beats; switch species live while singing.",
  },
  ja: {
    title: "動物ソング・メロディ編曲",
    sing: "歌う",
    stop: "停止",
    arrangeToggle: "音符を編集",
    hideArrange: "閉じる",
    bpm: "テンポ",
    key: "移調",
    shuffle: "ランダム",
    addStep: "+ 音符",
    removeStep: "− 音符",
    clear: "クリア",
    hint: "マスをクリックして音程を設定（再クリックで休符）、下の拍ボタンで ½/1/2 拍を切替。歌いながら動物変更可能。",
  },
};

const PENTA_POOL = [60, 62, 64, 67, 69, 72, 74];

function cycleBeats(b: number): number {
  if (b < 0.75) return 1;
  if (b < 1.5) return 2;
  return 0.5;
}

function fmtBeats(b: number): string {
  if (b <= 0.6) return "½";
  if (b >= 1.75) return "2";
  if (b >= 1.25) return "1.5";
  return "1";
}

export function CreatureSingStudio() {
  const uiLang = useUiLang();
  const copy = COPY[uiLang];
  const creature = useStore((s) => s.creature);
  const singCustomCreatureMelody = useStore((s) => s.singCustomCreatureMelody);
  const live = useLiveCreature(creature);
  const activeDef = creatureById(creature);
  const singing = live?.call === "__song__";

  const [presetId, setPresetId] = useState<string>(SONG_PRESETS[0].id);
  const [steps, setSteps] = useState<MelodyStep[]>(() => SONG_PRESETS[0].steps.map((s) => ({ ...s })));
  const [bpm, setBpm] = useState<number>(SONG_PRESETS[0].bpm);
  const [keyShift, setKeyShift] = useState<number>(0);
  const [expanded, setExpanded] = useState<boolean>(false);

  const prevCreatureRef = useRef(creature);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const bpmRef = useRef(bpm);
  bpmRef.current = bpm;
  const keyRef = useRef(keyShift);
  keyRef.current = keyShift;

  const playMelody = (nextSteps: MelodyStep[] = stepsRef.current, nextBpm = bpmRef.current, nextKey = keyRef.current) => {
    const notes: [number, number][] = nextSteps.map((s) => [s.midi, s.beats]);
    if (!notes.some(([m]) => m > 0)) return;
    singCustomCreatureMelody(notes, nextBpm, nextKey);
  };

  // If the user switches species while a custom arranged song is playing, hand over our arranged melody seamlessly.
  useEffect(() => {
    if (prevCreatureRef.current !== creature) {
      prevCreatureRef.current = creature;
      if (engine.latestCreature?.t.call === "__song__") {
        playMelody();
      }
    }
  }, [creature]);

  const handleSelectPreset = (p: AnimalSongPreset) => {
    const nextSteps = p.steps.map((s) => ({ ...s }));
    setPresetId(p.id);
    setSteps(nextSteps);
    setBpm(p.bpm);
    playMelody(nextSteps, p.bpm, keyShift);
  };

  const handleCellClick = (stepIdx: number, midi: number) => {
    setPresetId("custom");
    setSteps((prev) =>
      prev.map((s, idx) => (idx === stepIdx ? { ...s, midi: s.midi === midi ? 0 : midi } : s)),
    );
  };

  const handleCycleBeat = (stepIdx: number) => {
    setPresetId("custom");
    setSteps((prev) =>
      prev.map((s, idx) => (idx === stepIdx ? { ...s, beats: cycleBeats(s.beats) } : s)),
    );
  };

  const handleShuffle = () => {
    const n = Math.max(8, Math.min(12, steps.length));
    let last = 64;
    const next: MelodyStep[] = [];
    for (let i = 0; i < n; i++) {
      if (i === n - 1) {
        next.push({ midi: 60, beats: 2 });
        continue;
      }
      if (i > 0 && i % 4 === 3 && Math.random() < 0.25) {
        next.push({ midi: 0, beats: 0.5 });
        continue;
      }
      const choices = PENTA_POOL.filter((m) => Math.abs(m - last) <= 5);
      const pick = choices[Math.floor(Math.random() * choices.length)] ?? 64;
      last = pick;
      next.push({ midi: pick, beats: Math.random() < 0.22 ? 0.5 : 1 });
    }
    setPresetId("custom");
    setSteps(next);
    playMelody(next, bpm, keyShift);
  };

  const handleAddStep = () => {
    if (steps.length >= 24) return;
    setPresetId("custom");
    setSteps((prev) => [...prev, { midi: 64, beats: 1 }]);
  };

  const handleRemoveStep = () => {
    if (steps.length <= 4) return;
    setPresetId("custom");
    setSteps((prev) => prev.slice(0, -1));
  };

  const handleClear = () => {
    setPresetId("custom");
    setSteps((prev) => prev.map((s) => ({ ...s, midi: 0 })));
  };

  const hasNotes = steps.some((s) => s.midi > 0);

  return (
    <section className="st-card st-sing-card" aria-label={copy.title}>
      <div className="st-section-head">
        <div className="st-section-title-group">
          <h2 className="st-section-title">
            {activeDef ? `${activeDef.visual.emoji} ` : ""}
            {copy.title}
          </h2>
        </div>
        <div className="st-sing-head-actions">
          <button
            type="button"
            className={`st-chip${expanded ? " on" : ""}`}
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
          >
            {expanded ? copy.hideArrange : copy.arrangeToggle}
          </button>
          <button
            type="button"
            className={`st-call-btn st-sing-play-btn${singing ? " playing" : ""}`}
            disabled={!singing && !hasNotes}
            onClick={() => (singing ? engine.stopCall() : playMelody())}
          >
            {singing ? `⏹ ${copy.stop}` : `▶ ${copy.sing}`}
          </button>
        </div>
      </div>

      {/* Preset melodies */}
      <div className="st-sing-presets" role="group" aria-label={copy.title}>
        {SONG_PRESETS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`st-sing-preset-chip${presetId === p.id ? " active" : ""}`}
            aria-pressed={presetId === p.id}
            onClick={() => handleSelectPreset(p)}
          >
            <span aria-hidden="true">{p.emoji}</span>
            <span>{p.name[uiLang]}</span>
          </button>
        ))}
      </div>

      {/* Compact tempo & transposition controls */}
      <div className="st-sing-controls">
        <label className="st-sing-slider">
          <span className="st-sing-slider-lbl">
            <span>{copy.bpm}</span>
            <span className="st-rate-val">{bpm}</span>
          </span>
          <input
            className="st-slider"
            type="range"
            min={64}
            max={176}
            step={2}
            value={bpm}
            onChange={(e) => setBpm(Number(e.target.value))}
          />
        </label>
        <label className="st-sing-slider">
          <span className="st-sing-slider-lbl">
            <span>{copy.key}</span>
            <span className="st-rate-val">{keyShift > 0 ? `+${keyShift}` : keyShift} st</span>
          </span>
          <input
            className="st-slider"
            type="range"
            min={-12}
            max={12}
            step={1}
            value={keyShift}
            onChange={(e) => setKeyShift(Number(e.target.value))}
          />
        </label>
      </div>

      {/* Interactive Piano-Roll Melody Arranger */}
      {expanded && (
        <div className="st-sing-arranger">
          <div className="st-sing-arranger-tools">
            <button type="button" className="st-chip" onClick={handleShuffle}>
              🎲 {copy.shuffle}
            </button>
            <button type="button" className="st-chip" onClick={handleAddStep} disabled={steps.length >= 24}>
              {copy.addStep}
            </button>
            <button type="button" className="st-chip" onClick={handleRemoveStep} disabled={steps.length <= 4}>
              {copy.removeStep}
            </button>
            <button type="button" className="st-chip" onClick={handleClear}>
              {copy.clear}
            </button>
          </div>

          <div className="st-sing-grid-scroll">
            <div
              className="st-sing-grid"
              style={{ gridTemplateColumns: `34px repeat(${steps.length}, minmax(24px, 1fr))` }}
            >
              {SCALE_ROWS.map((row) => (
                <div key={row.midi} className="st-sing-row-wrap">
                  <span className="st-sing-note-lbl">{row.label}</span>
                  {steps.map((st, idx) => {
                    const on = st.midi === row.midi;
                    return (
                      <button
                        key={idx}
                        type="button"
                        className={`st-sing-cell${on ? " on" : ""}${idx % 4 === 0 ? " bar" : ""}`}
                        aria-label={`Step ${idx + 1} ${row.label}`}
                        aria-pressed={on}
                        onClick={() => handleCellClick(idx, row.midi)}
                      />
                    );
                  })}
                </div>
              ))}
              <div className="st-sing-row-wrap st-sing-beats-row">
                <span className="st-sing-note-lbl">♩</span>
                {steps.map((st, idx) => (
                  <button
                    key={idx}
                    type="button"
                    className={`st-sing-beat-btn${st.midi === 0 ? " rest" : ""}`}
                    title={`Step ${idx + 1}: ${st.beats} beat(s)`}
                    onClick={() => handleCycleBeat(idx)}
                  >
                    {fmtBeats(st.beats)}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <p className="st-sing-hint">{copy.hint}</p>
        </div>
      )}
    </section>
  );
}
