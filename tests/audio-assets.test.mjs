import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { AUDIO_TRACKS, AUDIO_REFERENCE_GAINS, AUDIO_MASTER_GAIN } from "../js/audio-config.js";

const root = new URL("../", import.meta.url);
const report = JSON.parse(readFileSync(new URL("verification/audio-trim.json", root), "utf8"));

function wav(url) {
  const bytes = readFileSync(url);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF");
  assert.equal(bytes.toString("ascii", 8, 12), "WAVE");
  const chunks = new Map();
  for (let offset = 12; offset + 8 <= bytes.length;) {
    const name = bytes.toString("ascii", offset, offset + 4);
    const size = bytes.readUInt32LE(offset + 4);
    chunks.set(name, bytes.subarray(offset + 8, offset + 8 + size));
    offset += 8 + size + size % 2;
  }
  const format = chunks.get("fmt ");
  return {
    bytes,
    pcm: chunks.get("data"),
    format: {
      encoding: format.readUInt16LE(0), channels: format.readUInt16LE(2),
      rate: format.readUInt32LE(4), frameBytes: format.readUInt16LE(12), bits: format.readUInt16LE(14),
    },
  };
}
function firstNonzeroFrame(pcm) {
  for (let offset = 0; offset < pcm.length; offset += 2) {
    if (pcm.readInt16LE(offset) !== 0) return Math.floor(offset / 4);
  }
  throw new Error("Silent recording");
}

for (const voice of ["gClef", "fClef"]) {
  test(`${voice}: production asset is the byte-exact shared source trim`, () => {
    const track = report.tracks[voice];
    const original = wav(new URL(track.source, root));
    const exported = wav(AUDIO_TRACKS[voice]);
    assert.equal(AUDIO_TRACKS[voice].href, new URL(track.asset, root).href);
    assert.equal(track.hand, voice === "gClef" ? "right" : "left");
    assert.deepEqual(exported.format, { encoding: 1, channels: 2, rate: 44100, frameBytes: 4, bits: 16 });
    assert.deepEqual(exported.format, original.format);
    assert.equal(exported.pcm.length / 4, report.export_frames);
    assert.equal(report.export_frames, report.end_frame_exclusive - report.start_frame_inclusive);
    assert.ok(exported.pcm.equals(original.pcm.subarray(report.start_frame_inclusive * 4, report.end_frame_exclusive * 4)));
    assert.ok(original.pcm.subarray(0, report.start_frame_inclusive * 4).every((byte) => byte === 0));
    assert.ok(original.pcm.subarray(report.end_frame_exclusive * 4).every((byte) => byte === 0));
    assert.equal(createHash("sha256").update(original.bytes).digest("hex"), track.source_sha256);
    assert.equal(createHash("sha256").update(exported.bytes).digest("hex"), track.asset_sha256);
    assert.equal(firstNonzeroFrame(exported.pcm), track.first_nonzero_export_frame);
  });
}

test("identical export lengths and preserved 21,276-frame opening separation", () => {
  const right = wav(AUDIO_TRACKS.gClef);
  const left = wav(AUDIO_TRACKS.fClef);
  const sourceRight = wav(new URL(report.tracks.gClef.source, root));
  const sourceLeft = wav(new URL(report.tracks.fClef.source, root));
  assert.equal(right.pcm.length, left.pcm.length);
  assert.equal(firstNonzeroFrame(right.pcm) - firstNonzeroFrame(left.pcm), 21276);
  assert.equal(firstNonzeroFrame(sourceRight.pcm) - firstNonzeroFrame(sourceLeft.pcm), 21276);
  assert.equal(firstNonzeroFrame(left.pcm), 2205);
  assert.equal(firstNonzeroFrame(right.pcm), 23481);
  assert.equal(report.right_hand_entry_delay_seconds, 21276 / 44100);
});

test("production calibration preserves the relative recorded levels", () => {
  assert.deepEqual(AUDIO_REFERENCE_GAINS, { gClef: 1, fClef: 1 });
  assert.equal(AUDIO_MASTER_GAIN, 1);
});
