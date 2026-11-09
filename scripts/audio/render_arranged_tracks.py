#!/usr/bin/env python3
"""Render arranged audio tracks (intro > build > main > breakdown > main > outro).

Reads GarageBand Apple Loops from the system library, tiles each stem
sample-accurately, applies per-stem gain envelopes, mixes, limits, and writes
assets/audio/tracks/track-<genre>-<low|full>.m4a. Upserts manifest entries.
Re-runnable: outputs and manifest entries are overwritten by id.

Usage: python3 scripts/audio/render_arranged_tracks.py [genre ...]
Needs ffmpeg/ffprobe (/opt/homebrew/bin). Raw loops and temp WAVs stay outside the repo.
"""
import json, os, subprocess, sys, tempfile, wave
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
AUDIO = ROOT / "assets" / "audio"
LOOPS = Path("/Library/Audio/Apple Loops/Apple")
FFMPEG = "/opt/homebrew/bin/ffmpeg"
SR = 44100
RAMP = 0.05          # s, gain ramp at stem on/off edges (>= 20 ms, no clicks)
LIMIT = 0.8          # starting linear ceiling before AAC; lowered until the encoded peak <= PEAK_MAX_DB
PEAK_MAX_DB = -1.0   # AAC overshoots the pre-encode limiter by 0-3 dB, so the check is closed-loop
MASTER = 0.5         # pre-limiter trim so the limiter only catches stray peaks (keeps dynamics)
LICENSE = "Apple Loops (royalty-free, use in own productions)"

# Per genre: bpm, bars-per-phrase=4, stems {name: (folder/file, gain)},
# sections [(name, phrases, {stem: level multiplier})], low_drop = stems absent in `low`.
GENRES = {
    "warm-chill": dict(
        tag="chill", bpm=100, phrase=9.6,
        source="Apple Loops · Kyoto Night (synth+guitar+bass) + Pastel Colors Beat 01",
        use="calm explainers, intros and outros, low-energy long sessions",
        stems={"synth": ("07 Chillwave/Kyoto Night Synth", 0.8),
               "guitar": ("07 Chillwave/Kyoto Night Guitar", 0.7),
               "bass": ("07 Chillwave/Kyoto Night Bass", 0.9),
               "drums": ("07 Chillwave/Pastel Colors Beat 01", 0.9)},
        low_drop={"drums", "guitar"},
        sections=[("intro", 1, {"synth": .6}),
                  ("build", 2, {"synth": .8, "bass": .8, "guitar": .7}),
                  ("main", 3, {"synth": 1, "guitar": 1, "bass": 1, "drums": 1}),
                  ("breakdown", 1, {"synth": .8, "guitar": .8}),
                  ("main", 2, {"synth": 1, "guitar": 1, "bass": 1, "drums": 1}),
                  ("outro", 1, {"synth": .6, "guitar": .5})]),
    "driving-electro": dict(
        tag="electro", bpm=128, phrase=7.5,
        source="Apple Loops · Jump Up (beat+bass) + Tribal Hat Topper (02 Electro House, 3.75s)",
        use="feature demos, momentum sequences, high-energy sessions",
        stems={"beat": ("02 Electro House/Jump Up Beat", 1.0),
               "bass": ("02 Electro House/Jump Up Bass", 0.9),
               "topper": ("02 Electro House/Tribal Hat Topper", 0.8)},
        low_drop={"topper"}, low_gain=0.7,   # beat stays in low, so trim it below full
        sections=[("intro", 1, {"bass": .5}),
                  ("build", 2, {"bass": .8, "beat": .7}),
                  ("build", 2, {"bass": .9, "beat": 1, "topper": .6}),
                  ("main", 3, {"bass": 1, "beat": 1, "topper": 1}),
                  ("breakdown", 1, {"bass": .7}),
                  ("main", 3, {"bass": 1, "beat": 1, "topper": 1}),
                  ("outro", 1, {"bass": .6, "beat": .5})]),
    "hiphop-rnb": dict(
        tag="hiphop-rnb", bpm=90, phrase=32 / 3,
        source="Apple Loops · Skyline (piano+bass+beat)",
        use="hip-hop / R&B segments, relaxed rhythmic sessions",
        stems={"piano": ("01 Hip Hop/Skyline Piano", 0.9),
               "bass": ("01 Hip Hop/Skyline Bass", 0.9),
               "beat": ("01 Hip Hop/Skyline Beat", 1.0)},
        low_drop={"beat"},
        sections=[("intro", 1, {"piano": .6}),
                  ("build", 2, {"piano": .8, "bass": .8}),
                  ("main", 2, {"piano": 1, "bass": 1, "beat": 1}),
                  ("breakdown", 1, {"piano": .8}),
                  ("main", 2, {"piano": 1, "bass": 1, "beat": 1}),
                  ("outro", 1, {"piano": .6, "bass": .5})]),
    "funk": dict(
        tag="funk", bpm=120, phrase=8.0,
        source="Apple Loops · Rolling Disco (guitar+electric piano+bass) + Throwback Funk Beat 01",
        use="upbeat product tours, playful sequences",
        stems={"guitar": ("09 Disco Funk/Rolling Disco Guitar", 0.8),
               "epiano": ("09 Disco Funk/Rolling Disco Electric Piano", 0.8),
               "bass": ("09 Disco Funk/Rolling Disco Bass", 0.9),
               "drums": ("09 Disco Funk/Throwback Funk Beat 01", 0.9)},
        low_drop={"drums", "epiano"},
        sections=[("intro", 1, {"guitar": .6}),
                  ("build", 2, {"guitar": .8, "bass": .8, "epiano": .7}),
                  ("main", 3, {"guitar": 1, "epiano": 1, "bass": 1, "drums": 1}),
                  ("breakdown", 1, {"epiano": .8, "guitar": .6}),
                  ("main", 3, {"guitar": 1, "epiano": 1, "bass": 1, "drums": 1}),
                  ("outro", 2, {"guitar": .6, "epiano": .5})]),
}


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode:
        sys.exit(f"FAILED: {' '.join(cmd)}\n{r.stderr[-800:]}")


