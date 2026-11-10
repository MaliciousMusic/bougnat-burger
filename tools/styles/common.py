# -*- coding: utf-8 -*-
"""Outils communs des planches de style (lab/styles/) : calques sources, bruits, papiers, sorties.

Les calques viennent de tools/styles/compose.html rendus par render.mjs (PNG RGBA, densité 2 : 2160 × 2700),
dans tools/styles/_work/src/<scene>[-p<phase>]-<calque>.png. Tout est en flottants 0..1, RGB dernier axe.
Lancer depuis n'importe où : python -E -P tools/styles/<style>.py"""
import os

import cv2
import numpy as np
from PIL import Image

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
SRC = os.path.join(HERE, '_work', 'src')
OUT = os.path.join(ROOT, 'lab', 'styles')
os.makedirs(OUT, exist_ok=True)
LAYERS = ['ciel', 'lointain', 'puys', 'plaine', 'premier', 'nuages', 'perso']


def hexrgb(h):
    h = h.lstrip('#')
    return np.array([int(h[i:i + 2], 16) for i in (0, 2, 4)], np.float32) / 255.0


def load(scene, layer, phase=None):
    name = f'{scene}' + (f'-p{phase}' if phase is not None else '') + f'-{layer}.png'
    p = os.path.join(SRC, name)
    if not os.path.exists(p):
        return None
    a = np.asarray(Image.open(p).convert('RGBA'), np.float32) / 255.0
    return a


def scene_layers(scene, phase=None, names=LAYERS):
    out = {}
    for n in names:
        a = load(scene, n, phase)
        if a is not None and a[..., 3].max() > 0.01:
            out[n] = a
    return out


def rng(seed):
    return np.random.default_rng(seed)


def value_noise(h, w, cell, seed, interp=cv2.INTER_CUBIC):
    """bruit lisse : une grille aléatoire de pas « cell » px, agrandie."""
    r = rng(seed)
    gh, gw = max(2, int(h / cell) + 3), max(2, int(w / cell) + 3)
    g = r.random((gh, gw)).astype(np.float32)
    big = cv2.resize(g, (int(gw * cell), int(gh * cell)), interpolation=interp)
    oy, ox = int(r.integers(0, max(1, big.shape[0] - h))), int(r.integers(0, max(1, big.shape[1] - w)))
    return big[oy:oy + h, ox:ox + w]


def fbm(h, w, cell, seed, octaves=4, gain=0.5):
    tot, amp, s = np.zeros((h, w), np.float32), 1.0, 0.0
    for o in range(octaves):
        tot += amp * value_noise(h, w, max(1.5, cell / (2 ** o)), seed + 101 * o)
        s += amp
        amp *= gain
    return tot / s


def norm01(x):
    lo, hi = np.percentile(x, 1), np.percentile(x, 99)
    return np.clip((x - lo) / (hi - lo + 1e-6), 0, 1)


def fibres(h, w, seed, n=2600, length=(8, 60), color=0.0, alpha=0.06, width=1):
    """de fines fibres de papier (courbes courtes), en masque 0..1."""
    r = rng(seed)
    m = np.zeros((h, w), np.float32)
    for _ in range(n):
        x, y = r.random() * w, r.random() * h
        a = r.random() * np.pi * 2
        L = r.uniform(*length)
        pts = []
        for k in range(6):
            a += r.normal(0, 0.35)
            x += np.cos(a) * L / 6
            y += np.sin(a) * L / 6
            pts.append((x, y))
        cv2.polylines(m, [np.int32(np.array(pts) * 4)], False, float(r.uniform(0.3, 1.0)), width, cv2.LINE_AA, shift=2)
    return m * alpha


def paper(h, w, base, seed, grain=0.035, fibre=0.05, mottling=0.03):
    """un papier : couleur de base, marbrure lente, grain fin, fibres."""
    b = hexrgb(base) if isinstance(base, str) else np.asarray(base, np.float32)
    mot = fbm(h, w, 260, seed, 3) - 0.5
    gr = value_noise(h, w, 1.6, seed + 7, cv2.INTER_LINEAR) - 0.5
    fb = fibres(h, w, seed + 3, n=int(h * w / 2200), alpha=1.0)
    lum = 1 + mot * mottling * 2 + gr * grain - fb * fibre
    return np.clip(b[None, None, :] * lum[..., None], 0, 1)


