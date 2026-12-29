<div align="center">

# Universal Throat v2.0（原 MockingBird 全面进化）

**五年前的 MockingBird 现已全面进化为 Universal Throat v2.0 —— 用 Rust / WASM SIMD128 / WebGPU 在浏览器里实时模拟 3D 物理声道（零声码器 · 100% 离线）。**

[![GitHub Stars](https://img.shields.io/github/stars/babysor/UniversalThroat?style=for-the-badge&logo=github&color=D97706&label=GitHub_Star)](https://github.com/babysor/UniversalThroat)
&nbsp;
[![在线体验 3D Studio](https://img.shields.io/badge/在线体验_3D_Studio-零安装直玩-0E7C66?style=for-the-badge&logo=googlechrome&logoColor=white)](https://babysor.github.io/UniversalThroat/)
&nbsp;
[![阅读完整中文文档](https://img.shields.io/badge/完整中文文档-README__ZH.md-3A5BC7?style=for-the-badge)](docs/README_ZH.md)

</div>

---

> [!TIP]
> **你是从旧版 `MockingBird/README-CN.md` 链接跳转过来的？**
> - **体验全新 v2（推荐）**：请查看完整中文主页 **[docs/README_ZH.md](docs/README_ZH.md)**，或直接零安装打开浏览器体验 **[Live 3D Studio](https://babysor.github.io/UniversalThroat/)**（默认 100% 纯物理 **V7 Unified** 英文发声 —— 0 B 神经后处理、~12 MB 离线加载并支持一键切换 V7z 流式 / SOTA FP16，5 秒 `~700 B` 本地克隆、67 字节可演奏人声 `?mode=sing`、8 种动物 & 15 个猫狗品种唱歌 `?mode=bestiary`、猫声盲听实验 `?mode=cat`）。
> - **找回 2021 年旧版 PyTorch MockingBird (v1) 代码**：完整历史已无损保留在 `v1-legacy` 分支（请直接指定分支克隆，不要先 `--depth 1` 主干再 `checkout`）：
>   ```bash
>   git clone --depth 1 -b v1-legacy https://github.com/babysor/UniversalThroat.git
>   ```

## 30 秒本地跑通 v2（Rust 原生 CLI / OpenAI 兼容 API / AI Agent Skill）

```bash
# 1. 浅克隆（跳过历史大包，省约 420 MB）并 30 秒生成本地 WAV
git clone --depth 1 https://github.com/babysor/UniversalThroat.git
cd UniversalThroat
./tools/quickstart.sh

# 2. 启动 OpenAI 兼容本地 TTS 服务（支持 Open WebUI 零 GPU 接入，详见 docs/open-webui.md）
./tools/quickstart.sh --serve

# 3. 批量生成游戏 NPC 多角色台词 + 生物音效包（离线并行）
python3 examples/batch_npc_voices.py

# 4. 为 Claude Code / Cursor / Codex / AI Agent 安装离线语音 Skill
# （若已执行上方 --depth 1 克隆，目录内运行 `npx skills add .` 秒装；远程直接安装因含 ~204 MB 离线模型需约 60–90 秒）
npx skills add .   # 或远程直接装: npx skills add babysor/UniversalThroat
```

👉 **查看完整功能、基准评测与架构说明：[docs/README_ZH.md](docs/README_ZH.md)** · **English: [README.md](README.md)** · **日本語: [docs/README_JA.md](docs/README_JA.md)**
