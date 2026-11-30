import subprocess, numpy as np, os, sys, json
SRC = '/tmp/dl/moodist/public/sounds/'
OUT = '/home/claude/lunoo-/assets/sons/'
R = 44100
def load(path, ch=2, filt=None):
    cmd = ['ffmpeg', '-v', 'error', '-i', SRC + path]
    if filt: cmd += ['-af', filt]
    cmd += ['-f', 'f32le', '-ac', str(ch), '-ar', str(R), '-']
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, dtype=np.float32)
    return x.reshape(-1, ch).copy()
def save(name, x, kbps):
    ch = x.shape[1]
    p = subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', str(ch), '-ar', str(R), '-i', '-', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', '-ar', str(R), OUT + name + '.mp3'], input=np.clip(x, -1, 1).astype(np.float32).tobytes(), check=True)
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-9)
def amb(name, path, target=0.09, filt=None, maxsec=62, mix=None):
    x = load(path, 1, filt)
    if mix:
        y = load(mix[0], 1, mix[2] if len(mix) > 2 else None); n = min(len(x), len(y)); x = x[:n] + y[:n] * mix[1]
    x = x[:int(maxsec * R)]
    C = int(2.5 * R)  # boucle sans couture : la fin se fond dans le début
    n = len(x); fade = np.linspace(0, 1, C)[:, None]
    y = x[C:].copy(); y[-C:] = x[n - C:] * (1 - fade) ** 0.5 * 0 + x[n - C:] * np.cos(fade * np.pi / 2) + x[:C] * np.sin(fade * np.pi / 2)
    y *= target / rms(y)
    pk = np.max(np.abs(y)); y *= min(1, 0.89 / pk)
    save('amb-' + name, y, 80)
    print('amb', name, round(len(y) / R, 1), 's')
def fx(name, path, L=2.5, target=0.16, lead=0.12, filt=None, at=None):
    x = load(path, 1, filt)[:, 0]
    hop = int(0.02 * R); env = np.sqrt(np.convolve(x ** 2, np.ones(hop) / hop, 'same'))[::hop]
    if at is None:
        # moment le plus marquant : écart entre l'énergie d'une fenêtre de L s et le fond
        w = int(L / 0.02); base = np.percentile(env, 30) + 1e-6
        score = np.convolve(env, np.ones(w), 'valid')
        i = int(np.argmax(score))
        # on démarre juste avant la première montée nette de la fenêtre
        seg = env[i:i + w]; on = np.argmax(seg > base + (seg.max() - base) * 0.35)
        t0 = max(0, (i + on) * 0.02 - lead)
    else: t0 = at
    s = x[int(t0 * R): int((t0 + L) * R)].copy()
    fi, fo = int(0.006 * R), int(min(0.5, L / 3) * R)
    s[:fi] *= np.linspace(0, 1, fi); s[-fo:] *= np.linspace(1, 0, fo) ** 2
    s *= target / rms(s); pk = np.max(np.abs(s)); s *= min(1, 0.89 / pk)
    save('fx-' + name, s[:, None], 112)
    print('fx', name, 'à', round(t0, 2), 's')
os.makedirs(OUT, exist_ok=True)
amb('nuit', 'animals/crickets.mp3', 0.07)
amb('vagues', 'nature/waves.mp3')
amb('vent', 'nature/wind.mp3', 0.08, 'lowpass=f=5000')
amb('ruisseau', 'nature/river.mp3', 0.08)
amb('savane', 'nature/jungle.mp3', 0.07, 'lowpass=f=7000', mix=('animals/crickets.mp3', 0.6))
amb('foret', 'nature/wind-in-trees.mp3', 0.08)
amb('ferme', 'places/night-village.mp3', 0.08)
amb('mer', 'places/underwater.mp3', 0.09)
amb('neige', 'nature/howling-wind.mp3', 0.06, 'lowpass=f=2200')
amb('feu', 'nature/campfire.mp3', 0.09)
amb('pluie', 'rain/light-rain.mp3', 0.08)
amb('ronron', 'animals/cat-purring.mp3', 0.1)
amb('montagne', 'nature/wind.mp3', 0.06, 'lowpass=f=3000', mix=('animals/birds.mp3', 0.25))
fx('hibou', 'animals/owl.mp3', 2.6)
fx('grillons', 'animals/crickets.mp3', 3.0, 0.12)
fx('baleine', 'animals/whale.mp3', 4.0)
fx('mouette', 'animals/seagulls.mp3', 2.6)
fx('meuh', 'animals/cows.mp3', 3.0)
fx('poussins', 'animals/chickens.mp3', 2.6, 0.13)
fx('grenouille', 'animals/frog.mp3', 2.2)
fx('sabots', 'animals/horse-gallop.mp3', 3.0)
fx('oiseau', 'animals/birds.mp3', 2.6)
fx('pas', 'nature/walk-on-leaves.mp3', 2.6)
fx('neige', 'nature/walk-in-snow.mp3', 2.6)
fx('goutte', 'nature/droplets.mp3', 3.0, 0.12)
fx('bulles', 'things/bubbles.mp3', 2.6)
fx('vague', 'nature/waves.mp3', 4.0, 0.14)
fx('clapotis', 'transport/rowing-boat.mp3', 3.0)
fx('vent', 'nature/howling-wind.mp3', 3.5, 0.12, filt='lowpass=f=3500')
fx('tictac', 'things/clock.mp3', 3.0, 0.12)
fx('cloche', 'things/wind-chimes.mp3', 3.2, 0.12)
fx('train', 'transport/train.mp3', 4.0, 0.13)
fx('crac', 'nature/campfire.mp3', 2.2)
