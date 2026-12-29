"""ComfyUI custom node entrypoint for Universal Throat (zero VRAM, zero extra pip deps).

Keep this module free of network calls, subprocess execution, and eager PyTorch imports
so ComfyUI startup stays instant (<5 ms) and non-PyTorch environments are unaffected.
"""

try:
    from .universal_throat_comfy.nodes import (
        UniversalThroatBeatbox,
        UniversalThroatCreature,
        UniversalThroatSpeak,
    )
except ImportError:  # direct unit test execution outside ComfyUI package loader
    from universal_throat_comfy.nodes import (
        UniversalThroatBeatbox,
        UniversalThroatCreature,
        UniversalThroatSpeak,
    )

NODE_CLASS_MAPPINGS = {
    "UniversalThroatCreature": UniversalThroatCreature,
    "UniversalThroatSpeak": UniversalThroatSpeak,
    "UniversalThroatBeatbox": UniversalThroatBeatbox,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "UniversalThroatCreature": "Universal Throat — Creature Sound (8 Species, 0 VRAM)",
    "UniversalThroatSpeak": "Universal Throat — Speech TTS (0 VRAM, EN/ZH/JA)",
    "UniversalThroatBeatbox": "Universal Throat — FDTD Vocal Beatbox (0 VRAM)",
}

__all__ = ["NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS"]
