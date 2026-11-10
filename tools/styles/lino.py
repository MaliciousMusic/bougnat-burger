# -*- coding: utf-8 -*-
"""Direction « Linogravure trois plaques » : noir charbon (plaque de trait), vert du logo, terre de Sienne,
sur papier vergé crème. Chaque plaque est binaire (de l'encre ou rien) : les demi-teintes sont des tailles
à la gouge — des lignes blanches qui suivent les formes (contours) ou l'horizon (ciel, plaine) — et
s'élargissent vers la lumière. Les plaques de couleur sont taillées plus « larges », légèrement décalées
(repérage à la main), l'encre est inégale (grain du lino, manques, foulage).
Usage : python -E -P tools/styles/lino.py"""
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as K  # noqa: E402

PAPIER = '#EEE4CC'
NOIR = K.hexrgb('#231A15')
VERT = K.hexrgb('#86AE2E')
SIENNE = K.hexrgb('#CF6A35')
PAS = 15.0  # écart des tailles (px, à 2160 de large)


def proprietes(pal):
    """couleur → (noir k, sienne o, vert g) ; k est la part d'encre noire (0 papier … 1 aplat)."""
    lab = cv2.cvtColor(pal.reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_RGB2LAB).reshape(-1, 3)
    hsv = cv2.cvtColor(pal.reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_RGB2HSV).reshape(-1, 3)
    L = lab[:, 0] / 100.0
    h, s = hsv[:, 0], hsv[:, 1]
    chaud = ((h < 48) | (h > 340)) & (s > 0.22)
    vert = (h >= 55) & (h < 160) & (s > 0.2)
    o = np.where(chaud, np.where((s > 0.56) | (L < 0.55), 1.0, 0.45), 0.0)
    g = np.where(vert, np.where(L > 0.82, 0.45, 1.0), 0.0)
    k = np.clip((0.72 - L) / 0.5, 0, 1) * 0.85
    gris = (s < 0.12) & (L > 0.7) & (L < 0.93)
    k = np.where(gris, 0.2, k)
    k = np.where(o > 0, np.clip(k - 0.18, 0, 1), k)    # sous la sienne, on taille plus
    k = np.where(g > 0, np.clip(k - 0.3, 0, 1), k)     # sous le vert aussi
    return k, o, g


def bruit(h, w, seed):
    return {
        'warp': (K.fbm(h, w, 90, seed, 3) - 0.5) * 0.7,
        'larg': 0.8 + 0.4 * K.fbm(h, w, 26, seed + 1, 2),
        'pont': K.value_noise(h, w, 9, seed + 2),
    }


def tailles(phase, t, N, aa=1.2):
    """plaque noire là où la fraction de phase est < t (t = 0 : tout taillé, 1 : aplat) ; bords adoucis."""
    ph = phase + N['warp']
    fr = ph - np.floor(ph)
    w = np.clip(t * N['larg'], 0, 1)
    # distance (en px) au bord de la bande noire, dans un pas
    d = np.minimum(np.abs(fr - w), np.minimum(fr, 1 - fr) + 0 * w)
    inside = fr < w
    dist = np.where(inside, np.minimum(fr, w - fr), -np.minimum(fr - w, 1 - fr)) * PAS
    cov = np.clip(dist / aa + 0.5, 0, 1)
    cov = np.where(t >= 0.97, 1.0, cov)
    cov = np.where(t <= 0.03, 0.0, cov)
    # « ponts » : la gouge a sauté, un peu d'encre reste dans la taille
    cov = np.maximum(cov, ((N['pont'] > 0.93) & (t > 0.35)).astype(np.float32))
    return cov


def contour_phase(idx, valid, pas):
    """phase qui suit les formes : distance au bord de chaque plage, en pas."""
    ph = np.zeros(idx.shape, np.float32)
    for v in np.unique(idx[valid]):
        m = (idx == v).astype(np.uint8)
        d = cv2.distanceTransform(m, cv2.DIST_L2, 5)
        ph = np.where(m > 0, d / pas, ph)
    return ph


def horiz_phase(h, w, pas, seed, amp=18, cell=420):
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    onde = (K.fbm(h, w, cell, seed, 2) - 0.5) * amp * 2
    return (Y + onde + np.sin(X / 260.0) * 6) / pas