def decode(rel, tmp):
    """CAF -> 44.1k stereo WAV (ffmpeg drops the AAC priming); returns (path, frames)."""
    out = tmp / (rel.replace("/", "_") + ".wav")
    if not out.exists():
        run([FFMPEG, "-v", "error", "-y", "-i", str(LOOPS / (rel + ".caf")),
             "-ar", str(SR), "-ac", "2", str(out)])
    with wave.open(str(out)) as w:
        return out, w.getnframes()


def envelope(points):
    """Piecewise-linear gain expression from [(t, g)...] for volume=eval=frame."""
    terms = []
    for (t0, g0), (t1, g1) in zip(points, points[1:]):
        slope = (g1 - g0) / (t1 - t0) if t1 > t0 else 0
        terms.append(f"between(t,{t0:.4f},{t1:.4f})*({g0:.4f}+{slope:.5f}*(t-{t0:.4f}))")
    return "+".join(terms)


def stem_points(levels, bounds, total):
    """levels: per-section gain for one stem. Ramp across each change, centred on the boundary."""
    pts = [(0.0, levels[0])]
    for i in range(1, len(levels)):
        if levels[i] != levels[i - 1]:
            b = bounds[i]
            pts += [(b - RAMP / 2, levels[i - 1]), (b + RAMP / 2, levels[i])]
    pts.append((total, levels[-1]))
    return pts


def encoded_peak_db(path):
    r = subprocess.run([FFMPEG, "-hide_banner", "-i", str(path), "-af", "volumedetect", "-f", "null", "-"],
                       capture_output=True, text=True)
    return float(r.stderr.split("max_volume:")[1].split("dB")[0])