def over(dst, src_rgb, alpha):
    a = alpha[..., None]
    return dst * (1 - a) + src_rgb * a


def multiply(dst, ink_rgb, cover):
    """une encre transparente imprimée par-dessus (surimpression)."""
    ink = np.asarray(ink_rgb, np.float32)
    c = cover[..., None]
    return dst * (1 - c + c * ink)


def shift(img, dx, dy, rot=0.0):
    h, w = img.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), rot, 1.0)
    M[0, 2] += dx
    M[1, 2] += dy
    return cv2.warpAffine(img, M, (w, h), flags=cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)


def warp(img, amp, cell, seed, border=cv2.BORDER_REFLECT):
    """déplacement par un bruit lisse (tremblé de la main, ligne qui « bout »)."""
    h, w = img.shape[:2]
    dx = (fbm(h, w, cell, seed, 3) - 0.5) * 2 * amp
    dy = (fbm(h, w, cell, seed + 50, 3) - 0.5) * 2 * amp
    X, Y = np.meshgrid(np.arange(w, dtype=np.float32), np.arange(h, dtype=np.float32))
    return cv2.remap(img, X + dx, Y + dy, cv2.INTER_LINEAR, borderMode=border)


def blur(x, s):
    if s <= 0:
        return x
    k = int(s * 3) * 2 + 1
    return cv2.GaussianBlur(x, (k, k), s)


def save(img, name, size=None, quality=None):
    """img : float RGB 0..1 ; écrit lab/styles/<name> (png ou webp) à la taille demandée."""
    a = np.clip(img * 255 + 0.5, 0, 255).astype(np.uint8)
    im = Image.fromarray(a)
    if size and im.size != size:
        im = im.resize(size, Image.LANCZOS)
    p = os.path.join(OUT, name)
    if name.endswith('.webp'):
        im.save(p, quality=quality or 88, method=6)
    elif name.endswith('.jpg'):
        im.save(p, quality=quality or 90)
    else:
        im.save(p, optimize=True)
    return p


def save_anim(frames, name, fps, size=None):
    """WebP animé (et GIF à côté si name finit par .gif)."""
    ims = []
    for f in frames:
        a = np.clip(f * 255 + 0.5, 0, 255).astype(np.uint8)
        im = Image.fromarray(a)
        if size and im.size != size:
            im = im.resize(size, Image.LANCZOS)
        ims.append(im)
    p = os.path.join(OUT, name)
    d = int(round(1000 / fps))
    if name.endswith('.gif'):
        pal = [im.convert('P', palette=Image.ADAPTIVE, colors=128) for im in ims]
        pal[0].save(p, save_all=True, append_images=pal[1:], duration=d, loop=0, disposal=1)
    else:
        ims[0].save(p, save_all=True, append_images=ims[1:], duration=d, loop=0, quality=85, method=6)
    return p


def edges_of_labels(lab, valid):
    """frontières entre plages de couleur différentes (1 px)."""
    e = np.zeros(lab.shape, bool)
    e[:-1, :] |= (lab[:-1, :] != lab[1:, :])
    e[:, :-1] |= (lab[:, :-1] != lab[:, 1:])
    return e & valid


def quantize(rgb, alpha, palette, thr=0.5):
    """chaque pixel opaque → indice de la couleur la plus proche de la palette (Lab) ; −1 transparent."""
    pal = np.asarray(palette, np.float32).reshape(-1, 1, 3)
    lab_p = cv2.cvtColor(pal, cv2.COLOR_RGB2LAB).reshape(-1, 3)
    lab = cv2.cvtColor(rgb.astype(np.float32), cv2.COLOR_RGB2LAB)
    d = ((lab[..., None, :] - lab_p[None, None]) ** 2).sum(-1)
    idx = d.argmin(-1).astype(np.int32)
    idx[alpha < thr] = -1
    return idx


