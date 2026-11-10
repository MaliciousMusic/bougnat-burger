"""Bougnat Burger — la palette sonore, produite d'avance (et non plus synthétisée dans la page).

    tools/audio/_work/venv/Scripts/python -I tools/audio/build.py

Des enregistrements réels (CC0, voir SOURCES.md, rapatriés par fetch_sources.py) passés tous dans
la MÊME chaîne d'effets Pedalboard (Spotify) : nettoyage, la même courbe d'égalisation « affiche
ancienne » (un peu de chaleur, l'aigu adouci), une compression douce, la MÊME pièce (convolution
avec la réponse impulsionnelle d'une vraie pièce, raccourcie à la taille d'un bistrot), un
limiteur, puis le même niveau perçu (LUFS) et une crête vraie ≤ -1 dBTP. Résultat : une seule
famille de sons, comme enregistrée le même soir dans la même salle.

La famille tonale : l'accordéon musette (le bal musette est né chez les bougnats de Paris, rue de
Lappe : la cabrette, puis l'accordéon) — trois anches par note, une juste, une un peu haute, une un
peu basse, d'où le « mouillé » qui bat ; et le marimba, le bois du comptoir, pour les petits
gestes (onglets, quantités). Le logo sonore : « Bou-gnat Bur-ger », quatre notes de musette.

Sortie : deux « sprites » (ui : l'appli ; cuisine : les plats qui se montent et le film), en Opus
(.ogg : Chrome, Firefox, Android) et en AAC (.m4a : Safari, iPhone), plus assets/audio/sons.json
(où commence chaque son dans son sprite) ; tools/audio/palette.json (pour lab/sons.html) et
SOURCES.md (provenance et licences). Les sources ne sont jamais exécutées : lues comme de l'audio."""
import hashlib
import json
import subprocess
from fractions import Fraction
from pathlib import Path

import numpy as np
import pyloudnorm as pyln
from pedalboard import (Compressor, Convolution, HighpassFilter, HighShelfFilter, Limiter, LowpassFilter,
                        LowShelfFilter, PeakFilter, Pedalboard)
from pedalboard.io import AudioFile
from scipy.signal import resample_poly

ICI = Path(__file__).resolve().parent
RACINE = ICI.parent.parent
SRC = ICI / 'source'
WORK = ICI / '_work'
OUT = RACINE / 'assets' / 'audio'
SR = 48000
GAP = 0.09          # silence entre deux sons d'un sprite (le décalage du décodeur AAC s'y perd)
MAN = json.loads((SRC / 'manifest.json').read_text('utf-8'))
rng = np.random.default_rng(1930)  # (l'année des affiches)

# ---------------------------------------------------------------- lecture, découpe


_cache = {}
USED = {}  # source → sons qui l'utilisent (pour SOURCES.md)
_courant = ['']


def load(key):
    """Une source, mono, 48 kHz. key : id Freesound (int) ou nom de fichier VCSL."""
    if key not in _cache:
        p = SRC / 'freesound' / f'{key}.mp3' if isinstance(key, int) else SRC / 'vcsl' / key
        with AudioFile(str(p)).resampled_to(SR) as f:
            x = f.read(f.frames)
        x = x.mean(0).astype(np.float64)
        x -= x.mean()
        _cache[key] = x / (np.abs(x).max() + 1e-9)
    USED.setdefault(key, set()).add(_courant[0])
    return _cache[key]


