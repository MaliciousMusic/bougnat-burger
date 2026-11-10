# -*- coding: utf-8 -*-
"""Direction « Gouache & crachis » : l'affiche de voyage des années 1930 (Broders, PLM), celle de l'ouverture.
Grands aplats mats à la gouache, formes simplifiées, et le modelé au « crachis » : une pluie de points
projetée à travers un pochoir (bord net du côté du pochoir, dégradé de points de l'autre). Ciels en
crachis superposés, soleil en réserve, grain de la pierre lithographique, marge de papier.
Usage : python -E -P tools/styles/gouache.py [scene]"""
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as K  # noqa: E402

PAPIER = '#F1E6CE'
NUIT = K.hexrgb('#2B2236')
VIOLET = K.hexrgb('#6A4560')
ROSE = K.hexrgb('#D99A8C')
ABRICOT = K.hexrgb('#F2B27E')
OR = K.hexrgb('#F8DB9A')


def crachis_map(h, w, seed, densite=1.0, rmin=0.7, rmax=2.6):
    """carte de seuils : chaque goutte a un seuil ; couverture = carte < densité locale.
    Beaucoup de fines gouttes, quelques grosses (loi de puissance), comme une brosse à dents sur un tamis."""
    r = K.rng(seed)
    n = int(h * w / 9.0 * densite)
    xs = r.random(n) * w
    ys = r.random(n) * h
    u = r.random(n)
    rad = rmin + (rmax - rmin) * (u ** 3.2)
    th = r.random(n)
    order = np.argsort(-th)  # les seuils bas (qui apparaissent en premier) écrits en dernier
    m = np.full((h, w), 2.0, np.float32)
    S = 4
    for i in order:
        cv2.circle(m, (int(xs[i] * S), int(ys[i] * S)), max(1, int(rad[i] * S)), float(th[i]), -1, lineType=cv2.LINE_8, shift=2)
    return m


def crachis(cmap, dens):
    """couverture de points pour une densité 0..1 (au-delà de 0.92 : la couleur se fond en aplat)."""
    d = np.clip(dens, 0, 1)
    pts = (cmap < d * 1.02).astype(np.float32)
    plein = np.clip((d - 0.9) / 0.1, 0, 1)
    return np.maximum(pts, plein)


def familles(rgb, a, nk, seed, simpl=9):
    pal = K.kmeans_palette(rgb, a, nk, seed)
    idx = K.quantize(rgb, a, pal)
    idx = K.mode_filter(idx, simpl, len(pal) + 1)
    valid = idx >= 0
    lab_p = cv2.cvtColor(pal.reshape(-1, 1, 3).astype(np.float32), cv2.COLOR_RGB2LAB).reshape(-1, 3)
    # regroupe les teintes proches (une matière et ses ombres) : union-find sur ΔE (teinte surtout)
    n = len(pal)
    par = list(range(n))

    def f(i):
        while par[i] != i:
            par[i] = par[par[i]]
            i = par[i]
        return i
    for i in range(n):
        for j in range(i + 1, n):
            dl = abs(lab_p[i, 0] - lab_p[j, 0])
            dab = np.hypot(*(lab_p[i, 1:] - lab_p[j, 1:]))
            if dab < 11 and dl < 30:
                par[f(i)] = f(j)
    fam = np.array([f(i) for i in range(n)])
    return pal, lab_p, idx, valid, fam


def adoucir_labels(idx, valid, n, s=3.0):
    """bords de pochoir : chaque plage est lissée (flou + seuil), sans escaliers ni dentelles."""
    best = np.full(idx.shape, -1.0, np.float32)
    out = np.full(idx.shape, -1, np.int32)
    for v in range(n):
        m = (idx == v).astype(np.float32)
        if m.sum() == 0:
            continue
        b = K.blur(m, s)
        sel = b > best
        best = np.where(sel, b, best)
        out[sel] = v
    out[~valid] = -1
    return out


