#!/usr/bin/env python3
"""
Synthesizes crisp, beat-synced Foley SFX and mixes them cleanly under the 77.13s
narration VO for 'This Is NOT Called a Bullet (@nihanvp)'.
"""
import os
import subprocess
import wave
import numpy as np

SR = 44100
DURATION = 77.6
VO_PATH = "/working_dir/c_04cbbf6e706257de/user_uploaded_files/ttl=63d/tool_generated/not_a_bullet_nihanvp_vo.wav"
SFX_WAV = "/tmp/not_a_bullet_sfx.wav"
MIX_WAV = "/tmp/not_a_bullet_mix.wav"


def add_sig(buf, t_sec, sig, gain=1.0):
    i0 = int(t_sec * SR)
    if i0 >= len(buf) or i0 < 0:
        return
    n = min(len(sig), len(buf) - i0)
    buf[i0 : i0 + n] += sig[:n] * gain


def metallic_clink(dur=0.22, f_base=1480.0):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.exp(-t * 22.0)
    sig = (
        0.55 * np.sin(2 * np.pi * f_base * t)
        + 0.30 * np.sin(2 * np.pi * f_base * 1.48 * t)
        + 0.18 * np.sin(2 * np.pi * f_base * 2.71 * t)
    ) * env
    # Short impact thud
    thud = np.sin(2 * np.pi * 145 * t) * np.exp(-t * 48.0) * 0.45
    return sig + thud


def pop_click(dur=0.09, f0=420.0, f1=160.0):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = np.linspace(f0, f1, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-t * 38.0)


def rewind_zip(dur=0.62):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = np.linspace(380, 2200, len(t)) + 160 * np.sin(2 * np.pi * 24 * t)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    env = np.sin(np.pi * t / dur)
    return (0.6 * np.sin(phase) + 0.25 * np.sin(2 * phase)) * env


def sizzle_noise(dur=2.6, f_mod=16.0):
    rng = np.random.default_rng(42)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    white = rng.standard_normal(n)
    # High-pass-ish crisp sizzle via first difference
    hp = np.diff(white, prepend=0.0) * 0.65 + white * 0.25
    env = np.minimum(1.0, t / 0.15) * np.minimum(1.0, (dur - t) / 0.25)
    mod = 0.78 + 0.22 * np.sin(2 * np.pi * f_mod * t)
    return hp * env * mod


def pellet_rattle(dur=2.2):
    rng = np.random.default_rng(7)
    n = int(SR * dur)
    out = np.zeros(n, dtype=np.float32)
    for _ in range(95):
        ti = rng.uniform(0.0, dur - 0.04)
        f = rng.uniform(900, 2600)
        grain = pop_click(0.032, f, f * 0.65)
        i0 = int(ti * SR)
        m = min(len(grain), n - i0)
        out[i0 : i0 + m] += grain[:m] * rng.uniform(0.15, 0.45)
    return out


def aura_chime(dur=0.95):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    env = np.minimum(1.0, t / 0.08) * np.exp(-t * 3.2)
    return (
        0.45 * np.sin(2 * np.pi * 587.33 * t)
        + 0.35 * np.sin(2 * np.pi * 880.0 * t)
        + 0.25 * np.sin(2 * np.pi * 1174.66 * t)
    ) * env


def pressure_boom(dur=1.4):
    rng = np.random.default_rng(99)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    sub = np.sin(2 * np.pi * np.linspace(110, 42, n) * t / 2.0) * np.exp(-t * 4.5)
    noise = rng.standard_normal(n) * np.exp(-t * 6.5) * 0.35
    return sub * 0.85 + noise


def cork_pop(dur=0.16):
    t = np.linspace(0, dur, int(SR * dur), endpoint=False)
    freq = np.linspace(190, 920, len(t))
    phase = 2 * np.pi * np.cumsum(freq) / SR
    return np.sin(phase) * np.exp(-t * 28.0)


def slide_rack(dur=0.32):
    rng = np.random.default_rng(12)
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    scrape = rng.standard_normal(n) * np.sin(np.pi * t / dur) * 0.28
    c1 = metallic_clink(0.12, 1120.0)
    c2 = metallic_clink(0.16, 1680.0)
    out = scrape.copy()
    out[: len(c1)] += c1 * 0.75
    i2 = int(0.15 * SR)
    m = min(len(c2), n - i2)
    out[i2 : i2 + m] += c2[:m] * 0.85
    return out