def kmeans_palette(rgb, alpha, k, seed=0, thr=0.9):
    px = rgb[alpha > thr].reshape(-1, 3).astype(np.float32)
    if len(px) > 200000:
        px = px[rng(seed).choice(len(px), 200000, replace=False)]
    lab = cv2.cvtColor(px.reshape(-1, 1, 3), cv2.COLOR_RGB2LAB).reshape(-1, 3)
    crit = (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 40, 0.2)
    cv2.setRNGSeed(seed)
    _, lbl, cen = cv2.kmeans(lab, k, None, crit, 3, cv2.KMEANS_PP_CENTERS)
    cen_rgb = cv2.cvtColor(cen.reshape(-1, 1, 3), cv2.COLOR_LAB2RGB).reshape(-1, 3)
    return np.clip(cen_rgb, 0, 1)


def mode_filter(idx, k=5, n=None):
    """lissage des plages : chaque pixel prend l'indice majoritaire de son voisinage."""
    if n is None:
        n = idx.max() + 2
    best, arg = None, None
    for v in range(-1, n - 1):
        c = cv2.boxFilter((idx == v).astype(np.float32), -1, (k, k), normalize=False)
        if best is None:
            best, arg = c, np.full(idx.shape, v, np.int32)
        else:
            m = c > best
            best = np.where(m, c, best)
            arg[m] = v
    return arg


# ---------------------------------------------------------------- les matières du bougnat (js/film/bb-bougnat-dessin.js, C)
# nom → (couleurs de la matière, couleur de base, couleur d'ombre) ; les matières sans ombre restent des aplats nets
MATIERES = {
    'peau': (['#EEA785', '#DB8864', '#BF6A4B', '#F8C5A6', '#F8C9AF'], '#EEA785', '#D98462'),
    'joue': (['#E6735F', '#E2836B', '#C6664E'], None, None),
    'gris': (['#C4C5CC', '#E9E8EC', '#999BA6', '#80828D'], '#C9CAD0', '#999BA6'),
    'sourcil': (['#6E6B72', '#514E55'], None, None),
    'casq': (['#454C53', '#5B636A', '#323940', '#232A30'], '#454C53', '#262C33'),
    'foulard': (['#C8E3A0', '#A3B061', '#DDEEC4'], '#C8E3A0', '#A3B061'),
    'blouse': (['#3B527A', '#4D6891', '#2F4369', '#26385A'], '#3B527A', '#25365A'),
    'tablier': (['#73391D', '#894D2E', '#5A2B15', '#6A3219', '#A45A3E'], '#7A3E20', '#55281A'),
    'couture': (['#A8683F'], None, None),
    'bouton': (['#FCE2BD', '#E2C29A'], None, None),
    'pantalon': (['#484A50', '#36383D', '#5B5E65', '#2B2D31'], '#484A50', '#303237'),
    'botte': (['#6F4229', '#8D5735', '#4C2C1A'], '#6F4229', '#4A2A19'),
    'semelle': (['#2A1A11', '#1B1408'], None, None),
    'sac': (['#C9A274', '#A9824F', '#DDBC8F', '#8A6A44'], '#C9A274', '#A5804F'),
    'sacnuit': (['#6E4E2B', '#4E3319', '#3B271A'], None, None),
    'logo': (['#96C124', '#D6F08E', '#D3EE86'], None, None),
    'logobord': (['#FFF7E6', '#FFFDF6', '#FFF8EE'], None, None),
    'bouche': (['#B04A38', '#4A1915', '#C8594D'], None, None),
    'oeil': (['#2A201B'], None, None),
    'ombresol': (['#8D8A91', '#747C83'], None, None),
}


def matieres(rgb, alpha, thr=0.5):
    """chaque pixel du personnage → (indice de couleur, nom de matière) d'après la table MATIERES."""
    noms, cols = [], []
    for n, (lst, _, _) in MATIERES.items():
        for c in lst:
            noms.append(n)
            cols.append(hexrgb(c))
    cols = np.array(cols, np.float32)
    idx = quantize(rgb, alpha, cols, thr)
    return idx, cols, noms