def peindre_calque(rgb, a, seed, nk, simpl, cm, eclairage=None):
    """le bougnat : chaque grande matière (table K.MATIERES) devient un aplat, modelé au crachis par son ombre
    propre, éclairée d'en haut à gauche (le couchant) : le pochoir est la matière elle-même, l'ombre gagne en
    s'éloignant du bord éclairé. Les petites matières (yeux, joues, coutures, logo) restent des aplats nets."""
    h, w = a.shape
    idx, cols, noms = K.matieres(rgb, a)
    idx = K.mode_filter(idx, simpl, len(cols) + 1)
    idx = adoucir_labels(idx, idx >= 0, len(cols), 1.6)
    valid = idx >= 0
    nom = np.array(noms + ['_'])[np.where(valid, idx, len(noms))]
    out = np.where(valid[..., None], cols[np.clip(idx, 0, None)], 0).astype(np.float32)
    for F, (lst, base, omb) in K.MATIERES.items():
        if base is None:
            continue
        zone = nom == F
        if zone.sum() < 1500:
            continue
        out[zone] = K.hexrgb(base)
        mb = cv2.morphologyEx(zone.astype(np.uint8), cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
        n, comp = cv2.connectedComponents(mb)
        for c in range(1, n):
            mc = (comp == c).astype(np.uint8)
            lit = mc & (1 - np.roll(np.roll(mc, 8, 1), 8, 0))
            d = cv2.distanceTransform((1 - lit).astype(np.uint8), cv2.DIST_L2, 5)
            ep = cv2.distanceTransform(mc, cv2.DIST_L2, 5).max()
            v = d / (ep * 1.7 + 1)
            dens = np.clip((v - 0.4) / 0.38, 0, 1) * (mc > 0) * zone
            out = K.over(out, K.hexrgb(omb), crachis(np.roll(cm, 97 * c + len(F) * 31, 1), dens))
    return out, valid.astype(np.float32)


def ombre_versant(m, cote=1, portee=160):
    """les versants opposés au soleil (à gauche) : densité qui croît en s'éloignant du bord éclairé."""
    h, w = m.shape
    mb = (m > 0.5).astype(np.uint8)
    lit = mb & (1 - np.roll(mb, 6 * cote, 1))
    d = cv2.distanceTransform((1 - lit).astype(np.uint8), cv2.DIST_L2, 5)
    top = np.argmax(mb > 0, axis=0)
    prof = np.clip((np.arange(h)[:, None] - top[None, :]) / 300.0, 0, 1)
    v = np.clip(d / portee, 0, 1) * (0.5 + 0.6 * prof)
    return np.clip((v - 0.25) / 0.45, 0, 1) * mb


def gouache_texture(img, m, seed):
    """la gouache : très légères traces de pinceau orientées, matité, un peu d'irrégularité de couche."""
    h, w = m.shape
    n = K.value_noise(h, w, 2, seed, cv2.INTER_LINEAR)
    k = np.zeros((1, 41), np.float32)
    k[0, :] = 1 / 41
    M = cv2.getRotationMatrix2D((20, 0), 18, 1)
    str_ = cv2.filter2D(n, -1, k)
    couche = K.fbm(h, w, 70, seed + 1, 3)
    v = 1 + (str_ - 0.5) * 0.09 + (couche - 0.5) * 0.05
    return np.clip(img * v[..., None], 0, 1)


def affiche(scene, phase=None, seed=21, cm=None, marge=True):
    L = K.scene_layers(scene, phase)
    h, w = L['ciel'].shape[:2]
    if cm is None:
        cm = crachis_map(h, w, seed)
    cm2 = crachis_map(h, w, seed + 1) if scene != 'marche' else np.roll(cm, 777, 0)
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32)
    # le ciel : quatre bandes d'aplat (abricot, rose, violet, nuit) aux bords ondulés, et seulement
    # entre deux bandes, un crachis serré qui fait la transition (le pochoir posé au bord de la bande)
    X = np.arange(w, dtype=np.float32)[None, :]
    img = np.ones((h, w, 3), np.float32) * ABRICOT
    for k, (coul, y0, cmk) in enumerate([(OR, 0.8, cm2), (ROSE, 0.6, cm), (VIOLET, 0.4, np.roll(cm2, 500, 1)), (NUIT, 0.17, np.roll(cm, 900, 0))]):
        bord = y0 + 0.012 * np.sin(X / 210.0 + k) + 0.008 * np.sin(X / 77.0 + 2 * k)
        if coul is OR:
            d = np.clip((yy - bord) / 0.09, 0, 1)
        else:
            d = np.clip((bord - yy) / 0.1, 0, 1)
        img = K.over(img, coul, crachis(cmk, d ** 0.8))
    # le soleil : une réserve nette, un halo de crachis doré
    lum = L['ciel'][..., :3].mean(-1)
    sol = (lum > np.median(lum, axis=1, keepdims=True) + 0.04)
    if sol.sum() > 100:
        ys, xs = np.nonzero(sol)
        cy, cx, R = ys.mean(), xs.mean(), np.sqrt(sol.sum() / np.pi)
        Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
        rr = np.sqrt((X - cx) ** 2 + (Y - cy) ** 2)
        img = K.over(img, OR, crachis(np.roll(cm, 333, 1), np.clip(1 - (rr - R) / (R * 2.5), 0, 1) * 0.9))
        img = K.over(img, K.hexrgb('#FFF1CF'), np.clip(R - rr + 0.5, 0, 1))
    teintes = {
        'lointain': (K.hexrgb('#A68DB0'), K.hexrgb('#7E6890')),
        'puys': (K.hexrgb('#6E8B2C'), K.hexrgb('#3E5418')),
        'plaine': (K.hexrgb('#A9C35F'), K.hexrgb('#6E8A35')),
        'premier': (K.hexrgb('#46601C'), K.hexrgb('#24330E')),
    }
    for i, n in enumerate(['lointain', 'puys', 'plaine', 'premier', 'nuages', 'perso']):
        if n not in L:
            continue
        rgb, a = L[n][..., :3], L[n][..., 3]
        if n in teintes:
            m = K.blur((a > 0.5).astype(np.float32), 2.0)
            m = np.clip((m - 0.5) * 6 + 0.5, 0, 1)
            base, ombre = teintes[n]
            lay = np.ones((h, w, 3), np.float32) * base
            if n in ('puys', 'lointain', 'premier'):
                lay = K.over(lay, ombre, crachis(np.roll(cm, 211 * i, 1), ombre_versant(m) * (1.3 if n == 'puys' else 0.8)))
                # lumière rasante sur les crêtes, côté soleil
                er = cv2.erode((m > 0.5).astype(np.uint8), np.ones((15, 15), np.uint8))
                bord = ((m > 0.5) & (er == 0)).astype(np.float32)
                cote = np.clip(np.roll((m > 0.5).astype(np.float32), 10, 1) - 0, 0, 1)
                lay = K.over(lay, OR * 0.5 + base * 0.5, crachis(np.roll(cm2, 99, 0), K.blur(bord, 10) * 1.4 * (1 - ombre_versant(m) * 2).clip(0, 1)))
            if n in ('plaine', 'premier'):
                # les haies : traits sombres de la source, peints au pinceau
                lum = rgb.mean(-1)
                med = np.median(lum[a > 0.5])
                haie = ((lum < med - 0.06) & (a > 0.5)).astype(np.float32)
                haie = K.blur(cv2.dilate(haie, np.ones((5, 5), np.uint8)), 1.5)
                lay = K.over(lay, ombre, np.clip(haie * 1.5, 0, 1))
                top = np.argmax(m > 0.5, axis=0)
                prof = np.clip((np.arange(h)[:, None] - top[None, :]) / 500.0, 0, 1).astype(np.float32)
                lay = K.over(lay, ombre, crachis(np.roll(cm, 4242, 1), np.clip((prof - 0.45) / 0.5, 0, 1) * 0.8))
            lay = gouache_texture(lay, m, seed + i)
            img = K.over(img, lay, m)
        elif n == 'nuages':
            m = K.blur((a > 0.5).astype(np.float32), 2.0)
            m = np.clip((m - 0.5) * 6 + 0.5, 0, 1)
            lay = np.ones((h, w, 3), np.float32) * K.hexrgb('#FBEFDD')
            sh = (rgb.mean(-1) < 0.86) & (a > 0.5)
            lay = K.over(lay, K.hexrgb('#D7AFAE'), crachis(np.roll(cm2, 55, 1), np.clip(K.blur(sh.astype(np.float32), 14) * 1.6, 0, 1)))
            img = K.over(img, lay, m)
        else:
            lay, v = peindre_calque(rgb, a, seed + 7, 22, 5, np.roll(cm, 123, 0))
            m = K.blur((a > 0.5).astype(np.float32), 1.0)
            m = np.clip((m - 0.5) * 4 + 0.5, 0, 1)
            lay = gouache_texture(lay, m, seed + 40)
            img = K.over(img, lay, m)
    # grain de la pierre lithographique et papier
    pap = K.paper(h, w, PAPIER, seed + 9, grain=0.0, fibre=0.03, mottling=0.0)
    grain = K.value_noise(h, w, 1.3, seed + 10, cv2.INTER_LINEAR)
    img = np.clip(img * (0.97 + 0.06 * grain[..., None]), 0, 1)
    if marge:
        b = int(w * 0.035)
        out = pap.copy()
        out[b:h - b, b:w - b] = img[b:h - b, b:w - b]
        img = out
    return img


def main(only=None):
    for scene in (['chute', 'indemne'] if only is None else [only]):
        print(K.save(affiche(scene), f'gouache-{scene}.png', (1080, 1350)))
    if only is None:
        cm = crachis_map(1080, 2160, 77)
        frames = [affiche('marche', ph, seed=31, cm=cm, marge=False) for ph in ['0', '0.25', '0.5', '0.75']]
        print(K.save_anim(frames, 'gouache-marche.webp', 8, (1080, 540)))
        print(K.save_anim(frames, 'gouache-marche.gif', 8, (540, 270)))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
