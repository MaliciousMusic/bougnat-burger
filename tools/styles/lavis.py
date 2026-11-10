# -*- coding: utf-8 -*-
"""Direction « Carnet de croquis, plume et lavis » : le bougnat croqué à la plume (encre sépia, trait qui
appuie et se reprend, qui « bout » d'une image à l'autre), mis en couleur à l'aquarelle sans suivre le trait
(lavis transparents, bords qui foncent en séchant, granulation, auréoles), sur la page crème d'un carnet ;
le paysage est esquissé plus vite, la peinture s'arrête avant le bord de la page.
Usage : python -E -P tools/styles/lavis.py [scene]"""
import os
import sys

import cv2
import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as K  # noqa: E402

PAGE = '#F3ECDC'
ENCRE = K.hexrgb('#3B2A22')


def lavis(m, couleur, seed, force=1.0, bord=0.6, gran=0.4, glisse=14):
    """un lavis : la zone (glissée par rapport au trait), couleur transparente, bord foncé, granulation.
    Renvoie (couverture, couleur effective) pour un mélange « multiply »."""
    h, w = m.shape
    mm = K.warp(m.astype(np.float32), glisse, 160, seed)
    mm = K.blur(mm, 2.0)
    n = K.fbm(h, w, 14, seed + 1, 3)
    mm = np.clip((mm + (n - 0.5) * 0.35 - 0.5) / 0.12 + 0.5, 0, 1)
    # le bord fonce en séchant : pigment poussé vers le contour
    inner = K.blur(mm, 7)
    edge = np.clip(mm - inner, 0, 1) * 2.2
    g = K.value_noise(h, w, 2.2, seed + 2, cv2.INTER_LINEAR)
    flux = K.fbm(h, w, 110, seed + 3, 3)
    dens = mm * (0.45 + 0.55 * flux) * force
    # réserves : le pinceau a sauté, le papier reste blanc par endroits
    res = K.fbm(h, w, 90, seed + 4, 3)
    dens = dens * np.clip((res - 0.1) / 0.1, 0, 1)
    # auréole : une goutte reposée a repoussé le pigment en cerne
    au = K.fbm(h, w, 70, seed + 5, 2)
    ring = np.exp(-((au - 0.7) / 0.012) ** 2) * mm * 0.12
    dens = dens * (1 + bord * edge) * (1 - gran * 0.5 + gran * g) + ring * force
    return np.clip(dens, 0, 1.2)


def glacis(img, dens, couleur):
    c = np.asarray(couleur, np.float32)
    # aquarelle : soustractive, on multiplie par la couleur, à proportion de la densité
    return img * (1 - dens[..., None] * (1 - c[None, None, :]))


def plume(e, seed, base=1.6, var=1.6, boil=0, casse=0.22):
    """une ligne de plume à partir d'un réseau de frontières (1 px) : épaisseur qui varie (pression),
    petites coupures, tremblé (boil : déplacement différent à chaque image)."""
    h, w = e.shape
    d = cv2.distanceTransform((1 - e).astype(np.uint8), cv2.DIST_L2, 5)
    r = base + var * K.fbm(h, w, 45, seed + 10 * boil, 2)
    ln = np.clip((r - d) / 0.9 + 0.5, 0, 1)
    gaps = K.value_noise(h, w, 30, seed + 7 + boil, cv2.INTER_LINEAR)
    ln = ln * np.clip((gaps - casse) / 0.08, 0, 1)
    ln = K.warp(ln, 3.0, 40, seed + 100 + boil * 17)
    return np.clip(ln, 0, 1)


