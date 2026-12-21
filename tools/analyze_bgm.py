import subprocess
import numpy as np
import json
from pathlib import Path

BGM_PATH = Path(r"C:\Users\MyBook Z Series\.gemini\antigravity\scratch\kaela-forge-rhythm\assets\audio\bgm.mp3")
SR = 22050

# Decode MP3 to mono float32 PCM via ffmpeg
cmd = [
    "ffmpeg", "-v", "error", "-i", str(BGM_PATH),
    "-f", "f32le", "-ac", "1", "-ar", str(SR), "pipe:1"
]
raw = subprocess.check_output(cmd)
y = np.frombuffer(raw, dtype=np.float32)
duration = len(y) / SR
print(f"Duration: {duration:.4f} s ({duration/60:.2f} min), samples: {len(y)}")

# Compute STFT-based spectral flux & low-band (kick) + mid-band (snare) onset envelopes
hop = 256
n_fft = 1024
win = np.hanning(n_fft)
n_frames = 1 + (len(y) - n_fft) // hop
frames = np.lib.stride_tricks.as_strided(
    y,
    shape=(n_frames, n_fft),
    strides=(y.strides[0] * hop, y.strides[0]),
)
spec = np.abs(np.fft.rfft(frames * win, axis=1))
freqs = np.fft.rfftfreq(n_fft, 1.0 / SR)

# Spectral flux (positive diffs) across full, low (30-160Hz kick), mid (200-2500Hz snare/rim)
log_spec = np.log1p(10.0 * spec)
diff = np.maximum(0.0, np.diff(log_spec, axis=0, prepend=log_spec[:1]))

low_mask = (freqs >= 30) & (freqs <= 160)
mid_mask = (freqs >= 200) & (freqs <= 2500)
full_flux = diff.mean(axis=1)
kick_flux = diff[:, low_mask].mean(axis=1)
snare_flux = diff[:, mid_mask].mean(axis=1)

# Combined onset envelope
env = 0.45 * full_flux + 0.35 * kick_flux + 0.20 * snare_flux
env = np.maximum(0.0, env - np.convolve(env, np.ones(15)/15, mode='same'))
fps = SR / hop

# Test candidate BPMs from 65.0 to 130.0 in 0.05 steps using comb filter resonance
bpms = np.arange(65.0, 130.01, 0.05)
scores = []
t_frames = np.arange(len(env)) / fps

# Evaluate pulse train correlation across the active groove portion (25s to 140s)
mask_groove = (t_frames >= 24.0) & (t_frames <= min(duration - 5.0, 145.0))
env_g = env[mask_groove]
t_g = t_frames[mask_groove]

best_bpm = 90.0
best_score = -1.0
for bpm in bpms:
    period = 60.0 / bpm
    # Phase histogram at 40 bins per beat
    phase = (t_g % period) / period
    bins = (phase * 40).astype(int) % 40
    hist = np.bincount(bins, weights=env_g, minlength=40)
    # Sharp peak concentration + half-beat support
    score = hist.max() + 0.35 * hist[(hist.argmax() + 20) % 40]
    scores.append((score, bpm))
    if score > best_score:
        best_score = score
        best_bpm = bpm

# Sort top distinct BPM candidates
scores.sort(reverse=True)
print("Top BPM candidates:")
seen = []
for sc, b in scores:
    if all(abs(b - s) > 1.5 for s in seen):
        print(f"  BPM {b:6.2f} -> score {sc:.2f}")
        seen.append(b)
    if len(seen) >= 8:
        break

# Refine around best BPM and also check half/double if needed
# Let's refine around best_bpm in 0.005 increments and find exact phase offset
fine_bpms = np.arange(best_bpm - 0.5, best_bpm + 0.501, 0.005)
best_fine = (0.0, best_bpm, 0.0)
for bpm in fine_bpms:
    period = 60.0 / bpm
    phase = (t_g % period) / period
    bins = (phase * 200).astype(int) % 200
    hist = np.bincount(bins, weights=env_g, minlength=200)
    # Smooth slightly with 3-bin kernel (~3ms)
    hist_s = np.convolve(np.r_[hist[-1], hist, hist[0]], [0.25, 0.5, 0.25], mode='valid')
    idx = int(np.argmax(hist_s))
    sc = float(hist_s[idx])
    offset = (idx / 200.0) * period
    if sc > best_fine[0]:
        best_fine = (sc, float(bpm), float(offset))

sc, exact_bpm, beat_offset = best_fine
period = 60.0 / exact_bpm
print(f"\nRefined BPM: {exact_bpm:.3f} (beat period = {period:.5f} s), raw beat phase offset = {beat_offset:.4f} s")

# Check which beat of the 4-beat bar has kick vs snare!
# Sample kick_flux and snare_flux at each beat index mod 4
n_beats = int((duration - beat_offset) / period)
beat_times = beat_offset + np.arange(n_beats) * period

def sample_env(envelope, times, radius_frames=2):
    vals = []
    for bt in times:
        idx = int(round(bt * fps))
        lo = max(0, idx - radius_frames)
        hi = min(len(envelope), idx + radius_frames + 1)
        vals.append(float(np.max(envelope[lo:hi])))
    return np.array(vals)

k_beats = sample_env(kick_flux, beat_times)
s_beats = sample_env(snare_flux, beat_times)
f_beats = sample_env(full_flux, beat_times)

# Look at beats 40..160 (solid groove)
print("\nBeat-in-bar profile (mod 4) during main groove:")
for m in range(4):
    idx = np.arange(40 + m, min(n_beats, 160), 4)
    print(f"  beat % 4 == {m}: kick={k_beats[idx].mean():.4f}, snare={s_beats[idx].mean():.4f}, full={f_beats[idx].mean():.4f}")

# Find earliest audible beat near start of track
print("\nFirst 16 beats energy:")
for i in range(min(16, n_beats)):
    print(f"  beat {i:2d} @ {beat_times[i]:6.3f}s: full={f_beats[i]:.4f}, kick={k_beats[i]:.4f}, snare={s_beats[i]:.4f}")

# Print 4-beat bar RMS energy & flux across the entire song to map sections!
print("\nSong section map (every 4 beats, assuming bar starts at beat 0):")
rms_per_frame = np.sqrt(np.mean(frames**2, axis=1))
for b in range(0, n_beats - 3, 4):
    t0 = beat_times[b]
    t1 = beat_times[min(n_beats - 1, b + 4)]
    i0, i1 = int(t0 * fps), int(t1 * fps)
    bar_rms = float(np.mean(rms_per_frame[i0:i1]))
    bar_kick = float(np.mean(k_beats[b:b+4]))
    bar_snare = float(np.mean(s_beats[b:b+4]))
    bar_str = "#" * int(bar_rms * 80)
    print(f"  Bar {b//4:2d} (beat {b:3d}) {t0:6.2f}s - {t1:6.2f}s | rms={bar_rms:.3f} k={bar_kick:.3f} s={bar_snare:.3f} | {bar_str}")