def rugueux(cov, seed, amp=0.35):
    """bord de plaque irrégulier (lino taillé au canif)."""
    n = K.fbm(cov.shape[0], cov.shape[1], 7, seed, 2) - 0.5
    c = K.blur(cov, 1.6) + n * amp
    return np.clip((c - 0.5) / 0.08 + 0.5, 0, 1)


def calque(rgb, a, mode, seed, nk=18, contour=True):
    h, w = a.shape
    valid = a > 0.5
    pal = K.kmeans_palette(rgb, a, nk, seed)
    idx = K.quantize(rgb, a, pal)
    idx = K.mode_filter(idx, 7, len(pal) + 1)
    valid = idx >= 0
    k, o, g = proprietes(pal)
    kq = np.round(k * 5) / 5
    T = lambda arr: np.where(valid, arr[np.clip(idx, 0, None)], 0).astype(np.float32)
    tk, to, tg = T(kq), T(o), T(g)
    N = bruit(h, w, seed)
    # le trait : frontières entre matières (ΔE > 22) et silhouette
    lab_p = cv2.cvtColor(pal.reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_RGB2LAB).reshape(-1, 3)
    Lb = np.where(valid[..., None], lab_p[np.clip(idx, 0, None)], 0)
    e = np.zeros((h, w), bool)
    for dy, dx in [(0, 1), (1, 0)]:
        d = np.sqrt(((Lb - np.roll(np.roll(Lb, -dy, 0), -dx, 1)) ** 2).sum(-1))
        e |= (d > 22) & valid
    sil = valid & ~cv2.erode(valid.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    e = (e | sil).astype(np.float32)
    dist = cv2.distanceTransform((1 - e).astype(np.uint8), cv2.DIST_L2, 5)
    if mode == 'contour':
        # une taille d'écho longe le trait, puis des tailles droites dans le sens de la forme (axe principal)
        ph = dist / PAS
        Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
        inner = (valid & (dist > 2.5)).astype(np.uint8)
        n, comp = cv2.connectedComponents(inner, connectivity=4)
        axe = np.zeros((h, w), np.float32)
        for c in range(1, n):
            m = comp == c
            ys, xs = np.nonzero(m)
            if len(xs) < 400:
                continue
            cov = np.cov(np.stack([xs, ys]).astype(np.float32))
            ev, evec = np.linalg.eigh(cov)
            ax, ay = evec[:, 1]
            # lignes parallèles à l'axe long, un peu cintrées
            proj = (-ay * (X - xs.mean()) + ax * (Y - ys.mean()))
            along = (ax * (X - xs.mean()) + ay * (Y - ys.mean()))
            bend = (along / (np.sqrt(ev[1]) * 2.5 + 1)) ** 2 * PAS * 0.8
            axe = np.where(m, (proj + bend) / PAS + 0.37, axe)
        ph = np.where(dist < PAS * 1.25, ph, axe)
    else:
        ph = horiz_phase(h, w, PAS, seed)
    noir = tailles(ph, tk, N)
    # teintes de couleur : tailles diagonales plus serrées (une autre gouge)
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    ph2 = (X * 0.7 + Y * 0.7) / (PAS * 0.8)
    N2 = bruit(h, w, seed + 9)
    if mode == 'contour':
        # les plaques de couleur sont taillées plus larges que le trait : on élargit les teintes, pas les tailles
        ker = np.ones((7, 7), np.uint8)
        to, tg = cv2.dilate(to, ker), cv2.dilate(tg, ker)
        valid_c = cv2.dilate(valid.astype(np.uint8), ker).astype(bool)
    else:
        valid_c = valid
    sienne = tailles(ph2, to, N2) * valid_c
    vert = tailles(ph2, tg, N2) * valid_c
    if contour:
        r = 2.0 + 2.4 * K.fbm(h, w, 60, seed + 4, 2)
        trait = np.clip((r - dist) / 1.0 + 0.5, 0, 1) * valid
        noir = np.maximum(noir, trait)
    return noir * valid, sienne, vert, valid.astype(np.float32)


def ciel(L, seed):
    rgb, a = L['ciel'][..., :3], L['ciel'][..., 3]
    h, w = a.shape
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32)
    lum = rgb.mean(-1)
    soleil = (lum > np.median(lum, axis=1, keepdims=True) + 0.04).astype(np.float32)
    soleil = K.blur(soleil, 1.5)
    N = bruit(h, w, seed)
    ph = horiz_phase(h, w, PAS * 1.15, seed, amp=10, cell=600)
    tk = np.clip(1 - yy / 0.6, 0, 1) ** 1.1 * 0.9
    noir = tailles(ph, tk, N)
    # la sienne monte de l'horizon, taillée en lignes qui s'ouvrent vers le haut
    to = np.clip((yy - 0.3) / 0.35, 0, 1)
    N2 = bruit(h, w, seed + 5)
    sienne = tailles(ph + 0.5, to, N2)
    # le soleil : réserve de papier, cerné de cercles taillés dans la sienne
    if soleil.max() > 0.5:
        ys, xs = np.nonzero(soleil > 0.5)
        cy, cx = ys.mean(), xs.mean()
        Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
        rr = np.sqrt((X - cx) ** 2 + (Y - cy) ** 2)
        R = np.sqrt((soleil > 0.5).sum() / np.pi)
        anneaux = tailles(rr / (PAS * 1.3), np.clip((rr - R) / (R * 2.2), 0, 1) * 0 + np.where(rr < R * 3.2, 0.42, 0), N2)
        halo = rr < R * 3.2
        sienne = np.where(halo, np.maximum(anneaux, np.where(rr < R * 1.0, 0, 0)), sienne)
        noir = np.where(rr < R * 3.2, noir * np.clip((rr - R * 2.2) / (R * 1.0), 0, 1), noir)
        sienne = sienne * (1 - (rr < R))
        noir = noir * (1 - (rr < R))
    return noir, sienne, np.zeros_like(noir)


