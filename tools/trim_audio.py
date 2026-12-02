"""Reproduce the inspected, shared PCM trim using Python's standard library.

No normalization, fades, resampling, channel mixing, compression, or new silence.
Both boundaries lie in existing digital silence. Originals are read-only inputs.
"""
from array import array
import hashlib
import json
from pathlib import Path
import sys
import wave

ROOT = Path(__file__).resolve().parents[1]
START_FRAME = 63_316
END_FRAME_EXCLUSIVE = 1_138_934


def read_pcm(path):
    with wave.open(str(path), "rb") as wav:
        params = wav.getparams()
        assert (params.nchannels, params.sampwidth, params.framerate, params.comptype) == (2, 2, 44_100, "NONE")
        pcm = wav.readframes(params.nframes)
    samples = array("h", pcm)
    if sys.byteorder != "little":
        samples.byteswap()
    first = next(i // 2 for i, sample in enumerate(samples) if sample != 0)
    last = (len(samples) - 1 - next(i for i, sample in enumerate(reversed(samples)) if sample != 0)) // 2
    return params, pcm, first, last


def main():
    report = {
        "performance": "Bach: Invention No. 5 in E-flat major, BWV 776",
        "instrument": "Yamaha CLP-845",
        "sample_rate": 44_100, "channels": 2, "bits_per_sample": 16,
        "start_frame_inclusive": START_FRAME,
        "end_frame_exclusive": END_FRAME_EXCLUSIVE,
        "start_seconds": START_FRAME / 44_100,
        "end_seconds": END_FRAME_EXCLUSIVE / 44_100,
        "export_frames": END_FRAME_EXCLUSIVE - START_FRAME,
        "duration_seconds": (END_FRAME_EXCLUSIVE - START_FRAME) / 44_100,
        "selection": "50 ms before the first nonzero left-hand sample; 100 ms after the final nonzero sample in either recording (left hand). All nonzero source samples retained.",
        "processing": "Byte-exact shared PCM slice; no gain changes, fades, resampling, or channel changes.",
        "tracks": {},
    }
    for hand, outcome in (("Right", "gClef"), ("Left", "fClef")):
        source = ROOT / "assets" / "audio" / f"BWV776_{hand}.WAV"
        output = ROOT / "assets" / "audio" / f"bwv776-{hand.lower()}-trimmed.wav"
        params, pcm, first, last = read_pcm(source)
        assert END_FRAME_EXCLUSIVE <= params.nframes
        assert START_FRAME < first <= last < END_FRAME_EXCLUSIVE
        # The discarded intervals must contain only original zero-valued samples.
        assert not any(pcm[:START_FRAME * 4])
        assert not any(pcm[END_FRAME_EXCLUSIVE * 4:])
        trimmed = pcm[START_FRAME * 4:END_FRAME_EXCLUSIVE * 4]
        with wave.open(str(output), "wb") as wav:
            wav.setparams(params)
            wav.writeframes(trimmed)
        exported_params, exported_pcm, exported_first, exported_last = read_pcm(output)
        assert exported_pcm == trimmed
        assert exported_params.nframes == report["export_frames"]
        assert exported_first == first - START_FRAME
        assert exported_last == last - START_FRAME
        report["tracks"][outcome] = {
            "hand": hand.lower(),
            "source": source.relative_to(ROOT).as_posix(),
            "asset": output.relative_to(ROOT).as_posix(),
            "source_frames": params.nframes,
            "source_sha256": hashlib.sha256(source.read_bytes()).hexdigest(),
            "asset_sha256": hashlib.sha256(output.read_bytes()).hexdigest(),
            "pcm_sha256": hashlib.sha256(exported_pcm).hexdigest(),
            "first_nonzero_source_frame": first,
            "first_nonzero_source_seconds": first / 44_100,
            "last_nonzero_source_frame": last,
            "last_nonzero_source_seconds": last / 44_100,
            "first_nonzero_export_frame": exported_first,
            "first_nonzero_export_seconds": exported_first / 44_100,
            "byte_exact_source_slice": True,
        }
    tracks = report["tracks"]
    source_gap = tracks["gClef"]["first_nonzero_source_frame"] - tracks["fClef"]["first_nonzero_source_frame"]
    exported_gap = tracks["gClef"]["first_nonzero_export_frame"] - tracks["fClef"]["first_nonzero_export_frame"]
    assert source_gap == exported_gap
    report["right_hand_entry_delay_frames"] = source_gap
    report["right_hand_entry_delay_seconds"] = source_gap / 44_100
    destination = ROOT / "verification" / "audio-trim.json"
    destination.parent.mkdir(exist_ok=True)
    destination.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(report, indent=2))


if __name__ == "__main__":
    main()
