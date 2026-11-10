# -*- coding: utf-8 -*-
"""Direction « Papier découpé » : des papiers de couleur (teintes façon Canson Mi-Teintes) découpés aux ciseaux
pour le bougnat, déchirés à la main pour le paysage (le cœur blanc du papier apparaît au bord), posés en
étages sous une lumière de banc-titre : chaque pièce porte son ombre sur ce qu'elle recouvre. Les haies sont
des traits de crayon gras. Animation en stop-motion à 12 i/s (pièces rigides articulées).
Usage : python -E -P tools/styles/papier.py [scene]"""
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as K  # noqa: E402

FOND = '#2A2026'
# les papiers du ciel, de l'horizon vers le haut
CIEL = ['#F3BC86', '#E59C86', '#B9849A', '#6B4C68', '#33283F']
PAYS = {'lointain': '#A896B9', 'puys': '#5E7D2E', 'plaine': '#AFC86A', 'premier': '#41592A', 'nuages': '#F6EEDF'}
SOLEIL = '#FBE3A6'


def bord_coupe(m, seed, amp=0.18):
    """coupé aux ciseaux : bord net, à peine facetté (des petits coups de ciseaux)."""
    h, w = m.shape
    n = (K.fbm(h, w, 38, seed, 2) - 0.5) * amp
    c = K.blur(m.astype(np.float32), 1.4) + n
    return np.clip((c - 0.5) / 0.06 + 0.5, 0, 1)


def bord_dechire(m, seed, amp=0.9):
    """déchiré : bord irrégulier à deux échelles, et une frange blanche fibreuse (le cœur du papier)."""
    h, w = m.shape
    n = (K.fbm(h, w, 22, seed, 4) - 0.5) * amp + (K.value_noise(h, w, 3, seed + 1) - 0.5) * 0.35
    b = K.blur(m.astype(np.float32), 3.0)
    piece = np.clip((b + n * 0.55 - 0.5) / 0.05 + 0.5, 0, 1)
    # la frange : un peu plus large que la pièce, plus irrégulière, blanche et fibreuse
    n2 = (K.fbm(h, w, 9, seed + 5, 3) - 0.5)
    frange = np.clip((b + n * 0.55 + 0.11 + n2 * 0.18 - 0.5) / 0.05 + 0.5, 0, 1)
    fib = np.roll(_base(h, w)[1], seed * 37 % w, 1)
    frange = np.clip(frange - piece, 0, 1) * (0.75 + 0.5 * fib)
    return piece, np.clip(frange, 0, 1)


_CACHE = {}


def _base(h, w):
    """une seule feuille de grain (marbrure, grain fin, fibres) calculée une fois, décalée pour chaque papier."""
    if (h, w) not in _CACHE:
        g = K.paper(h, w, '#FFFFFF', 5, grain=0.05, fibre=0.045, mottling=0.035)[..., 0]
        hx = K.value_noise(h, w, 3.0, 8, cv2.INTER_LINEAR)
        fib = K.fibres(h, w, 9, n=int(h * w / 900), length=(4, 16), alpha=1.0)
        _CACHE[(h, w)] = (g * (0.985 + 0.03 * hx), np.clip(fib * 3, 0, 1))
    return _CACHE[(h, w)]


def texture(h, w, couleur, seed, grain=0.05):
    """un papier teinté dans la masse : grain fin, fibres, légère marbrure (la feuille commune, décalée)."""
    g = _base(h, w)[0]
    r = K.rng(seed)
    g = np.roll(np.roll(g, int(r.integers(0, h)), 0), int(r.integers(0, w)), 1)
    return np.clip(K.hexrgb(couleur)[None, None, :] * g[..., None], 0, 1)


class Banc:
    """le banc-titre : on pose les pièces une à une, chacune projette son ombre sur ce qui est dessous."""

    def __init__(self, h, w, seed):
        self.h, self.w, self.seed = h, w, seed
        self.img = texture(h, w, FOND, seed)
        self.n = 0

    def poser(self, piece, couleur, ombre=(6, 8, 7, 0.38), frange=None, tex=None):
        self.n += 1
        dx, dy, s, op = ombre
        if op > 0:
            sh = K.blur(K.shift(piece, dx, dy), s) * op
            self.img = self.img * (1 - sh[..., None])
        if frange is not None:
            self.img = K.over(self.img, texture(self.h, self.w, '#FBF6EC', self.seed + 900 + self.n, 0.08), frange)
        t = tex if tex is not None else texture(self.h, self.w, couleur, self.seed + self.n * 13)
        # l'épaisseur du papier accroche la lumière en haut à gauche
        hl = np.clip(piece - K.shift(piece, 2, 2), 0, 1) * 0.10
        self.img = K.over(self.img, t, piece)
        self.img = np.clip(self.img + hl[..., None], 0, 1)