def main():
    sfx = np.zeros(int(SR * DURATION), dtype=np.float32)

    # Beat 1: Cartridge drop & double bounce + X slam
    add_sig(sfx, 0.30, metallic_clink(0.24, 1520.0), 0.50)
    add_sig(sfx, 0.56, metallic_clink(0.16, 1740.0), 0.32)
    add_sig(sfx, 0.72, pop_click(0.14, 240.0, 95.0), 0.55)

    # Beat 2: Caliper slide & clamp
    add_sig(sfx, 3.15, metallic_clink(0.12, 2100.0), 0.36)

    # Beat 3: Scale snap + upright flip + golden aura chime
    add_sig(sfx, 5.95, pop_click(0.08, 950.0, 420.0), 0.35)
    add_sig(sfx, 9.18, metallic_clink(0.18, 1620.0), 0.40)
    add_sig(sfx, 9.35, aura_chime(1.05), 0.38)

    # Beat 4: Gunpowder pellets pouring into brass cavity
    add_sig(sfx, 11.75, pellet_rattle(2.35), 0.42)

    # Beat 5: Fake cartoon explosion -> Rewind -> Match strike + Deflagration sizzle
    add_sig(sfx, 15.88, pressure_boom(0.65), 0.42)
    add_sig(sfx, 17.10, rewind_zip(0.62), 0.34)
    add_sig(sfx, 18.15, sizzle_noise(0.35, 30.0), 0.28)
    add_sig(sfx, 18.60, sizzle_noise(2.90, 18.0), 0.26)

    # Beat 6: Fuse sizzle + toss + Firing pin SNAP + Primer spark pop!
    add_sig(sfx, 23.60, sizzle_noise(1.10, 26.0), 0.18)
    add_sig(sfx, 24.65, pop_click(0.16, 300.0, 620.0), 0.36)
    add_sig(sfx, 28.70, metallic_clink(0.12, 2450.0), 0.65)
    add_sig(sfx, 28.76, sizzle_noise(0.55, 42.0), 0.34)

    # Beat 7: Chamber ignition + 34,000 PSI pressurized surge
    add_sig(sfx, 33.10, pressure_boom(1.85), 0.45)
    add_sig(sfx, 35.15, sizzle_noise(1.80, 22.0), 0.22)

    # Beat 8: Smooth bore rewind zip
    add_sig(sfx, 44.10, rewind_zip(0.65), 0.34)

    # Beat 9: Rifling high-speed spin whirr + Stopwatch ticks
    add_sig(sfx, 45.45, sizzle_noise(3.40, 55.0), 0.14)
    for k in range(8):
        add_sig(sfx, 50.05 + k * 0.40, pop_click(0.035, 1950.0, 1450.0), 0.24)

    # Beat 10: Obturation cork pop!
    add_sig(sfx, 56.80, cork_pop(0.18), 0.65)

    # Beat 11: Full 9mm Pistol mechanical cycle!
    add_sig(sfx, 63.15, slide_rack(0.34), 0.55)
    add_sig(sfx, 65.15, metallic_clink(0.14, 1340.0), 0.42)
    add_sig(sfx, 69.05, metallic_clink(0.16, 2650.0), 0.48)
    add_sig(sfx, 69.28, metallic_clink(0.11, 2880.0), 0.32)
    add_sig(sfx, 71.95, slide_rack(0.28), 0.60)
    add_sig(sfx, 72.02, aura_chime(0.45), 0.32)

    # Soft clip & save SFX WAV
    sfx = np.tanh(sfx * 1.15) * 0.85
    pcm = (sfx * 32767.0).astype(np.int16)
    with wave.open(SFX_WAV, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    # Mix VO (clean, normalized) + Foley SFX bed (-12 dB) via FFmpeg
    cmd = [
        "ffmpeg", "-y",
        "-i", VO_PATH,
        "-i", SFX_WAV,
        "-filter_complex",
        "[0:a]aresample=44100,volume=1.18[vo];[1:a]volume=0.38[sfx];[vo][sfx]amix=inputs=2:duration=longest:dropout_transition=2,alimiter=limit=0.95[out]",
        "-map", "[out]",
        "-t", f"{DURATION:.2f}",
        "-ar", "44100",
        "-ac", "2",
        MIX_WAV,
    ]
    subprocess.run(cmd, check=True)
    print(f"Built synced VO + Foley mix: {MIX_WAV}")


if __name__ == "__main__":
    main()
