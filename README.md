<div align="center">

**English** · [简体中文](docs/README_ZH.md) · [日本語](docs/README_JA.md)
&nbsp;&nbsp;|&nbsp;&nbsp;
[Live 3D Studio](#live-preview) · [Modalities](#modalities) · [Species](#species) · [Benchmarks](#benchmarks) · [Architecture](#architecture) · [Quick Start](#quick-start) · [REST API](#rest-api)

<br />

<a href="https://storage.googleapis.com/noiz_video_public/universal-throat/Universal-Throat-Atlas-Web.mp4">
  <img src="docs/banner.jpg" alt="Universal Throat — Plate I: Mock a Throat to Speak (Click to Watch Film, Sound On)" width="100%" />
</a>

<br />

<h3>A real-time 3D physical vocal tract in Rust, WASM SIMD128 &amp; WebGPU.</h3>

Clone any voice in 5 seconds **right in your browser** (zero Python, zero server, zero recorded samples), sculpt its anatomy like a character creator, speak **EN / ZH / JA &amp; IPA**, sing, beatbox, and morph across ages, emotions, and **8 living species** — **100% offline**.

[**Would you recognize your cat singing a tune it’s never heard?**](https://babysor.github.io/UniversalThroat/?mode=cat) Try three voices on one melody with a synthetic example or a few local meows. [What the test measures](docs/whose-meow.md)

[**♫ 2026 Office Party · Sing in Mandarin**](https://babysor.github.io/UniversalThroat/?mode=party) · Tap to sing. Hold the button to bring in the choir, or shuffle to the next joke.

<br />

[![Rust Engine CI](https://github.com/babysor/UniversalThroat/actions/workflows/ci.yml/badge.svg)](https://github.com/babysor/UniversalThroat/actions/workflows/ci.yml)
&nbsp;
[![GitHub Stars](https://img.shields.io/github/stars/babysor/UniversalThroat?style=for-the-badge&logo=github&color=D97706&label=Star_on_GitHub)](https://github.com/babysor/UniversalThroat)
&nbsp;
[![Try Live 3D Studio](https://img.shields.io/badge/Try_Live_3D_Studio-No_Install-0E7C66?style=for-the-badge&logo=googlechrome&logoColor=white)](https://babysor.github.io/UniversalThroat/)
&nbsp;
[![Watch Film](https://img.shields.io/badge/Watch_Film-Sound_On-C4452D?style=for-the-badge&logo=youtube&logoColor=white)](https://storage.googleapis.com/noiz_video_public/universal-throat/Universal-Throat-Atlas-Web.mp4)
&nbsp;
[![Quick Start](https://img.shields.io/badge/Quick_Start-CLI_%26_Web-181715?style=for-the-badge&logo=rust&logoColor=white)](#quick-start)
&nbsp;
[![REST API](https://img.shields.io/badge/REST_API-OpenAI_Compatible-3A5BC7?style=for-the-badge&logo=fastapi&logoColor=white)](#rest-api)

<br />

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/kpi-strip-en-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/kpi-strip-en-light.svg" />
  <img alt="Universal Throat Key Metrics: UTMOSv2 3.693, Seed-TTS EN 2.09% norm WER, ~700 B Voice Clone, 0 B Audio Alloc, 11.81 MB Pure-Physics EN (21.8 MB total)" src="docs/assets/kpi-strip-en-light.svg" width="100%" />
</picture>

</div>

---

<a id="live-preview"></a>
## Live 3D Physical Airway

Modern TTS treats voice as a statistical distribution over waveforms or discrete tokens — requiring massive servers and breaking on out-of-distribution phonemes, extreme pitch glides, or non-human tracts. **Universal Throat** simulates the **organ itself** — lungs, dynamic zipper glottis or dual-voice avian syrinx, soft-tissue walls, side cavities, tongue, jaw, and lips — solved deterministically in real time by a zero-allocation **96–192 kHz branched staggered-grid FDTD airway**.

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://babysor.github.io/UniversalThroat/">
        <img src="docs/assets/demo-ct-airway.gif" alt="Real-time 3D CT vocal tract and FDTD airflow simulation" width="100%" />
      </a>
      <br />
      <strong>Real-Time 3D CT Airway &amp; Airflow</strong><br />
      <sub>Live tongue kinematics, translucent CT tract &amp; aerodynamic particles — zero samples.</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://babysor.github.io/UniversalThroat/">
        <img src="docs/assets/demo-13-parts.gif" alt="13 coupled anatomical structures with live EMG and acoustic telemetry" width="100%" />
      </a>
      <br />
      <strong>13 Coupled Structures &amp; Live EMG Telemetry</strong><br />
      <sub>Piriform fossae, vallecula, sphenoid sinus, cranial nerves &amp; real-time F0 / F1 / F2.</sub>
    </td>
  </tr>
</table>

> [!TIP]
> **Jump Straight In (Zero Install, 100% Offline WebGPU/WASM):**
> [**Speak & 5s Mic Clone**](https://babysor.github.io/UniversalThroat/?mode=speak) ·
> [**Play the Voice**](https://babysor.github.io/UniversalThroat/?mode=sing) ·
> [**Pure-FDTD Beatbox**](https://babysor.github.io/UniversalThroat/?mode=beatbox) ·
> [**8 Living Species & Pet Cloning**](https://babysor.github.io/UniversalThroat/?mode=bestiary) ·
> [**Animal Singing & Arranger**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=cat&song=twinkle) ·
> [**Cat Listening Test**](https://babysor.github.io/UniversalThroat/?mode=cat) ·
> [**2026 Office Party**](https://babysor.github.io/UniversalThroat/?mode=party)
>
> Start the loop in [Sing](https://babysor.github.io/UniversalThroat/?mode=sing). Hold **M** on “back” to hum, **O** to round the lips, or **X** to close both airways. Release to hear the vowel return. Replay the gesture with three voices or export a WAV. The [67-byte example](docs/examples/Atlas-Hum.json) stores the gesture and references the built-in score and voice.

---

<a id="modalities"></a>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/bento-modalities-en-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/bento-modalities-en-light.svg" />
  <img alt="Universal Throat Six Modalities: Speech, Voice Cloning, Singing, Beatbox, 3D Studio & DAW, and Cross-Species" src="docs/assets/bento-modalities-en-light.svg" width="100%" />
</picture>

---

<a id="species"></a>
## Beyond Human: Eight Living Species

Because sound emerges directly from CGS fluid mechanics and airway geometry rather than memorized human waveforms, switching species means changing the physical organ — from a **two-voice avian syrinx** to an **elephant proboscis**, **bullfrog vocal sac**, or **Weddell seal descending chirp**, solved 100% in pure FDTD.

<div align="center">
  <a href="https://babysor.github.io/UniversalThroat/">
    <img src="docs/assets/plate-species.jpg" alt="Plate II — Comparative Vocal Anatomy: Eight Living Species in Pure FDTD (Songbird, Cat, Alligator, Elephant, Wolf, Bullfrog, Elk, Weddell Seal)" width="100%" />
  </a>
</div>

### 🎶 Animal Singing & Interactive Melody Arranger (Quick-Listen Examples)

Every species' vocal tract can sing arbitrary melodies in tune — zero samples, zero-allocation Rust `plan_creature_song_styled` with breed-aware concert-pitch quantization and denoised `CHBC0002-v6` hybrid-phase Bio-Cavity across cats, dogs/wolves, and songbirds. Open any link below to jump straight to that animal & tune, switch species or toggle **🐶 Bark Sing / 🐺 Melodic Howl** live mid-song, or expand the built-in **10-row piano-roll arranger** and copy a shareable link:

| Singer | Physical Organ & Acoustic Highlight | Melody | Quick Link |
|---|---|---|---|
| 🐱 **Domestic Cat** | Feline "m-ee-aa-ow" glides + `CHBC0002-v6` Bio-Cavity (`4.50` Astra MOS) | *Twinkle, Twinkle, Little Star* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=cat&song=twinkle) |
| 🐕 **Golden Retriever (Bark Sing)** | Resonant pitched-bark `"WOOF!"` melody + `CHBC0002-v6` canine chest body | *Twinkle, Twinkle, Little Star* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=dog&breed=dog_golden&song=twinkle&style=bark) |
| 🐶 **Pembroke Corgi (Bark Sing)** | Pitch-adaptive snappy small-dog `"ARF!"` yaps in exact concert pitch | *Jingle Bells* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=dog&breed=dog_corgi&song=jingle&style=bark) |
| 🐺 **Siberian Husky / Wolf** | Continuous howling glides + breathy canine resonance (`CHBC0002-v6`) | *Ode to Joy* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=wolf&breed=dog_husky&song=ode&style=howl) |
| 🐦 **Songbird (Canary Syrinx)** | Dual-membrane avian syrinx + denoised `CHBC0002-v6` feathered chirps | *Jingle Bells* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=songbird&song=jingle) |
| 🍼 **Kitten** | Concert-pitch quantized `0.62×` toy feline vocal tract & sweet high mews | *Happy Birthday* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=cat&breed=cat_kitten&song=birthday) |
| 🐸 **Bullfrog Bass Choir** | Dynamic gular-sac inflation with rhythmic croak-pulse texture | *Pentatonic Melody* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=frog&song=penta) |
| 🦌 **Rocky Mountain Elk** | Coordinated high mountain bugle with guttural phrase-end release | *Mary Had a Little Lamb* | [**▶ Listen & Arrange**](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=elk&song=lamb) |

> **Tip:** Add `&arrange=1` (e.g. [open the Cat melody grid](https://babysor.github.io/UniversalThroat/?mode=bestiary&species=cat&song=twinkle&arrange=1)) to open the visual note grid immediately, or click **Share** inside the arranger to copy a custom `&melody=` link.

---

<a id="benchmarks"></a>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/benchmarks-en-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/benchmarks-en-light.svg" />
  <img alt="Universal Throat Benchmarks: UTMOSv2 3.693, Seed-TTS-Eval EN 2.09% norm WER, 16-0-0 CJK LoRA Blind A/B, 97.2% Top-1 Physical Voice Cloning" src="docs/assets/benchmarks-en-light.svg" width="100%" />
</picture>

<br />

<details>
<summary><strong>Full Benchmark Tables, Voice Cloning Evaluation &amp; Engineering Guarantees</strong></summary>

<br />

Measured end-to-end at 48 kHz on production Rust (`CHCF0002` + `ProsodyBrainV6` + `CHSM0001` + `flags & 64` `SemGate` + `CHCV0008` `soup_v3_v4s500` + `EMOF0001-Gold` + native ZH/JA cavities) with **0.00 MOS/UTMOS/UTMOSv2 loss in training** and zero eval leakage.

### 1. English Spoken Quality, Seed-TTS-Eval EN, Cloned Presets & CJK

| Suite | Metric | Previous (`CHCV0002` / Pre-Sprint) | **Current (`CHSM0001` + `ProsodyBrainV6` + `CHCV0008` `soup_v3_v4s500`)** | Notes |
| :--- | :--- | :---: | :---: | :--- |
| **80-Clip EN (`sentences.tsv`)** | Deterministic **`UTMOSv2`** (ALL80 / F40 / M40 / Held) | `3.6329` *(pre-sprint)* | **3.6928 / 3.7029 / 3.6827 / 3.6472** | **`+0.0599`** vs pre-sprint (real studio `ORACLE_24 = 3.8274`); `UTMOST 4.1868` (`4.2117` R1) · `WER 1.66%` |
| **40-Clip Unseen Expressive (`expr40`)** | Deterministic **`UTMOSv2`** / `whisper-small.en` WER | `3.5917` / `0.83%` | **3.6390** / **0.62%** *(3/484)* | **`+0.0473`** `UTMOSv2` · `-25%` WER on unseen expressive sentences |
| **Official `Seed-TTS-Eval EN` (1,088 utts)** | `whisper-large-v3` WER (Official Mean / Corpus / Norm) | `2.657%` / `2.575%` *(M2)* | **2.413% / 2.397% / 2.091%** *(M `2.23% / 1.85%`)* | **81.43%** perfect (`250/11,943` norm); full 1,088-clip **`UTMOSv2 3.6357`** · `UTMOST 4.0704 / eMOS 4.3282` |
| **6 English Cloned Studio Presets (`PRE6`)** | `UTMOSv2` / `UTMOST` (`DEV6` 36 · unseen `VAL12` 72) | `3.4224 / 3.8429` *(DEV6)* | **3.5477 / 3.8733** *(DEV6)* · **3.5315 / 3.8675** *(VAL12)* | `ML/MF/MH/FI/FA/FC` physical preset opt (`+0.0686` 18-sent v2; `FC 3.498 / 3.973`, `1.07%` WER) |
| **5-Emotion `EMOF0001-Gold`** | `EMO5` (40 clips) `UTMOST` / `UTMOSv2` | `3.4132 / 3.3557` | **3.4070 / 3.3593** *(Neutral `3.979 / 3.603`)* | 137.6 KB FP16 FiLM, 0–150% intensity, bit-exact Neutral |
| **Mandarin (`CHCL0003` CJK LoRA)** | Blind A/B vs Plan A (`Nat / Fid / Pron`) · CER · SHEET | Plan A `3.95 / 4.33 / 6.26` | **8–0–0 Sweep** (`4.45 / 5.15 / 6.45`) · **1.30% CER** · **4.0607** | +0.50 Nat / +0.82 Fid; EN bit-identical |
| **Japanese (`CHCL0003` CJK LoRA)** | Blind A/B vs Plan A (`Nat / Fid / Pron`) · SHEET | Plan A `4.64 / 4.77 / 6.92` | **8–0–0 Sweep** (`5.79 / 6.25 / 7.30`) · **4.1090** | +1.15 Nat / +1.48 Fid; 4 curated JA presets |
| **CSD 50-Song Singing (Pure FDTD)** | Composite Distance (↓) | `0.557` | **0.557** *(0 missed notes)* | Real Singer: `0.00` (cavity bypassed) |

> **Key Engineering Guarantees**:
> - **100% Offline Browser Default (WebGPU + WASM SIMD128)**: Speak synthesis runs in a dedicated 48 kHz Web Worker (`src/worker/`) backed by WebGPU compute shaders (`src/webgpu/`) with automatic SIMD128 WASM fallback—keeping the AudioWorklet strictly zero-allocation and glitch-free across 16–96 kHz device rates.
> - **English Bit-Exactness Under `CHCL0003`**: `cavity_lang == 0` never enters any CJK LoRA branch; SHA-256 outputs across Neutral, Happy, Angry, Sad, and Surprise are 100% bit-identical with or without `cavity-cjk-lora.chcl.gz`.
> - **Zero-Smear 48 kHz Studio Air**: All spoken cavity paths use a lossless 49-tap Kaiser 48↔24 kHz split/merge so calibrated 12–24 kHz FDTD sibilant/aspiration air passes through untouched.

### 2. Voice Cloning (87-Dim Physical Anatomy + Optional Native 24 kHz `CHCV8`)

Voices can be cloned purely as **87-parameter physical vocal-tract anatomy (~700 B `.voice.json`)** via Schroeder–Fant Chebyshev area geometry, wall impedance, side cavities, and glottal dynamics—plus an optional single-stage native 24 kHz `CHCV8` speaker-adaptation runtime (`tools/voice-clone/chcv8_clone_runtime.py`) that preserves zero regression on built-in voices.

| Evaluation Suite (Strictly Unseen Sentences) | Top-1 Speaker ID | `WavLM-SV` | `ECAPA2` | Sex Acc | UTMOS | Notes |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| **6 Studio Speakers (TSP 48 kHz, Chassis v8 `bal`)** | **97.2%** *(vs 30.6% default)* | **0.8103** | **0.3230** | **100%** | **3.571** | ~700 B portable `.voice.json` |
| **12 Unseen Clean Speakers (`wild_fast` v9)** | **50.0% / 41.7%** *(vs 16.7%)* | **0.7670** | **0.2845** | **100%** | **3.530** | 100% synthetic encoder (0 real human training audio) |
| **5 Wild Distorted Conditions (Mic EQ / Reverb / Noise)** | **40.0%** *(vs 20.0%)* | **0.7238** | **0.1895** | **100%** | — | Cross-lingual EN → ZH cloning verified in WASM |

### 3. Engine Contract & Real-Time Footprint

| Property | Measured Value | Enforced By |
| :--- | :--- | :--- |
| **WASM Engine Binary** | **SIMD128 Release** (`chimera.wasm`, `RUSTFLAGS="-C target-feature=+simd128"`) | `bun run wasm` |
| **Offline Pure-Rust Assets** | Default **Pure-Physics V7 Unified (`0 B` neural post-filter)**: `prosody-en-phys.chcf.gz` (**5.91 MiB**, prosody-only) + `v7-unified-en.chv7.gz` (**5.86 MiB**, INT8 `CHV70001` motor planner + 36-cell closed-loop 1D FDTD, `0.42%` held16 WER) + `g2p-en.chgp.gz` (**1.03 MB**) + `cmudict.txt.gz` (**0.87 MB**) · optional lazy `sem-en.chsm.gz` (**8.14 MB**, `CHSM0001`) · one-click switch to `V7z Stream` (`prosody-en.chcf.gz`, **11.81 MB**, `RouteA_v12 + V7z_ZeroText`) · on-demand ZH/JA native cavities (`cavity-zh`/`cavity-ja`) & fallback `cavity-cjk-lora.chcl.gz` (**7.15 MiB**) | Pure-Rust / WASM SIMD128 in Web Worker; 0-alloc AudioWorklet |
| **Real-Time FDTD CPU Load** *(1 core, 128-sample block)* | **~34–36%** (`os=2`, 96 kHz FDTD) / **~16.8%** (`os=1`) | `cargo run --release --example bench` |
| **Audio-Thread Heap Allocations** | **0 bytes** | `cargo test --test core_alloc` & `realtime` |
| **Sample-Rate Stability** | **16 kHz – 96 kHz** (zero NaN, even Bluetooth headsets) | `cargo test --test engine the_voice_holds` |
| **Determinism & Block Invariance** | **Bit-identical** across block sizes & native/WASM | Full Cargo workspace + 159 Bun tests (267,376 assertions) |

</details>

---

<a id="architecture"></a>
<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/architecture-en-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/architecture-en-light.svg" />
  <img alt="Universal Throat End-to-End Architecture: Control Front-Ends, 96-192 kHz FDTD Physical Core + WebGPU Cavity, and Browser/DAW/API Surfaces" src="docs/assets/architecture-en-light.svg" width="100%" />
</picture>

<br />

<details>
<summary><strong>Deep Dive: 13-Structure CGS Physics Stack &amp; Repository Map</strong></summary>

<br />

### The 13-Structure Physical Stack & Spoken Cavity Pipeline

Solved directly in CGS fluid mechanics ($\rho = 1.14\times 10^{-3}\,\text{g/cm}^3$, $c = 35\,000\,\text{cm/s}$, $\mu = 1.86\times 10^{-4}\,\text{P}$) with **no sample playback**, running 100% pure-FDTD for singing, beatbox, creatures, and live organ play:

1. **Plan-A Velvet & Dynamic Zipper Glottis**: Voicing-gated pitch-synchronous Birkholz–Titze longitudinal zipper closure (`dp_couple = 0.80`, `onset_couple = 0.75`, `oq_dyn = 1.42`, `zipper_wedge = 0.265 M / 0.26 F`, `fold_open_phase_bias = 0.035`), 48 ms AR(1) physiologically correlated cycle-to-cycle perturbation, 1.58× LF-like accelerating mucosal closure, concave opening (`open_skew = 1.50 M / 1.34 F`), Holmberg conversational modal OQ (`-0.10 M / -0.12 F`), CT-muscle vocal-fold thinning above 180 Hz, and gentle tail dephonation.
2. **Pitch-Synchronous Glottal Jet Aspiration**: Reynolds-squared ($Re^2 - Re_c^2$) aerodynamic dipole aspiration modulated by real-time glottal flow from the same solver step.
3. **Branched Staggered-Grid FDTD Airway**: Implicit quadratic Borda–Carnot nonlinear kinetic loss per branch, bit-exact FDTD caching, unconditionally stable across arbitrary constriction area ratios and **16–96 kHz** device sample rates.
4. **Ishizaka–Flanagan Soft-Tissue + Rigid-Palate Walls**: Anatomically zoned yielding mass–spring–damper walls (`3.20 / 2200` pharynx, `2.10 / 1300` oral), passive RLC B2/B3 wall admittance, and **passive RC viscothermal boundary-layer wall loss** (`>2.8 kHz`, zero DC leak).
5. **650 Hz Non-Radiated Pharyngeal Mucosal Resonator**: Second-order tissue absorber ($Q = 0.9$, $R = 18\,000\,\text{dyn}\cdot\text{s/cm}^3$) breaking past the inertial wall-admittance ceiling $1/(2\omega m)$ to eliminate synthetic 500–1000 Hz cavity boom.
6. **4th-Order Kolmogorov Turbulent Dissipation + Incisor Obstacle Source**: Smooth aerodynamic cascade + 11.4 kHz female alveolar `/s/` / 10.8 kHz lower-incisor sibilant cap for realistic `/s z ʃ ʒ/` and stop bursts.
7. **Anatomical Side Cavities & Phase 4–5B Articulation**: Open 3.8 kHz nasal tract, bilateral **piriform fossae** (0.80× female anatomical scaling), **epiglottic vallecula** (5.0–5.5 kHz antiresonance), **sphenoid sinus** (~1.0 kHz nasal resonance), shorter female vocal-fold duct, post-rhotic uncurled `/ɫ/` & grounded `/ɝ/` F3, contextual front-velar sealing, and VISC.
8. **3D Finite-Head Baffle & Far-Field Radiation**: Physical Flanagan radiation ($\mathrm{d}U_L/\mathrm{d}t = p_{\text{lip}}/L_r$) with Levine–Schwinger 3D finite-head baffle (`lipBaffle = 0.50 M / 0.95 F`), trachea/chest wall radiation, 13.5 kHz air absorption, and 12-image-source torso/booth early reflections.
9. **Spoken-Mode `CHCV0008` Acoustic Cavity, `EMOF0001-Gold` & `CHCL0003` CJK LoRA**: At 48 kHz spoken mode, raw FDTD feeds a lossless 49-tap Kaiser 48↔24 kHz split/merge (preserving calibrated 12–24 kHz studio air) around a whole-phrase non-causal `S1-V9` + zero-smear Rectified Flow Matching (`RFM`) + post-RFM Mel de-fogging & de-jagged smoothing + `Vocos-24k` pipeline, with embedded `CHCV0004` fallback at non-48 kHz rates. Offloaded to **WebGPU compute shaders** (`shader-f16`, tiled `stem2d`, BindGroup cache) with **WASM SIMD128** fallback inside a dedicated 48 kHz Speak Web Worker ring stream so the AudioWorklet remains zero-allocation. Compact `EMOF0001-Gold` FiLM adds 5-emotion expressivity (`0–150%` intensity, bit-identical Neutral), and optional `CHCL0003` (`public/data/cavity-cjk-lora.chcl.gz`, 7.15 MiB gz) adapts the frozen backbone for Mandarin and Japanese without changing English output by a single bit. `set_spoken_english(false)` bypasses the cavity completely (singing, beatbox, creatures remain 100% pure-FDTD).

### Repository Map

- `crates/chimera/` — Core zero-allocation Rust FDTD vocal-tract engine, sources, anatomy, phonetics, pure-Rust `CHCF0002`/`ProsodyBrainV6`/`CHSM0001`/`CHGP0001`, `CHCV0008` `soup_v3_v4s500` RFM/Vocos-24k, `EMOF0001-Gold`, and `CHCL0003` CJK LoRA
- `crates/chimera-wasm/` — WebAssembly SIMD128 C-ABI bridge for the Speak Web Worker and AudioWorklet
- `crates/chimera-cli/` — Native offline renderer, batch render daemon, diagnostics, and vowel/consonant calibration
- `crates/chimera-plugin/` — Cross-platform CLAP, VST3, and AU DAW instrument plugin
- `web/` — Trilingual (`中文 / EN / 日本語`) React 3D Studio (`web/src/`), 48 kHz Speak Web Worker (`web/src/worker/`), WebGPU compute shaders (`web/src/webgpu/`), AudioWorklet processor, runtime dictionaries & pure-Rust `.chcf.gz` / `.chcl.gz` / `.chvc.gz` assets (`web/public/`), and Bun/WASM/UI test suites (`web/tests/`)
- `docs/` — Multilingual documentation (`docs/README_ZH.md`, `docs/README_JA.md`) and visual assets (`docs/assets/`)
- `tools/api-server/` — FastAPI HTTP REST server (OpenAI-compatible `/v1/audio/speech`, `/v1/voices/clone`, `/v1/audio/sing`, `/v1/audio/beatbox`, `/v1/audio/creature`, Swagger `/docs`)
- `tools/voice-clone/` — Pure-physical 87-dim voice cloning pipeline, native 24 kHz `CHCV8` runtime, zero-shot synthetic encoder, and local HTTP server
- `tools/prosody-server/` — Optional local GPU neural prosody servers (`EN`, `ZH`, `JA`)

</details>

---

<a id="v2"></a>
## v1 → v2 Evolution

Five years ago, **v1** learned to *mimic* a voice from the outside — tracing the shadow of speech through a black box, a fragile PyTorch 1.9 stack, and gigabytes of weights.  
Today, **v2** gives it a real throat: lungs, vocal folds, a tongue, and even a two-voice avian syrinx breathing live in your browser.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/assets/v1-to-v2-en-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="docs/assets/v1-to-v2-en-light.svg" />
  <img alt="Universal Throat v1 (2021) vs v2 (2026) Architectural Evolution" src="docs/assets/v1-to-v2-en-light.svg" width="100%" />
</picture>

> [!NOTE]
> **Need the original 2021 PyTorch v1 (`MockingBird`) code?** It is preserved untouched on the `v1-legacy` branch (`git clone --depth 1 -b v1-legacy https://github.com/babysor/UniversalThroat.git`).

---

<a id="quick-start"></a>
## Quick Start

> **Tip:** Use `--depth 1` to skip legacy history and save ~420 MB on download.

### 1. 30-Second Native CLI & Local Speech (No Rust Required)
Prebuilt `chimera` binaries (`linux-x86_64`, `macos-arm64`, `macos-x86_64`, `windows-x86_64`) are verified by SHA-256 on first run (or built locally if `cargo` is installed):
```bash
git clone --depth 1 https://github.com/babysor/UniversalThroat.git
cd UniversalThroat
./tools/quickstart.sh                                  # macOS / Linux / Git Bash -> quickstart.wav
# Windows PowerShell: .\tools\quickstart.ps1
```

Or invoke `chimera-cli` directly (output arg is a filename stem → `<stem>.wav`):
```bash
cargo run --release -p chimera-cli -- render text speech "Every sound comes from air and geometry." female --conformer
cargo run --release -p chimera-cli -- render text cloned "No samples. Just physics." male --conformer --profile examples/character_voices/iron_commander.voice.json
cargo run --release -p chimera-cli -- render creature-call wolf howl wolf_howl --bio-cavity
python3 examples/character_voices/render_scene.py  # 6 distinct ~400 B character voices + mixed scene_mix.wav
```

<a id="rest-api"></a>
### 2. OpenAI-Compatible Local TTS API & Open WebUI (Zero GPU)
Drop-in replacement for OpenAI `/v1/audio/speech` with interactive Swagger UI at `/docs` — see **[docs/open-webui.md](docs/open-webui.md)** for full Open WebUI setup:

```bash
# Option A: Native local server (installs tools/api-server/requirements.txt automatically)
./tools/quickstart.sh --serve

# Option B: One-command Docker Compose with Open WebUI (http://localhost:3000)
docker compose -f tools/docker/docker-compose.openwebui.yml up --build
```

```python
from openai import OpenAI

client = OpenAI(base_url="http://127.0.0.1:8780/v1", api_key="local")
with client.audio.speech.with_streaming_response.create(
    model="universal-throat", voice="nova", input="Every sound comes from air and geometry."
) as resp:
    resp.stream_to_file("speech.wav")
```

```bash
curl -X POST http://127.0.0.1:8780/v1/audio/speech \
  -H "Content-Type: application/json" \
  -d '{"input":"Every sound comes from air and geometry.","voice":"fa","emotion":"happy","emotion_intensity":1.0}' \
  --output speech.wav
```

### 3. ComfyUI Custom Nodes (0 MB VRAM), Batch NPC Packs, AI Agent Skill & DAW Plugin
See **[docs/comfyui.md](docs/comfyui.md)** for ready-to-drag ComfyUI workflows (`UniversalThroatCreature`, `UniversalThroatSpeak`, `UniversalThroatBeatbox`, zero extra `pip` deps):
```bash
# ComfyUI custom nodes (8 species creature calls/singing + EN/ZH/JA TTS + beatbox, zero pip deps)
cd ComfyUI/custom_nodes && git clone --depth 1 https://github.com/babysor/UniversalThroat.git

# Multi-threaded offline game NPC dialogue + creature WAV pack (zero API keys)
python3 examples/batch_npc_voices.py

# Install as an offline voice skill for Claude Code / Cursor / Codex / AI Agents
# (If already cloned above, run `npx skills add .` instantly; remote `npx skills add` downloads ~204 MB of offline models and takes ~60–90s)
npx skills add .   # or: npx skills add babysor/UniversalThroat

# Cross-platform DAW instrument plugin (unwinding profile required by audio hosts)
cargo build --profile plugin -p chimera-plugin

# Local 3D Web Studio (requires Rust wasm32-unknown-unknown + Bun)
cd web && bun install && bun run dev   # http://127.0.0.1:5317
bun run test                           # Rust workspace + WASM/UI test suites
```

> **Engineering Deep Dive & Integration Guides:**
> **[How We Simulated a 3D Vocal Tract in Rust Without a Neural Vocoder](docs/engineering-no-vocoder-fdtd.md)** ·
> **[ComfyUI Zero-VRAM Nodes](docs/comfyui.md)** ·
> **[Open WebUI Zero-GPU Guide](docs/open-webui.md)** ·
> **[SillyTavern Character TTS Guide](docs/sillytavern.md)** ·
> **[6-Character Voice Pack](examples/character_voices/README.md)** ·
> Share **67 B gestures & 700 B `.voice.json`** in **[#1044](https://github.com/babysor/UniversalThroat/issues/1044)** ·
> **Cat Blind Listening Experiment** in **[#1046](https://github.com/babysor/UniversalThroat/issues/1046)** ·
> Vote on **Species #9** in **[#1039](https://github.com/babysor/UniversalThroat/issues/1039)** ·
> **2026 Roadmap** in **[#1045](https://github.com/babysor/UniversalThroat/issues/1045)**.

<details>
<summary><strong>All API Endpoints, Voice Cloning &amp; Optional GPU Services</strong></summary>

<br />

The FastAPI server (`tools/api-server/server.py`) automatically spawns a persistent `chimera render daemon` with `web/public/data/prosody-en.chcf.gz` (`CHCV0008` + `EMOF0001-Gold`) and auto-discovers `web/public/data/cavity-cjk-lora.chcl.gz` (`CHCL0003` CJK LoRA).

| Endpoint | Description |
| :--- | :--- |
| `GET /health` | Engine, Conformer (`CHCF0010` / `CHCV0008`), and voice-clone backend status |
| `GET /v1/voices` | List base bodies (`male`/`female`/`child`), 5 sculpted presets, 6 English studio clones (`ml`/`mf`/`mh`/`fi`/`fa`/`fc`), 5 Mandarin presets (`zh_*`), 4 Japanese presets (`ja_*`), and custom clones |
| `POST /v1/audio/speech` | OpenAI-compatible TTS (`EN`/`ZH`/`JA`/`IPA`, 5 emotions with `emotion_intensity`, custom `.voice.json`, `wav`/`mp3`/`ogg`/`flac`) |
| `POST /v1/voices/clone` | Invert 2–15 s audio into an 87-dim `.voice.json` profile (+ optional native 24 kHz `CHCV8` adaptation) and register a reusable `voice_id` |
| `POST /v1/audio/sing` | Physical singing synthesis from lyrics + MIDI `[note, beats]` pairs |
| `POST /v1/audio/beatbox` | Articulatory beatbox synthesis from presets or custom beat notation |
| `POST /v1/audio/creature` | Cross-species synthesis (`songbird`, `seal`, `alligator`, `elephant`, `wolf`, `cat`, `elk`, `frog`) |

```bash
# Pure-physical voice cloning (2–15 s reference audio -> 700 B anatomy profile + voice_id)
curl -X POST http://127.0.0.1:8780/v1/voices/clone \
  -F "file=@reference.wav" -F "mode=fast" -F "name=my_voice"

# Diagnose vocal-tract formants, bandwidths, nasal leakage, and pitch
cargo run --release -p chimera-cli -- diagnose

# Benchmark real-time CPU load
cargo run --release -p chimera --example bench
```

- **Voice Cloning (Browser WebGPU + Optional Local Server)**: Speak Studio's `+ Clone` runs **100% in-browser on WebGPU** (`voice-clone.chvc.gz`, INT8 ECAPA2 — zero Python server required). `tools/voice-clone/server.py` (`127.0.0.1:8767`) remains available for optional native 24 kHz `CHCV8` speaker adaptation and server-side `/v1/voices/clone` API requests.
- **Live GPU Prosody Servers (`tools/prosody-server/`)**: optional Mandarin (`zh_server.py` :8768), Japanese (`ja_server.py` :8769), and English G384 (`server.py` :8766) prosody servers; connected English, Mandarin, and Japanese reading run 100% offline in the browser by default using `public/data/prosody-en.chcf.gz` + `public/data/cavity-cjk-lora.chcl.gz`.

</details>

---

## Acknowledgments &amp; License

> **Acknowledgments:** Special thanks to **[CHIMERA](https://github.com/jamesondh/chimera-vocal-synth)** (by Jameson Hodge) for the original physical vocal-tract synthesis inspiration and open-source foundation that sparked this project.

Source code is licensed under the **[MIT License](LICENSE)**. Zero copyrighted audio is stored or distributed.  
Third-party assets: [CMUdict](web/public/data/CMUDICT-LICENSE.txt) · [Mandarin Pinyin](web/public/data/MANDARIN-PINYIN-LICENSE.txt) · [OpenJTalk Dic](web/public/data/OPENJTALK-DIC-LICENSE.txt) · [UD NLP](web/public/data/NLP-UD-LICENSE.txt) · [BodyParts3D CT](web/public/models/ATTRIBUTION.md) · `web/public/fonts/` · CC0 body rig mesh.