def crayon(m, seed):
    """trait de crayon gras : couvrance irrégulière, accroche le grain du papier."""
    h, w = m.shape
    g = K.value_noise(h, w, 1.5, seed, cv2.INTER_LINEAR)
    return np.clip(m * (g > 0.35) * 0.9, 0, 1)


def composer(scene, phase=None, seed=41):
    L = K.scene_layers(scene, phase)
    h, w = L['ciel'].shape[:2]
    B = Banc(h, w, seed)
    X = np.arange(w, dtype=np.float32)[None, :]
    yy = np.arange(h, dtype=np.float32)[:, None]
    # le ciel : bandes de papier déchiré, de la plus haute (posée en premier) à l'horizon
    hauts = [0.86, 0.66, 0.48, 0.3, 0.0] if scene != 'marche' else [0.9, 0.72, 0.52, 0.32, 0.0]
    for k, (coul, y0) in enumerate(zip(reversed(CIEL), [0.0, 0.3, 0.48, 0.66, 0.86] if scene != 'marche' else [0.0, 0.32, 0.52, 0.72, 0.9])):
        bord = (y0 * h + 18 * np.sin(X / 170.0 + k * 1.7) + 9 * np.sin(X / 63.0 + k)) if k > 0 else np.full((1, w), -50.0, np.float32)
        m = (yy >= bord).astype(np.float32) * np.ones((h, w), np.float32)
        if k == 0:
            B.poser(m, coul, ombre=(0, 0, 1, 0))
        else:
            p, fr = bord_dechire(m, seed + 10 * k)
            B.poser(p, coul, ombre=(0, -5, 6, 0.3), frange=fr)
    # le soleil : un disque découpé
    lum = L['ciel'][..., :3].mean(-1)
    sol = lum > np.median(lum, axis=1, keepdims=True) + 0.04
    if sol.sum() > 100:
        B.poser(bord_coupe(sol, seed + 3), SOLEIL, ombre=(4, 6, 5, 0.3))
    for n in ['lointain', 'puys', 'plaine', 'premier', 'nuages']:
        if n not in L:
            continue
        rgb, a = L[n][..., :3], L[n][..., 3]
        if n == 'premier':
            # le premier plan a deux papiers : le pré sombre et le cratère (papier presque noir)
            lum = rgb.mean(-1)
            crat = (a > 0.5) & (lum < 0.2)
            levre = (a > 0.5) & (lum >= 0.2) & (rgb[..., 0] > rgb[..., 1])
            pre = (a > 0.5) & ~crat & ~levre
            p, fr = bord_dechire(pre | crat | levre, seed + 61)
            B.poser(p, PAYS['premier'], ombre=(5, -8, 9, 0.4), frange=fr)
            B.poser(bord_coupe(levre, seed + 62), '#7A5A34', ombre=(3, 4, 4, 0.35))
            B.poser(bord_coupe(crat, seed + 63), '#1F1712', ombre=(0, 0, 1, 0))
            continue
        m = a > 0.5
        if n == 'nuages':
            # chaque nuage, une pièce
            cnt, comp = cv2.connectedComponents(m.astype(np.uint8))
            for c in range(1, cnt):
                p, fr = bord_dechire(comp == c, seed + 70 + c, amp=0.7)
                B.poser(p, PAYS['nuages'], ombre=(8, 12, 10, 0.32), frange=fr * 0.5)
            continue
        p, fr = bord_dechire(m, seed + hash(n) % 97)
        B.poser(p, PAYS[n], ombre=(4, -9, 10, 0.42), frange=fr)
        if n == 'puys':
            # les versants à l'ombre : une deuxième feuille, déchirée en biais
            # les versants tournés à l'est (dos au couchant) : là où la crête descend vers la droite
            top = np.argmax(m, axis=0).astype(np.float32)
            pente = np.gradient(cv2.GaussianBlur(top.reshape(1, -1), (61, 1), 15).ravel())
            cols = (pente > 0.25)[None, :] & (np.arange(h)[:, None] > top[None, :] + 25)
            ombre = m & cols
            p2, fr2 = bord_dechire(ombre, seed + 44, amp=0.7)
            B.poser(p2 * p, '#46632A', ombre=(-3, 2, 4, 0.25), frange=fr2 * 0.4 * p)
        if n in ('plaine',):
            lum = rgb.mean(-1)
            med = np.median(lum[m])
            haie = ((lum < med - 0.06) & m).astype(np.float32)
            B.img = K.multiply(B.img, K.hexrgb('#4E6B26'), crayon(cv2.dilate(haie, np.ones((3, 3), np.uint8)), seed + 5))
    if 'perso' in L:
        poser_perso(B, L['perso'], seed + 200)
    img = B.img
    # la lumière du banc-titre : un peu plus vive au centre, vignettage doux
    Y, Xg = np.mgrid[0:h, 0:w].astype(np.float32)
    v = 1 - 0.18 * (((Xg - w * 0.45) / w) ** 2 + ((Y - h * 0.4) / h) ** 2) * 2
    return np.clip(img * v[..., None], 0, 1)