def encrer(cov, couleur, seed, densite=0.94, grain=0.22):
    """l'encre sur le papier : inégale, grain du lino, petits manques ; renvoie la couverture effective."""
    h, w = cov.shape
    g = K.value_noise(h, w, 1.4, seed, cv2.INTER_LINEAR)
    stri = K.fbm(h, w, 3, seed + 1, 2)
    stri = cv2.resize(cv2.resize(stri, (w // 8, h)), (w, h))  # stries horizontales du rouleau
    manque = (g + (stri - 0.5) * 0.6) < grain * 0.45
    pression = 0.86 + 0.14 * K.fbm(h, w, 300, seed + 2, 2)
    c = cov * pression * densite
    c = np.where(manque, c * 0.25, c)
    return np.clip(c, 0, 1)


def graver(scene, phase=None, seed=11, decal=None):
    L = K.scene_layers(scene, phase)
    h, w = L['ciel'].shape[:2]
    noir, sienne, vert = ciel(L, seed)
    modes = {'lointain': 'h', 'puys': 'contour', 'plaine': 'h', 'premier': 'contour', 'nuages': 'h', 'perso': 'contour'}
    for i, n in enumerate(['lointain', 'puys', 'plaine', 'premier', 'nuages', 'perso']):
        if n not in L:
            continue
        rgb, a = L[n][..., :3], L[n][..., 3]
        nk = 26 if n == 'perso' else 6
        kn, ks, kv, m = calque(rgb, a, modes[n], seed + 20 * i, nk=nk, contour=(n in ('perso', 'nuages', 'premier')))
        if n in ('puys',):
            # les puys : ombrés en descendant (les tailles se resserrent au pied), vert plein dessous
            ys = np.linspace(0, 1, h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32)
            top = np.argmax(m > 0.5, axis=0)
            prof = np.clip((np.arange(h)[:, None] - top[None, :]) / (h * 0.16), 0, 1).astype(np.float32)
            ph = horiz_phase(h, w, PAS, seed + 3, amp=24, cell=200) * 0.6 + contour_phase((m > 0.5).astype(np.int32), m > 0.5, PAS) * 0.4
            kn = np.maximum(tailles(ph, 0.12 + prof * 0.55, bruit(h, w, seed + 7)), 0) * m
            # le liseré de la crête
            er = cv2.erode((m > 0.5).astype(np.uint8), np.ones((9, 9), np.uint8))
            kn = np.maximum(kn, ((m > 0.5) & (er == 0)).astype(np.float32))
            kv = m
        if n == 'lointain':
            ks = tailles(horiz_phase(h, w, PAS * 0.9, seed + 15), np.full((h, w), 0.5, np.float32), bruit(h, w, seed + 16)) * m
            kn = tailles(horiz_phase(h, w, PAS, seed + 17), np.full((h, w), 0.22, np.float32), bruit(h, w, seed + 18)) * m
            er = cv2.erode((m > 0.5).astype(np.uint8), np.ones((7, 7), np.uint8))
            kn = np.maximum(kn, ((m > 0.5) & (er == 0)).astype(np.float32))
        if n == 'plaine':
            kv = m
            lum = rgb.mean(-1)
            base = np.median(lum[m > 0.5])
            sillon = ((lum < base - 0.06) & (m > 0.5)).astype(np.float32)
            sillon = cv2.dilate(sillon, np.ones((3, 3), np.uint8))
            top = np.argmax(m > 0.5, axis=0)
            prof = np.clip((np.arange(h)[:, None] - top[None, :]) / (h * 0.2), 0, 1).astype(np.float32)
            herbe = tailles(horiz_phase(h, w, PAS * 1.6, seed + 13, amp=30, cell=300), 0.08 + 0.25 * prof, bruit(h, w, seed + 14))
            kn = np.maximum(herbe, sillon) * m
        if n == 'nuages':
            # nuages : réserve de papier, ombre (le ton foncé) en tailles serrées dans la sienne
            ks = ks * 0.0 + tailles(horiz_phase(h, w, PAS * 0.8, seed + 2), (rgb.mean(-1) < 0.86).astype(np.float32) * 0.5, bruit(h, w, seed + 8)) * m
            kn = np.where(kn > 0.5, kn, 0) * m
        mm = rugueux(m, seed + i) if n != 'perso' else m
        noir = noir * (1 - mm) + kn * mm
        # les plaques de couleur débordent un peu (taillées plus larges que le trait)
        mc = cv2.dilate((mm > 0.5).astype(np.uint8), np.ones((7, 7), np.uint8)).astype(np.float32) if n == 'perso' else mm
        sienne = sienne * (1 - mc) + ks * mc
        vert = vert * (1 - mc) + kv * mc
    noir, sienne, vert = rugueux(noir, seed + 51, 0.18), rugueux(sienne, seed + 52, 0.3), rugueux(vert, seed + 53, 0.3)
    rr = K.rng(seed + (0 if phase is None else int(float(phase) * 100)))
    d = decal or [(rr.normal(-6, 2), rr.normal(5, 2)), (rr.normal(7, 2), rr.normal(-4, 2))]
    sienne = K.shift(sienne, *d[0])
    vert = K.shift(vert, *d[1])
    img = K.paper(h, w, PAPIER, seed + 99, grain=0.05, fibre=0.07, mottling=0.035)
    # vergeures du papier
    vg = (np.sin(np.arange(w, dtype=np.float32) / 3.2) * 0.5 + 0.5)[None, :] * 0.012
    img = img * (1 - vg[..., None])
    img = K.multiply(img, SIENNE, encrer(sienne, SIENNE, seed + 61))
    img = K.multiply(img, VERT, encrer(vert, VERT, seed + 62))
    img = K.multiply(img, NOIR, encrer(noir, NOIR, seed + 63, densite=0.97, grain=0.16))
    # foulage : le papier est un peu enfoncé sous les aplats (ombre douce au bord haut-gauche)
    fl = K.blur(noir, 3) - K.shift(K.blur(noir, 3), 2, 2)
    img = np.clip(img * (1 + fl[..., None] * 0.05), 0, 1)
    return img


def main():
    for scene in ['chute', 'indemne']:
        print(K.save(graver(scene), f'lino-{scene}.png', (1080, 1350)))
    frames = [graver('marche', ph, seed=11) for ph in ['0', '0.25', '0.5', '0.75']]
    print(K.save_anim(frames, 'lino-marche.webp', 8, (1080, 540)))
    print(K.save_anim(frames, 'lino-marche.gif', 8, (540, 270)))


if __name__ == '__main__':
    import sys as _s
    if len(_s.argv) > 1:
        print(K.save(graver(_s.argv[1]), f'lino-{_s.argv[1]}.png', (1080, 1350)))
    else:
        main()
