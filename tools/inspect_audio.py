"""Inspect both original WAVs on the same timeline; never alter the sources."""
from pathlib import Path
import json
import os
import tempfile
import wave

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
OUTPUT = ROOT / "verification"
OUTPUT.mkdir(exist_ok=True)
tracks = {}
stats = {}
for hand in ("Left", "Right"):
    path = ROOT / "assets" / "audio" / f"BWV776_{hand}.WAV"
    with wave.open(str(path), "rb") as wav:
        assert wav.getnchannels() == 2 and wav.getsampwidth() == 2
        rate = wav.getframerate()
        samples = np.frombuffer(wav.readframes(wav.getnframes()), dtype="<i2").reshape(-1, 2)
    magnitude = np.abs(samples.astype(np.int32)).max(axis=1)
    tracks[hand] = (samples, magnitude, rate)
    stats[hand] = {
        "frames": len(samples), "sample_rate": rate, "channels": 2, "bits": 16,
        "duration_seconds": len(samples) / rate,
        "peak_dbfs": float(20 * np.log10(magnitude.max() / 32768)),
        "thresholds": {},
    }
    for threshold in (1, 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024):
        indices = np.flatnonzero(magnitude >= threshold)
        stats[hand]["thresholds"][threshold] = {
            "first_frame": int(indices[0]), "first_seconds": float(indices[0] / rate),
            "last_frame": int(indices[-1]), "last_seconds": float(indices[-1] / rate),
        }
    stats[hand]["half_second_tail_rms_dbfs"] = [
        [start / 2, float(20 * np.log10(max(1e-10, np.sqrt(np.mean(samples[int(start / 2 * rate):int((start + 1) / 2 * rate)].astype(float) ** 2)) / 32768)))]
        for start in range(42, int(len(samples) / rate * 2))
    ]

print(json.dumps(stats, indent=2))
(OUTPUT / "audio-source-analysis.json").write_text(json.dumps(stats, indent=2) + "\n")

os.environ.setdefault("MPLCONFIGDIR", str(Path(tempfile.gettempdir()) / "ccst9077-matplotlib"))
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

fig, axes = plt.subplots(3, 1, figsize=(14, 10), constrained_layout=True)
colors = {"Left": "#9467bd", "Right": "#d95f8d"}
for hand, (samples, magnitude, rate) in tracks.items():
    window = 220  # approximately 5 ms, common source timeline
    count = len(samples) // window
    blocks = samples[:count * window].astype(float).reshape(count, window, 2)
    times = (np.arange(count) + .5) * window / rate
    peaks = np.abs(blocks).max(axis=(1, 2)) / 32768
    rms = np.sqrt(np.mean(blocks ** 2, axis=(1, 2))) / 32768
    axes[0].plot(times, peaks, label=f"{hand} hand · stereo peak", color=colors[hand], linewidth=.8, alpha=.85)
    axes[1].plot(times, 20 * np.log10(np.maximum(rms, 1 / 32768)), color=colors[hand], label=f"{hand} hand · stereo RMS")
    axes[2].plot(times, 20 * np.log10(np.maximum(rms, 1 / 32768)), color=colors[hand], label=f"{hand} hand · stereo RMS")
axes[0].set(title="BWV 776 · original recordings on a shared timeline", ylabel="Peak amplitude / full scale", xlim=(0, 28))
axes[1].set(title="Opening attacks · 5 ms RMS", ylabel="dBFS", xlim=(0, 3), ylim=(-95, 0))
axes[2].set(title="Final piano decay · 5 ms RMS", ylabel="dBFS", xlim=(21, 28), ylim=(-95, 0))
for ax in axes:
    ax.set_xlabel("Seconds from the start of both original recordings")
    ax.grid(alpha=.2)
    ax.legend(loc="upper right")
trim_path = OUTPUT / "audio-trim.json"
if trim_path.exists():
    trim = json.loads(trim_path.read_text())
    for ax in axes:
        for value in (trim["start_seconds"], trim["end_seconds"]):
            if ax.get_xlim()[0] <= value <= ax.get_xlim()[1]:
                ax.axvline(value, color="#26734d", linestyle="--", linewidth=1.2)
    axes[0].text(.01, .96, f'Shared trim: {trim["start_seconds"]:.6f}–{trim["end_seconds"]:.6f} s', transform=axes[0].transAxes, va="top", color="#26734d")
fig.savefig(OUTPUT / "audio-source-waveforms.png", dpi=140)