def poser_perso(B, p, seed):
    rgb, a = p[..., :3], p[..., 3]
    idx, cols, noms = K.matieres(rgb, a)
    idx = K.mode_filter(idx, 5, len(cols) + 1)
    nomA = np.array(noms + ['_'])[np.where(idx >= 0, idx, len(noms))]
    sil = a > 0.5
    # la silhouette entière, en papier de fond (les pièces se chevauchent : aucun jour entre elles)
    ordre = []
    for F, (lst, base, omb) in K.MATIERES.items():
        z = nomA == F
        if z.sum() < 30:
            continue
        ordre.append((z.sum(), F, z))
    ordre.sort(key=lambda t: -t[0])
    # ombre portée de tout le personnage (il est surélevé : posé sur une cale)
    sh = K.blur(K.shift(sil.astype(np.float32), 14, 18), 12) * 0.45
    B.img = B.img * (1 - sh[..., None])
    deja = np.zeros(sil.shape, bool)
    for aire, F, z in ordre:
        lst, base, omb = K.MATIERES[F]
        couleur = base or lst[0]
        if F == 'ombresol':
            continue
        # chaque pièce déborde un peu sous les pièces déjà posées au-dessus d'elle ? non : sous les suivantes
        zz = cv2.dilate(z.astype(np.uint8), np.ones((5, 5), np.uint8)).astype(bool) & sil & ~deja
        zz |= z
        petite = aire < 2500
        piece = bord_coupe(zz, seed + len(F) * 7 + aire % 13, amp=0.12 if petite else 0.2)
        B.poser(piece, couleur, ombre=(3, 5, 3.5, 0.45 if not petite else 0.3))
        deja |= z
        if omb is not None:
            # l'ombre de la matière : une seconde pièce de papier plus sombre, découpée et posée dessus
            sombres = [i for i, (n, c) in enumerate(zip(noms, cols)) if n == F]
            Lb = cv2.cvtColor(K.hexrgb(base).reshape(1, 1, 3), cv2.COLOR_RGB2LAB)[0, 0, 0]
            dk = np.zeros(sil.shape, bool)
            for i in sombres:
                Li = cv2.cvtColor(cols[i].reshape(1, 1, 3), cv2.COLOR_RGB2LAB)[0, 0, 0]
                if Li < Lb - 5:
                    dk |= idx == i
            dk = cv2.morphologyEx(dk.astype(np.uint8), cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)).astype(bool)
            if dk.sum() > 200:
                B.poser(bord_coupe(dk, seed + aire % 31, amp=0.16) * piece, omb, ombre=(1.5, 2, 1.6, 0.3))
    # les yeux et la bouche : deux points de papier noir, un trait de crayon pour la couture
    for F in ('oeil', 'bouche'):
        z = nomA == F
        if z.sum():
            B.poser(bord_coupe(z, seed + 5, 0.08), '#1E1714', ombre=(1, 1.5, 1, 0.3))


def main(only=None):
    for scene in (['chute', 'indemne'] if only is None else [only]):
        print(K.save(composer(scene), f'papier-{scene}.png', (1080, 1350)))
    if only is None:
        frames = [composer('marche', ph, seed=41) for ph in ['0', '0.25', '0.5', '0.75']]
        print(K.save_anim(frames, 'papier-marche.webp', 6, (1080, 540)))
        print(K.save_anim(frames, 'papier-marche.gif', 6, (540, 270)))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