def render(genre, cfg, energy, tmp, limit=LIMIT):
    phrase = cfg["phrase"]
    names = [n for n in cfg["stems"] if energy == "full" or n not in cfg["low_drop"]]
    secs, t = [], 0.0
    for name, n, lv in cfg["sections"]:
        lv = {k: v for k, v in lv.items() if k in names}
        secs.append(dict(name=name, startSec=round(t, 3), endSec=round(t + n * phrase, 3),
                         stems=sorted(lv), lv=lv))
        t += n * phrase
    total_frames = round(t * SR)
    total = total_frames / SR
    bounds = [s["startSec"] for s in secs]
    inputs, chains, labels = [], [], []
    for i, n in enumerate(names):
        rel, gain = cfg["stems"][n]
        wav, frames = decode(rel, tmp)
        k = max(1, round(phrase / (frames / SR)))        # loops per phrase
        lf = round(phrase * SR / k)                      # exact loop length in frames
        gain *= cfg.get("low_gain", 1.0) if energy == "low" else 1.0
        env = envelope(stem_points([s["lv"].get(n, 0) * gain for s in secs], bounds, total))
        inputs += ["-i", str(wav)]
        chains.append(f"[{i}:a]apad,atrim=end_sample={lf},asetpts=N/SR/TB,aloop=loop=-1:size={lf},"
                      f"atrim=end_sample={total_frames},asetpts=N/SR/TB,"
                      f"volume='{env}':eval=frame[s{i}]")
        labels.append(f"[s{i}]")
    fade = phrase
    chains.append("".join(labels) + f"amix=inputs={len(names)}:normalize=0:duration=longest,"
                  f"volume={MASTER},afade=t=in:d={fade:.3f},afade=t=out:st={total - fade:.3f}:d={fade:.3f},"
                  f"alimiter=limit={limit:.3f}:level=0:attack=2:release=50[out]")
    out = AUDIO / "tracks" / f"track-{genre}-{energy}.m4a"
    script = tmp / f"{genre}-{energy}.filter"
    script.write_text(";\n".join(chains))
    run([FFMPEG, "-v", "error", "-y", *inputs, "-filter_complex_script", str(script),
         "-map", "[out]", "-ar", str(SR), "-ac", "2", "-c:a", "aac", "-b:a", "160k", str(out)])
    peak = encoded_peak_db(out)
    if peak > PEAK_MAX_DB:
        print(f"  {out.name}: encoded peak {peak} dB, retry with limit {limit * 0.85:.3f}")
        return render(genre, cfg, energy, tmp, limit * 0.85)
    probe = subprocess.run(["/opt/homebrew/bin/ffprobe", "-v", "error", "-show_entries",
                            "format=duration", "-of", "csv=p=0", str(out)],
                           capture_output=True, text=True).stdout.strip()
    return dict(id=f"track-{genre}-{energy}", file=f"tracks/{out.name}", role="track",
                tag=cfg["tag"], energy=energy, durationSec=round(float(probe), 2), bpm=cfg["bpm"],
                sections=[{k: s[k] for k in ("name", "startSec", "endSec", "stems")} for s in secs],
                source=cfg["source"], use=cfg["use"], licensing=LICENSE)


def upsert(entries):
    mp = AUDIO / "manifest.json"
    m = json.loads(mp.read_text())
    m["roles"]["track"] = "arranged 60-120s music track, intro > build > main > outro, low/full energy (polish-script `music`)"
    byid = {a["id"]: i for i, a in enumerate(m["assets"])}
    for e in entries:
        if e["id"] in byid:
            m["assets"][byid[e["id"]]] = e
        else:
            m["assets"].append(e)
    m["assetCount"] = len(m["assets"])
    mp.write_text(json.dumps(m, indent=2) + "\n")


def main():
    want = sys.argv[1:] or list(GENRES)
    (AUDIO / "tracks").mkdir(exist_ok=True)
    entries = []
    with tempfile.TemporaryDirectory(prefix="spectra-tracks-") as d:
        for g in want:
            for energy in ("low", "full"):
                e = render(g, GENRES[g], energy, Path(d))
                print(e["id"], e["durationSec"], "s")
                entries.append(e)
    upsert(entries)


if __name__ == "__main__":
    main()