def frontieres(lab, valid):
    e = K.edges_of_labels(lab, valid | True)
    sil = valid & ~cv2.erode(valid.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
    return (e & (valid | np.roll(valid, 1, 0) | np.roll(valid, 1, 1))) | sil


def page(scene, phase=None, seed=51, boil=0):
    L = K.scene_layers(scene, phase)
    h, w = L['ciel'].shape[:2]
    img = K.paper(h, w, PAGE, seed, grain=0.045, fibre=0.03, mottling=0.03)
    # la zone peinte s'arrête avant les bords de la page, irrégulièrement
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    marge = np.minimum(np.minimum(X, w - X), np.minimum(Y, h - Y))
    zone = np.clip((marge - 70 + (K.fbm(h, w, 90, seed + 1, 3) - 0.5) * 140) / 30, 0, 1)
    yy = Y / h
    # le ciel : mouillé sur mouillé, du gris-violet en haut vers l'abricot, avec une auréole
    ciel = np.ones((h, w), np.float32)
    d1 = lavis(ciel, None, seed + 2, 1.0, bord=0.0, gran=0.15, glisse=0) * np.clip(1 - yy / 0.55, 0, 1) ** 1.2
    img = glacis(img, d1 * zone * 0.75, K.hexrgb('#7C6E90'))
    d2 = lavis(ciel, None, seed + 3, 1.0, bord=0.0, gran=0.1, glisse=0) * np.clip((yy - 0.35) / 0.45, 0, 1)
    img = glacis(img, d2 * zone * 0.55, K.hexrgb('#F0A26E'))
    lum = L['ciel'][..., :3].mean(-1)
    sol = lum > np.median(lum, axis=1, keepdims=True) + 0.04
    if sol.sum() > 100:
        # le soleil : on a « repris » la couleur à l'éponge : une tache claire, un cerne jaune
        sm = K.blur(sol.astype(np.float32), 6)
        img = img * (1 - sm[..., None] * 0.6) + sm[..., None] * 0.6 * K.hexrgb(PAGE)
        img = glacis(img, lavis(sol, None, seed + 4, 0.55, bord=0.9, glisse=4) * zone, K.hexrgb('#F7D36E'))
    encre = np.zeros((h, w), np.float32)
    couleurs = {'lointain': '#A99BC0', 'puys': '#7E9C3E', 'plaine': '#B9CF78', 'premier': '#5D7A30', 'nuages': None}
    for i, n in enumerate(['lointain', 'puys', 'plaine', 'premier', 'nuages']):
        if n not in L:
            continue
        rgb, a = L[n][..., :3], L[n][..., 3]
        m = a > 0.5
        # chaque lavis s'arrête où commence le plan de devant (pas de boue de couleurs superposées)
        for devant in {'lointain': ['puys'], 'puys': ['plaine', 'premier'], 'plaine': ['premier']}.get(n, []):
            if devant in L:
                m = m & ~(K.blur((L[devant][..., 3] > 0.5).astype(np.float32), 3) > 0.7)
        if couleurs[n]:
            img = glacis(img, lavis(m, None, seed + 10 + i, 0.75, glisse=12) * zone, K.hexrgb(couleurs[n]))
        if n == 'puys':
            # un second glacis sur les versants à l'ombre, et des hachures rapides
            top = np.argmax(m, axis=0).astype(np.float32)
            pente = np.gradient(cv2.GaussianBlur(top.reshape(1, -1), (61, 1), 15).ravel())
            omb = m & (pente > 0.2)[None, :] & (Y < top[None, :] + 220)
            hach = (np.sin((X * 0.6 + Y) / 9.0) > 0.82) & omb & (Y < top[None, :] + 260)
            hach = hach & (K.value_noise(h, w, 40, seed + 31) > 0.45)
            encre = np.maximum(encre, K.warp(hach.astype(np.float32), 2, 30, seed + 32 + boil) * 0.7)
        if n == 'premier':
            lum2 = rgb.mean(-1)
            crat = m & (lum2 < 0.2)
            img = glacis(img, lavis(crat, None, seed + 33, 0.9, glisse=6), K.hexrgb('#4A3524'))
        if n in ('plaine', 'premier'):
            lum2 = rgb.mean(-1)
            med = np.median(lum2[m])
            haie = ((lum2 < med - 0.06) & m)
            sk = K.blur(haie.astype(np.float32), 1.0) > 0.5
            encre = np.maximum(encre, plume(K.edges_of_labels(sk.astype(np.int32), np.ones_like(sk)), seed + 40 + i, 1.0, 1.0, boil, 0.35) * 0.85)
        # le trait du paysage : seulement le haut des formes (crêtes, nuages), vite, cassé
        top_e = m & ~np.roll(m, 3, 0)
        if n == 'nuages':
            top_e = m & ~cv2.erode(m.astype(np.uint8), np.ones((3, 3), np.uint8)).astype(bool)
            img = glacis(img, lavis((rgb.mean(-1) < 0.86) & m, None, seed + 50, 0.5, glisse=8), K.hexrgb('#B9A3B4'))
        if n in ('puys', 'nuages'):
            encre = np.maximum(encre, plume(top_e, seed + 60 + i, 1.4, 1.4, boil, 0.3))
    if 'perso' in L:
        p = L['perso']
        rgb, a = p[..., :3], p[..., 3]
        idx, cols, noms = K.matieres(rgb, a)
        idx = K.mode_filter(idx, 5, len(cols) + 1)
        valid = idx >= 0
        nomA = np.array(noms + ['_'])[np.where(valid, idx, len(noms))]
        # réserve : le peintre a contourné le personnage en lavant le fond (le papier reste presque blanc dessous)
        res = K.warp(K.blur(valid.astype(np.float32), 2), 6, 120, seed + 290)
        res = np.clip((res - 0.35) * 3, 0, 1) * 0.92
        fond = K.paper(h, w, PAGE, seed, grain=0.045, fibre=0.03, mottling=0.03)
        img = K.over(img, fond, res)
        # les lavis du personnage : un par matière, plus clair et plus libre que le trait
        for j, (F, (lst, base, omb)) in enumerate(K.MATIERES.items()):
            z = nomA == F
            if z.sum() < 40 or F in ('oeil', 'ombresol', 'logobord'):
                continue
            c = K.hexrgb(base or lst[0])
            c = 1 - (1 - c) * 0.8
            img = glacis(img, lavis(z, None, seed + 100 + j, 1.0, glisse=14 if z.sum() > 3000 else 4), c)
            if omb is not None:
                Lb = cv2.cvtColor(K.hexrgb(base).reshape(1, 1, 3), cv2.COLOR_RGB2LAB)[0, 0, 0]
                dk = np.zeros(z.shape, bool)
                for i2, (nn, cc) in enumerate(zip(noms, cols)):
                    if nn == F and cv2.cvtColor(cc.reshape(1, 1, 3), cv2.COLOR_RGB2LAB)[0, 0, 0] < Lb - 5:
                        dk |= idx == i2
                if dk.sum() > 200:
                    img = glacis(img, lavis(dk, None, seed + 200 + j, 0.55, glisse=7), K.hexrgb(omb))
        # le trait : frontières entre matières et silhouette ; yeux, bouche : à l'encre pleine
        fam = np.array([list(K.MATIERES).index(n) for n in noms] + [-1])[np.where(valid, idx, len(noms))]
        e = frontieres(fam, valid)
        encre = np.maximum(encre, plume(e, seed + 300, 1.2, 3.0, boil, 0.2))
        plein = np.isin(nomA, ['oeil', 'bouche', 'sourcil', 'semelle'])
        plein = K.warp(K.blur(plein.astype(np.float32), 1), 2.0, 30, seed + 310 + boil)
        encre = np.maximum(encre, np.clip((plein - 0.4) * 3, 0, 1))
    # l'encre : sépia, un peu moins dense là où la plume s'épuise
    charge = 0.78 + 0.22 * K.fbm(h, w, 120, seed + 400, 2)
    img = img * (1 - (encre * charge)[..., None] * (1 - ENCRE[None, None, :]))
    return np.clip(img, 0, 1)


def main(only=None):
    for scene in (['chute', 'indemne'] if only is None else [only]):
        print(K.save(page(scene), f'lavis-{scene}.png', (1080, 1350)))
    if only is None:
        # 12 i/s en « deux par deux » : chaque pose tenue 2 images, le trait bout à chaque image
        frames = []
        for i, ph in enumerate(['0', '0.25', '0.5', '0.75']):
            for b in range(2):
                frames.append(page('marche', ph, seed=51, boil=2 * i + b))
        print(K.save_anim(frames, 'lavis-marche.webp', 12, (1080, 540)))
        print(K.save_anim(frames, 'lavis-marche.gif', 12, (540, 270)))


if __name__ == '__main__':
    main(sys.argv[1] if len(sys.argv) > 1 else None)