def env_db(x, hop=0.005):
    n = int(hop * SR)
    m = max(1, len(x) // n)
    r = np.sqrt((x[:m * n].reshape(m, n) ** 2).mean(1) + 1e-14)
    return 20 * np.log10(r)


def fade(x, fi=0.002, fo=0.02):
    x = x.copy()
    a, b = int(fi * SR), int(fo * SR)
    if a:
        x[:a] *= np.linspace(0, 1, a) ** 2
    if b and b < len(x):
        x[-b:] *= np.linspace(1, 0, b) ** 2
    return x


def cut(key, t0, dur, fi=0.002, fo=0.02):
    x = load(key)
    a = int(t0 * SR)
    return fade(x[a:a + int(dur * SR)], fi, fo)


def events(key, n=3, gap=0.12, pre=0.004, max_len=0.45, drop=34, fo=0.03, skip=0):
    """Les n coups les plus francs d'un enregistrement (un tampon, un coup de couteau…), chacun
    découpé de son attaque à son extinction."""
    x = load(key)
    e = env_db(x)
    hop = 0.005
    top = e.max()
    ons = []
    for i in range(6, len(e)):
        if e[i] > top - 36 and e[i] - e[max(0, i - 6):i].min() > 9 and (not ons or i - ons[-1] > gap / hop):
            ons.append(i)
    # la force de chaque coup : son maximum dans les 30 ms qui suivent
    force = [e[i:i + 6].max() for i in ons]
    order = [ons[k] for k in np.argsort(force)[::-1]][skip:skip + n]
    order.sort()
    outs = []
    for i in order:
        pk = i + int(np.argmax(e[i:i + 8]))
        j = pk
        nxt = [o for o in ons if o > i]
        lim = min(len(e) - 1, int(pk + max_len / hop), (nxt[0] - 1) if nxt else len(e) - 1)
        while j < lim and e[j] > e[pk] - drop:
            j += 1
        a = max(0, int((i * hop - pre) * SR))
        b = int(j * hop * SR)
        outs.append(fade(x[a:b], 0.001, min(fo, (b - a) / SR / 3)))
    if len(outs) < n:
        raise ValueError(f'{key} : {len(outs)} coups trouvés sur {n}')
    return outs


def rate(x, semis):
    """Transposer comme une bande qu'on accélère (hauteur et durée ensemble : naturel pour le bois, les anches)."""
    if abs(semis) < 1e-3:
        return x
    fr = Fraction(2 ** (-semis / 12)).limit_denominator(400)
    return resample_poly(x, fr.numerator, fr.denominator)


def mix(*parts, length=None):
    """mix((signal, début en s, gain), …)"""
    end = max(int(o * SR) + len(s) for s, o, g in parts)
    y = np.zeros(length and int(length * SR) or end)
    for s, o, g in parts:
        a = int(o * SR)
        b = min(len(y), a + len(s))
        y[a:b] += s[:b - a] * g
    return y


def lp(x, hz):
    return Pedalboard([LowpassFilter(hz)])(x.astype(np.float32), SR).astype(np.float64)


def hp(x, hz):
    return Pedalboard([HighpassFilter(hz)])(x.astype(np.float32), SR).astype(np.float64)


def shape(x, a=0.01, r=0.06, dur=None):
    """enveloppe : attaque, tenue, relâchement (une note d'accordéon qu'on lâche)"""
    if dur is not None:
        x = x[:int((dur + r) * SR)]
    x = x.copy()
    ai, ri = int(a * SR), int(r * SR)
    x[:ai] *= np.linspace(0, 1, ai)
    if ri < len(x):
        x[-ri:] *= np.exp(np.linspace(0, -6, ri))
    return x


# ---------------------------------------------------------------- les instruments

ACC = (178092, 72.13, 0.5)    # l'accordéon viennois, do 5 (+13 cents) : le soufflet a pris sa pleine voix à 0,5 s
                              # (l'anche bat déjà un peu : c'est un accordage musette)
ACC2 = (560859, 73.12, 0.08)  # un autre accordéon, ré bémol 5, une seule voix, très stable
MAR = {65: 'Marimba_hit_Outrigger_F3_med_01.wav', 72.04: 'Marimba_hit_Outrigger_C4_med_01.wav',
       78.98: 'Marimba_hit_Outrigger_G4_med_01.wav', 83: 'Marimba_hit_Outrigger_B4_med_01.wav',
       88.98: 'Marimba_hit_Outrigger_F5_med_01.wav', 96: 'Marimba_hit_Outrigger_C6_med_01.wav'}
MAR_DOUX = {k: v.replace('_med_', '_soft_') for k, v in MAR.items()}


def reed(midi, dur, src=ACC):
    key, m0, t0 = src
    x = load(key)[int(t0 * SR):]
    return rate(x, midi - m0)


def musette(midi, dur, a=0.018, r=0.09, voix=3, src=ACC):
    """une note d'accordéon musette : trois anches, une juste, une haute (+14 c), une basse (-11 c)"""
    parts = [(shape(reed(midi, dur, src), a, r, dur), 0, 1.0)]
    if voix >= 2:
        parts.append((shape(reed(midi + 0.14, dur, src), a, r, dur), 0.002, 0.55))
    if voix >= 3:
        parts.append((shape(reed(midi - 0.11, dur, src), a, r, dur), 0.004, 0.4))
    return mix(*parts)


def marimba(midi, dur=0.5, doux=False):
    bank = MAR_DOUX if doux else MAR
    m0 = min(bank, key=lambda k: abs(k - midi))
    x = load(bank[m0])
    i = int(np.argmax(np.abs(x) > 0.05))
    x = rate(x[max(0, i - 40):], midi - m0)
    return fade(x[:int(dur * SR)], 0.0005, min(0.12, dur / 2))


# ---------------------------------------------------------------- la chaîne commune


def room_ir():
    """la pièce commune : la réponse impulsionnelle d'un vrai bureau (Kijjaz, CC0), raccourcie
    (TR60 ~1,1 s → ~0,55 s) : la taille d'une salle de bistrot, banquettes et boiseries."""
    with AudioFile(str(SRC / 'freesound' / '252847.mp3')).resampled_to(SR) as f:
        ir = f.read(f.frames).mean(0)
    USED.setdefault(252847, set()).add('(la pièce de tous les sons)')
    i = int(np.argmax(np.abs(ir)))
    ir = ir[max(0, i - 24):]
    t = np.arange(len(ir)) / SR
    ir = ir * np.exp(-t * 6.9 / 0.55 * 0.5)   # décroissance raccourcie
    ir = ir[:int(0.7 * SR)]
    ir = fade(ir, 0, 0.1)
    ir = Pedalboard([HighpassFilter(220), HighShelfFilter(6000, -6)])(ir.astype(np.float32), SR)
    return (ir / np.sqrt((ir ** 2).sum())).astype(np.float32)


IR = None
EQ = None


def chain(wet):
    return Pedalboard([
        HighpassFilter(150),                       # rien sous 150 Hz : les haut-parleurs de téléphone n'en font rien
        LowShelfFilter(280, gain_db=1.5),          # la chaleur
        PeakFilter(3200, gain_db=-2.0, q=0.8),     # l'aigu qui pique, adouci
        HighShelfFilter(9500, gain_db=-4.0),       # l'air d'un vieil enregistrement, sans le souffle
        Compressor(threshold_db=-20, ratio=2.5, attack_ms=4, release_ms=90),
        Convolution(IR, mix=wet, sample_rate=SR),  # la même salle pour tous
        Limiter(threshold_db=-3, release_ms=60),
    ])


def tp_db(x):
    up = resample_poly(x, 4, 1)
    return 20 * np.log10(np.abs(up).max() + 1e-12)


def lufs(x):
    d = len(x) / SR
    m = pyln.Meter(SR, block_size=float(min(0.4, max(0.04, d / 3))))
    pad = np.concatenate([x, np.zeros(int(0.05 * SR))])
    return m.integrated_loudness(pad)


def produce(x, target=-18.0, wet=0.16, tail=0.35, max_len=None, onset=-34):
    """la chaîne commune, puis le niveau : target LUFS, crête vraie ≤ -1 dBTP"""
    # pas de silence devant : le son part à l'instant du geste (2 ms avant que ça monte)
    k = int(np.argmax(np.abs(x) > np.abs(x).max() * 10 ** (onset / 20)))
    x = fade(x[max(0, k - int(0.002 * SR)):], 0.001, 0)
    x = np.concatenate([x, np.zeros(int(tail * SR))]).astype(np.float32)
    y = chain(wet)(x, SR).astype(np.float64)
    # la fin : là où tout est retombé à -60 dB
    e = env_db(y)
    last = len(e) - 1 - int(np.argmax(e[::-1] > e.max() - 58))
    y = y[:min(len(y), int((last + 2) * 0.005 * SR))]
    if max_len:
        y = y[:int(max_len * SR)]
    y = fade(y, 0.0005, min(0.06, len(y) / SR / 4))
    lv = lufs(y)
    if np.isfinite(lv):
        y *= 10 ** ((target - lv) / 20)
    t = tp_db(y)
    if t > -1.0:
        y *= 10 ** ((-1.0 - t) / 20)
    return y


# ---------------------------------------------------------------- la palette

PENTA = [0, 2, 4, 7, 9]


def penta(i, base=72):
    return base + 12 * (i // 5) + PENTA[i % 5]


def logo_motif(g=1.0):
    """« Bou-gnat Bur-ger » : court-long, court-LONG ; sol, do, mi, sol ; sous le dernier, l'accord
    de basse (do-mi) du main gauche, et le marimba qui pique chaque attaque."""
    notes = [(0.00, 67, 0.10), (0.12, 72, 0.24), (0.40, 76, 0.10), (0.52, 79, 0.62)]
    parts = []
    for t, m, d in notes:
        parts.append((musette(m, d, a=0.014, r=0.11 if d > 0.3 else 0.06), t, 0.8))
        parts.append((marimba(m + 12, 0.35), t, 0.32))
    parts.append((musette(60, 0.6, a=0.03, r=0.15, voix=2), 0.52, 0.32))
    parts.append((musette(64, 0.6, a=0.03, r=0.15, voix=2), 0.52, 0.26))
    parts.append((marimba(84, 0.6, doux=True), 0.53, 0.25))
    return mix(*parts) * g


def p_logo():
    return [produce(logo_motif(), -17, wet=0.2, max_len=1.5)]


def p_entree():
    porte = cut(57743, 0.0, 1.1, fo=0.4)                       # la clochette de la porte du bistrot
    salle = cut(216011, 6.0, 2.0, fi=0.35, fo=0.9)              # la salle qui parle
    return [produce(mix((hp(porte, 400), 0, 0.42), (salle, 0.05, 0.22), (logo_motif(), 0.32, 1.0)), -17, wet=0.18, max_len=2.1)]


def p_cadeau():
    parts = []
    for k, m in enumerate([72, 76, 79, 84]):
        d = 0.5 if k == 3 else 0.07
        parts.append((musette(m, d, a=0.01, r=0.12 if k == 3 else 0.05), k * 0.075, 0.75))
        parts.append((marimba(m + 12, 0.4), k * 0.075, 0.3))
    verre = events(104815, 1, max_len=0.6)[0]                   # et on trinque
    parts.append((hp(verre, 900), 0.36, 0.22))
    return [produce(mix(*parts), -18, wet=0.2, max_len=1.3)]


def p_tab():
    """les onglets, les lettres de l'ouverture : le marimba, la gamme qui monte (indexée par i)"""
    return [produce(mix((marimba(penta(i + 2, 72), 0.42), 0, 0.9), (marimba(penta(i + 2, 72) + 12, 0.2, doux=True), 0, 0.12)), -22, wet=0.13, max_len=0.5)
            for i in range(8)]


def p_up():
    return [produce(mix((marimba(79, 0.25), 0, 0.6), (marimba(84, 0.3), 0.045, 0.8)), -23, wet=0.12, max_len=0.4)]


def p_down():
    return [produce(mix((marimba(84, 0.25), 0, 0.6), (marimba(79, 0.3), 0.045, 0.8)), -23, wet=0.12, max_len=0.4)]


def p_tap():
    """un « toc » de phalange sur le comptoir en bois"""
    k = events(742356, 1, max_len=0.12)[0]
    p = events(454222, 1, max_len=0.12)[0]
    return [produce(lp(rate(k, s), 3000), -26, wet=0.1, max_len=0.16) for s in (0, 1.2)] + \
           [produce(lp(rate(p, 2), 2800), -26, wet=0.1, max_len=0.16)]


def p_key():
    """les touches (créneaux, couverts) : un petit déclic de bois, plus sec, plus haut"""
    ks = events(629987, 3, max_len=0.07)
    return [produce(hp(lp(rate(k, 5 + i), 5000), 400), -27, wet=0.08, max_len=0.09) for i, k in enumerate(ks)]


def p_open():
    """la fiche s'ouvre : une feuille de papier kraft qu'on fait glisser"""
    a = cut(442857, 0.0, 0.4, fo=0.12)
    b = cut(828802, 0.0, 0.4, fo=0.12)
    return [produce(lp(a, 6000), -27, wet=0.1, max_len=0.4), produce(lp(b, 6000), -27, wet=0.1, max_len=0.4)]


def p_close():
    a = events(84322, 2, max_len=0.25)
    return [produce(lp(rate(x, -2), 5000), -28, wet=0.1, max_len=0.3) for x in a]


def p_add():
    """dans le sac : le kraft qui se froisse, et ce qui tombe au fond"""
    cr = events(378266, 3, max_len=0.3, gap=0.18)
    th = events(872227, 1, max_len=0.2)[0]
    return [produce(mix((hp(c, 500), 0, 0.85), (lp(rate(th, s), 1800), 0.03, 0.9)), -21, wet=0.12, max_len=0.45)
            for c, s in zip(cr, (0, -1, 1))]


def p_stamp():
    """le tampon en bois : « tchac », le bois du manche sur le comptoir"""
    st = events(362622, 1, max_len=0.25) + events(362623, 1, max_len=0.25) + events(362624, 1, max_len=0.25)
    bois = events(454222, 1, max_len=0.2)[0]
    return [produce(mix((s, 0, 0.9), (lp(rate(bois, -3 + i), 1500), 0.0, 0.7)), -19, wet=0.12, max_len=0.4)
            for i, s in enumerate(st)]


def p_ding():
    """la sonnette du passe : « c'est prêt », « c'est réservé » (accordée sur do)"""
    a = rate(cut(149268, 0, 1.6, fo=0.6)[int(np.argmax(np.abs(load(149268)) > 0.1)) - 40:], -1.34)
    b = cut(685111, 0, 1.4, fo=0.5)
    b = b[max(0, int(np.argmax(np.abs(b) > 0.1)) - 40):]
    return [produce(lp(a, 9000), -21, wet=0.15, max_len=1.4), produce(lp(b, 9000), -21, wet=0.15, max_len=1.3)]


def p_nope():
    """« eh non » : deux notes qui descendent, une seule anche, sans éclat"""
    y = mix((musette(68, 0.09, voix=1, r=0.04, src=ACC2), 0, 1), (musette(67, 0.16, voix=1, r=0.08, src=ACC2), 0.13, 1))
    return [produce(lp(y, 2600), -21, wet=0.12, max_len=0.5)]


def p_yes():
    y = mix((musette(79, 0.07, r=0.04), 0, 0.7), (marimba(91, 0.3), 0, 0.3), (musette(86, 0.22, r=0.1), 0.08, 0.7), (marimba(98, 0.35), 0.08, 0.3))
    return [produce(y, -21, wet=0.18, max_len=0.7)]


def p_on():
    """le son revient : le soufflet prend l'air, l'accordéon répond"""
    souf = cut(485836, 0.05, 0.3, fi=0.06, fo=0.15)
    y = mix((hp(souf, 300), 0, 0.5), (musette(72, 0.2, r=0.1), 0.12, 0.6), (musette(76, 0.2, r=0.1), 0.12, 0.45))
    return [produce(y, -21, wet=0.16, max_len=0.7)]


def p_flip():
    a = events(84322, 1, max_len=0.35)[0]
    b = cut(442857, 0, 0.35, fo=0.1)
    return [produce(lp(a, 7000), -24, wet=0.1, max_len=0.4), produce(lp(rate(b, 2), 7000), -24, wet=0.1, max_len=0.35)]


def p_pop():
    """un bouchon qui saute (le sac qui s'ouvre dans le film)"""
    a = events(757257, 1, max_len=0.25)[0]
    return [produce(a, -22, wet=0.12, max_len=0.3), produce(rate(a, 2), -22, wet=0.12, max_len=0.3)]


def p_chalk():
    """la craie sur l'ardoise des horaires"""
    return [produce(lp(cut(447925, 0, 0.5, fo=0.1), 7000), -25, wet=0.1, max_len=0.55),
            produce(lp(cut(822704, 0, 0.55, fo=0.1), 7000), -25, wet=0.1, max_len=0.6)]


# --- la cuisine : les plats qui se montent dans la fiche

def p_pain():
    a = events(872227, 1, max_len=0.2)[0]
    b = events(728541, 1, max_len=0.3)[0]
    return [produce(lp(a, 2400), -24, wet=0.1, max_len=0.3, onset=-12), produce(lp(rate(a, 1.5), 2400), -24, wet=0.1, max_len=0.3, onset=-12),
            produce(lp(b, 2600), -24, wet=0.1, max_len=0.35, onset=-12)]


def p_steak():
    """le steak tombe sur la plancha : « flac », puis il grésille"""
    sl = events(266890, 1, max_len=0.2) + events(540077, 1, max_len=0.2)
    gr = cut(234124, 0.3, 0.5, fi=0.05, fo=0.3)
    return [produce(mix((lp(s, 6000), 0, 1.0), (hp(gr, 2500), 0.04, 0.06)), -22, wet=0.1, max_len=0.6)
            for s in (sl[0], sl[1], rate(sl[0], -1.5))]


def p_fromage():
    a = events(532140, 1, max_len=0.2)[0]
    b = events(495118, 1, max_len=0.2)[0]
    return [produce(lp(x, 3500), -27, wet=0.1, max_len=0.25) for x in (a, b, rate(a, 1))]


def p_fonte():
    return [produce(hp(cut(381715, 2.0, 1.3, fi=0.25, fo=0.6), 1800), -32, wet=0.1, max_len=1.3)]


def p_feuille():
    a = events(388038, 1, max_len=0.25)[0]
    b = events(412531, 2, max_len=0.25)
    return [produce(hp(x, 600), -26, wet=0.1, max_len=0.3) for x in (a, b[0], b[1])]


def p_tranche():
    a = events(561412, 1, max_len=0.2)[0]
    b = events(718595, 1, max_len=0.2)[0]
    return [produce(lp(a, 6000), -27, wet=0.1, max_len=0.25), produce(lp(rate(a, 2), 6000), -27, wet=0.1, max_len=0.25),
            produce(lp(b, 6000), -27, wet=0.1, max_len=0.25)]


def p_sauce():
    s = events(676371, 2, max_len=0.45, gap=0.3)
    return [produce(lp(x, 5000), -27, wet=0.1, max_len=0.5) for x in s]


def p_eclate():
    w = cut(423799, 0.0, 0.9, fi=0.2, fo=0.3)
    return [produce(hp(rate(w, 3), 300), -28, wet=0.12, max_len=0.7)]


def p_envole():
    w = cut(423799, 0.0, 0.9, fi=0.25, fo=0.3)
    return [produce(hp(rate(w, 6), 300), -28, wet=0.12, max_len=0.6)]


def p_rassemble():
    w = cut(496188, 0, 0.35, fi=0.05, fo=0.1)
    k = events(742356, 1, max_len=0.1)[0]
    return [produce(mix((hp(w, 400), 0, 0.8), (lp(rate(k, 1), 2500), 0.22, 0.6)), -27, wet=0.12, max_len=0.55)]


def p_bol():
    a = events(181260, 1, max_len=0.35)[0]
    b = events(528894, 1, max_len=0.35)[0]
    return [produce(a, -26, wet=0.12, max_len=0.45), produce(b, -26, wet=0.12, max_len=0.45)]


def p_verre():
    a = events(104815, 1, max_len=0.6)[0]
    b = events(573157, 1, max_len=0.6)[0]
    return [produce(lp(a, 10000), -26, wet=0.14, max_len=0.7), produce(lp(b, 10000), -26, wet=0.14, max_len=0.7)]


def p_noix():
    a = cut(379012, 0, 0.6, fo=0.2)
    a = a[max(0, int(np.argmax(np.abs(a) > 0.1)) - 100):]
    b = events(121197, 1, max_len=0.4)[0]
    return [produce(a[:int(0.4 * SR)], -27, wet=0.1, max_len=0.45), produce(b, -27, wet=0.1, max_len=0.45)]


def p_roule():
    return [produce(lp(cut(371897, 0.1, 0.5, fi=0.08, fo=0.2), 7000), -28, wet=0.1, max_len=0.55)]


def p_coupe():
    a = events(444023, 2, max_len=0.25)
    return [produce(x, -26, wet=0.1, max_len=0.3) for x in a]


def p_verse():
    """la bière qui coule dans le verre (la durée se règle à la lecture)"""
    return [produce(cut(123003, 1.2, 1.4, fi=0.08, fo=0.3), -27, wet=0.12, max_len=1.4)]


def p_fizz():
    f = cut(333698, 0, 0.37, fo=0.1)
    m = cut(123003, 5.0, 0.9, fi=0.1, fo=0.5)
    return [produce(mix((hp(f, 1500), 0, 0.6), (hp(m, 3000), 0.05, 0.8)), -29, wet=0.1, max_len=0.9)]


# --- le film de l'accueil (sa bande-son sera refaite avec le film)

def p_crunch():
    a = events(275015, 1, max_len=0.3)[0]
    b = events(749872, 1, max_len=0.3)[0]
    c = events(267965, 1, max_len=0.3)[0]
    return [produce(x, -23, wet=0.08, max_len=0.35) for x in (a, b, c)]


def p_gulp():
    a = events(531755, 1, max_len=0.4)[0]
    b = events(404296, 1, max_len=0.4)[0]
    return [produce(a, -25, wet=0.08, max_len=0.45), produce(b, -25, wet=0.08, max_len=0.45)]


def p_whoosh():
    w = cut(423799, 0.0, 1.0, fi=0.15, fo=0.35)
    v = cut(496188, 0, 0.5, fi=0.05, fo=0.2)
    return [produce(hp(rate(w, 4), 250), -25, wet=0.1, max_len=0.8), produce(hp(v, 300), -25, wet=0.1, max_len=0.55)]


def p_catch():
    return [produce(hp(cut(494797, 0, 0.3, fo=0.1), 400), -26, wet=0.08, max_len=0.35)]


def p_flap():
    """la poignée tirée : le parachute (ici, le sac) qui claque"""
    x = load(620310)
    i = int(np.argmax(np.abs(x) > 0.3))
    return [produce(cut(620310, max(0, i / SR - 0.05), 0.55, fo=0.2), -24, wet=0.1, max_len=0.6)]


def p_avion():
    return [produce(lp(cut(507446, 3.0, 2.6, fi=0.6, fo=1.0), 5000), -30, wet=0.06, max_len=2.6)]


def p_vent():
    """le vent d'altitude, en boucle (fondu enchaîné sur lui-même)"""
    x = lp(hp(load(135034), 200), 3000)
    n, xf = int(3.0 * SR), int(0.5 * SR)
    a = x[int(1.0 * SR):int(1.0 * SR) + n + xf].copy()
    loop = a[:n].copy()
    w = np.linspace(0, 1, xf)
    loop[:xf] = a[n:n + xf] * (1 - w) + a[:xf] * w   # la fin se fond dans le début
    y = Pedalboard([HighpassFilter(150), LowShelfFilter(280, gain_db=1.5), HighShelfFilter(9500, gain_db=-4.0)])(loop.astype(np.float32), SR).astype(np.float64)
    y *= 10 ** ((-30 - lufs(y)) / 20)
    return [y]


# nom → (sprite, fabrique, réglages pour la lecture, ce que c'est)
PALETTE = {
    # l'appli
    'tap': ('ui', p_tap, {}, 'un bouton : un « toc » de phalange sur le comptoir en bois'),
    'tab': ('ui', p_tab, {'i': 1}, 'onglets, lettres de l\'ouverture : le marimba, la gamme monte avec i'),
    'key': ('ui', p_key, {}, 'touches (créneaux, couverts) : un petit déclic de bois'),
    'up': ('ui', p_up, {}, 'un de plus : deux lames qui montent'),
    'down': ('ui', p_down, {}, 'un de moins : deux lames qui descendent'),
    'open': ('ui', p_open, {}, 'une fiche s\'ouvre : une feuille de kraft qui glisse'),
    'close': ('ui', p_close, {}, 'elle se ferme : le kraft qu\'on rabat'),
    'add': ('ui', p_add, {}, 'ajouté au sac : le sac en papier qui se froisse, ce qui tombe au fond'),
    'stamp': ('ui', p_stamp, {}, 'le tampon en bois : « tchac »'),
    'ding': ('ui', p_ding, {}, 'la sonnette du passe : c\'est réservé, c\'est prêt'),
    'nope': ('ui', p_nope, {}, 'eh non : deux notes d\'accordéon qui descendent'),
    'yes': ('ui', p_yes, {}, 'c\'est bon : la quinte qui monte'),
    'on': ('ui', p_on, {}, 'le son revient : le soufflet prend l\'air'),
    'flip': ('ui', p_flip, {}, 'une carte qu\'on retourne (la langue)'),
    'pop': ('ui', p_pop, {}, 'un bouchon qui saute'),
    'chalk': ('ui', p_chalk, {}, 'la craie sur l\'ardoise des horaires'),
    'logo': ('ui', p_logo, {}, 'LE LOGO SONORE : « Bou-gnat Bur-ger », quatre notes de musette (commande envoyée)'),
    'entree': ('ui', p_entree, {}, 'l\'ouverture : la clochette de la porte, la salle, puis le logo'),
    'cadeau': ('ui', p_cadeau, {}, 'un cadeau débloqué : l\'arpège de musette, et on trinque'),
    # la cuisine
    'pain': ('cuisine', p_pain, {}, 'un pain qui se pose : « pouf »'),
    'steak': ('cuisine', p_steak, {}, 'le steak : « flac » puis il grésille'),
    'fromage': ('cuisine', p_fromage, {}, 'une tranche de fromage : « plac »'),
    'fonte': ('cuisine', p_fonte, {}, 'le fromage fond sur la viande chaude'),
    'feuille': ('cuisine', p_feuille, {}, 'la salade, la pomme paillasson : ça croque'),
    'tranche': ('cuisine', p_tranche, {}, 'tomate, oignon, lard : « plic »'),
    'sauce': ('cuisine', p_sauce, {}, 'la sauce, le miel'),
    'eclate': ('cuisine', p_eclate, {}, 'l\'éclaté : un souffle qui monte'),
    'rassemble': ('cuisine', p_rassemble, {}, 'tout se rassemble : un souffle, un « toc »'),
    'envole': ('cuisine', p_envole, {}, 'tout repart vers le haut'),
    'bol': ('cuisine', p_bol, {}, 'une assiette, un bol qu\'on pose'),
    'verre': ('cuisine', p_verre, {}, 'un verre'),
    'noix': ('cuisine', p_noix, {}, 'les noix, les croûtons'),
    'roule': ('cuisine', p_roule, {}, 'le wrap qu\'on roule'),
    'coupe': ('cuisine', p_coupe, {}, 'le couteau sur la planche'),
    'verse': ('cuisine', p_verse, {'dur': 1}, 'la bière qui coule (durée réglable)'),
    'fizz': ('cuisine', p_fizz, {}, 'la mousse qui pétille'),
    # le film
    'crunch': ('cuisine', p_crunch, {}, 'croc ! (le film)'),
    'gulp': ('cuisine', p_gulp, {}, 'une gorgée (le film)'),
    'whoosh': ('cuisine', p_whoosh, {}, 'un souffle (le film)'),
    'catch': ('cuisine', p_catch, {}, 'il attrape (le film)'),
    'flap': ('cuisine', p_flap, {}, 'la poignée, le sac qui claque (le film)'),
    'avion': ('cuisine', p_avion, {'dur': 1}, 'l\'avion passe au-dessus des Puys (le film)'),
    'vent': ('cuisine', p_vent, {'loop': 1}, 'le vent d\'altitude, en boucle (le film)'),
}


def encode(wav, base):
    """Opus (.ogg) et AAC (.m4a), mono ; le nom porte l'empreinte du contenu (cache d'un an possible)."""
    for old in OUT.glob(f'{base}.*'):
        old.unlink()
    common = ['ffmpeg', '-v', 'error', '-y', '-i', str(wav), '-ac', '1', '-map_metadata', '-1', '-fflags', '+bitexact']
    res = {}
    for ext, args in (('ogg', ['-c:a', 'libopus', '-b:a', '40k', '-vbr', 'on', '-application', 'audio']),
                      ('m4a', ['-ar', '44100', '-c:a', 'aac', '-b:a', '40k', '-cutoff', '15000', '-movflags', '+faststart'])):
        tmp = WORK / f'{base}.{ext}'
        subprocess.run(common + args + [str(tmp)], check=True)
        h = hashlib.sha1(tmp.read_bytes()).hexdigest()[:8]
        dst = OUT / f'{base}.{h}.{ext}'
        dst.write_bytes(tmp.read_bytes())
        res[ext] = dst.name
    return res


def main():
    global IR
    WORK.mkdir(exist_ok=True)
    OUT.mkdir(parents=True, exist_ok=True)
    IR = room_ir()
    sprites = {}
    carte = {}
    for name, (sp, fab, opts, desc) in PALETTE.items():
        _courant[0] = name
        takes = fab()
        buf = sprites.setdefault(sp, [np.zeros(int(0.05 * SR))])
        t = []
        for y in takes:
            o = sum(len(b) for b in buf) / SR
            buf.append(y)
            buf.append(np.zeros(int(GAP * SR)))
            t.append([round(o, 4), round(len(y) / SR, 4)])
        e = {'f': sp, 't': t}
        e.update(opts)
        carte[name] = e
        print(f'{name:10} {sp:8} {len(takes)} × {np.mean([len(y) for y in takes]) / SR:.2f} s  '
              f'{lufs(takes[0]):6.1f} LUFS  {tp_db(takes[0]):5.1f} dBTP')
    fichiers = {}
    for sp, buf in sprites.items():
        y = np.concatenate(buf)
        # repères pour la page : là où l'onde des premiers sons franchit 0,003 (le décodeur AAC peut
        # décaler le sprite de son amorce ; la page mesure l'écart et le corrige)
        sync = []
        for name in [n for n in carte if carte[n]['f'] == sp][:4]:
            o = carte[name]['t'][0][0]
            seg = np.abs(y[int(o * SR):int((o + 0.06) * SR)])
            if (seg > 0.003).any():
                sync.append(round(o + int(np.argmax(seg > 0.003)) / SR, 5))
        wav = WORK / f'{sp}.wav'
        with AudioFile(str(wav), 'w', SR, 1, bit_depth=16) as f:
            f.write(y[None, :].astype(np.float32))
        fichiers[sp] = encode(wav, sp)
        fichiers[sp]['dur'] = round(len(y) / SR, 3)
        fichiers[sp]['sync'] = sync
    v = hashlib.sha1(json.dumps([fichiers, carte], sort_keys=True).encode()).hexdigest()[:8]
    (OUT / 'sons.json').write_text(json.dumps({'v': v, 'fichiers': fichiers, 'sons': carte}, ensure_ascii=False, separators=(',', ':')), 'utf-8')
    # pour le labo : ce que c'est, d'où ça vient
    def ref(k):
        m = MAN['freesound:%d' % k] if isinstance(k, int) else MAN[next(x for x in MAN if x.endswith('/' + k))]
        return {'titre': m['titre'], 'auteur': m['auteur'], 'url': m['url'], 'licence': m['licence']}
    pal = {n: {'desc': d, 'sprite': sp, 'prises': len(carte[n]['t']),
               'sources': [ref(k) for k in USED if n in USED[k]]} for n, (sp, f, o, d) in PALETTE.items()}
    (ICI / 'palette.json').write_text(json.dumps(pal, ensure_ascii=False, indent=1), 'utf-8')
    write_sources()
    tot = 0
    for p in sorted(OUT.iterdir()):
        tot += p.stat().st_size if p.suffix in ('.ogg',) else 0
        print(f'{p.name:28} {p.stat().st_size / 1024:7.1f} Ko')
    print('ogg :', round(sum(p.stat().st_size for p in OUT.glob('*.ogg')) / 1024, 1), 'Ko ;',
          'm4a :', round(sum(p.stat().st_size for p in OUT.glob('*.m4a')) / 1024, 1), 'Ko')


def write_sources():
    lines = ['# Sons : provenance et licences', '',
             'Tous les sons du site (`assets/audio/`) sont fabriqués par `tools/audio/build.py` à partir des',
             'enregistrements ci-dessous, **tous sous licence CC0 1.0** (domaine public : usage commercial',
             'permis, modification permise, aucune attribution exigée ; on les cite quand même).',
             'Licence vérifiée sur la page de chaque son au moment du téléchargement (`fetch_sources.py`',
             'écarte tout ce qui n\'est pas CC0). Les originaux (aperçus MP3 128 kb/s de Freesound, WAV de',
             'VCSL) sont rangés dans `tools/audio/source/` (ignoré par git) avec `manifest.json`.', '',
             'Effets : [Pedalboard](https://github.com/spotify/pedalboard) (Spotify, GPLv3, outil de',
             'fabrication seulement : rien de lui n\'est publié). Aucun plugin VST3 tiers sur cette machine :',
             'la chaîne n\'utilise que les effets intégrés de Pedalboard.', '',
             '| Source | Auteur | Licence | Sert à |', '|---|---|---|---|']
    for k in sorted(USED, key=lambda k: (isinstance(k, str), str(k))):
        m = MAN['freesound:%d' % k] if isinstance(k, int) else MAN[next(x for x in MAN if x.endswith('/' + k))]
        noms = ', '.join(sorted(USED[k]))
        lines.append(f"| [{m['titre']}]({m['url']}) | {m['auteur']} | {m['licence']} | {noms} |")
    lines += ['', 'Bibliothèque VCSL (Versilian Community Sample Library) : https://github.com/sgossner/VCSL , CC0 1.0.',
              '', 'Non retenus (téléchargés pour comparer, non utilisés) : voir `source/manifest.json`.', '']
    (ICI / 'SOURCES.md').write_text('\n'.join(lines), 'utf-8')


if __name__ == '__main__':
    main()
