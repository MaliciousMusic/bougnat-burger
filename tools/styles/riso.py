# -*- coding: utf-8 -*-
"""Direction « Risographie trois encres » : bleu fédéral, vert, orange sur papier bouffant crème.
Séparation en densités d'encre (modèle de densité optique), trames AM à angles différents, encre inégale,
repérage décalé (différent à chaque image de l'animation : chaque image est « imprimée »).
Usage : python -E -P tools/styles/riso.py"""
import os
import sys

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import common as K  # noqa: E402

PAPIER = '#F3EDE0'
ENCRES = {  # couleurs Riso réelles (nuancier RISO)
    'bleu': K.hexrgb('#3D5588'),    # Federal Blue
    'vert': K.hexrgb('#67B346'),    # Kelly Green
    'orange': K.hexrgb('#FF6C2F'),  # Orange
}
ORDRE = ['orange', 'vert', 'bleu']   # ordre de passage au tambour (le bleu, le plus couvrant, en dernier)
ANGLES = {'bleu': 15, 'vert': 75, 'orange': 45}
TRAME = 17.0                          # pas de trame en px (à 2160 px de large)


def separer(rgb):
    pap = K.hexrgb(PAPIER)
    od = lambda c: -np.log(np.clip(c, 1e-3, 1))
    M = np.stack([od(ENCRES[k]) for k in ORDRE], 1)  # 3 × 3
    Mi = np.linalg.inv(M)
    t = od(rgb / pap[None, None])
    d = t @ Mi.T
    # hors gamut : on redistribue le négatif (repli simple) et on borne
    d = np.clip(d, 0, 1.15)
    return {k: d[..., i] for i, k in enumerate(ORDRE)}


def trame(dens, angle, pas, seed, frame=0):
    h, w = dens.shape
    a = np.deg2rad(angle)
    Y, X = np.mgrid[0:h, 0:w].astype(np.float32)
    # la trame n'est pas parfaite : légère ondulation (le tambour, le papier)
    X = X + (K.fbm(h, w, 400, seed + 11, 2) - 0.5) * 3
    u = (X * np.cos(a) + Y * np.sin(a)) / pas
    v = (-X * np.sin(a) + Y * np.cos(a)) / pas
    spot = 0.5 - 0.25 * (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v))
    # l'encre ne se dépose pas pareil partout : manque d'encre en bandes verticales, grain
    bande = K.value_noise(h, w, 1, seed + 3)[0:1, :] if False else None
    starve = 0.92 + 0.08 * K.fbm(h, w, 500, seed + 5 + frame, 2)
    col = K.value_noise(1, w, 90, seed + 9 + frame)  # bandes du tambour
    starve *= (0.95 + 0.05 * col)
    dd = np.clip(dens * starve, 0, 1.2)
    cov = np.clip((dd - spot) / 0.12 + 0.5, 0, 1)
    # aplats : presque pleins, avec les petits trous typiques de la riso
    plein = np.clip((dd - 0.82) / 0.1, 0, 1)
    trous = (K.value_noise(h, w, 2.2, seed + 17 + frame) > 0.86).astype(np.float32) * 0.55
    voile = K.fbm(h, w, 60, seed + 23 + frame, 3)
    cov = np.maximum(cov, plein * (0.9 + 0.1 * voile))
    cov = cov * (1 - trous * plein) * (0.88 + 0.12 * voile)
    return K.blur(cov, 0.7)


def imprimer(rgb, seed=1, frame=0):
    h, w = rgb.shape[:2]
    out = K.paper(h, w, PAPIER, seed + 100, grain=0.03, fibre=0.06, mottling=0.02)
    seps = separer(rgb)
    rr = K.rng(seed * 31 + frame)
    for i, k in enumerate(ORDRE):
        cov = trame(seps[k], ANGLES[k], TRAME, seed + 40 * i, frame)
        dx, dy = rr.normal(0, 5), rr.normal(0, 5)
        if k == 'bleu':
            dx, dy = dx * 0.4, dy * 0.4
        cov = K.shift(cov, dx, dy, rr.normal(0, 0.12))
        out = K.multiply(out, ENCRES[k], np.clip(cov, 0, 1) * 0.97)
    return out


def source(scene, phase=None):
    """la scène recomposée pour la riso : ciel éclairci (le crépuscule en aplat de trame, pas une nuit boueuse),
    teintes ramenées à des paliers de trame, les traits sombres du personnage passés en bleu plein."""
    L = K.scene_layers(scene, phase)
    ciel = L['ciel'][..., :3]
    h, w = ciel.shape[:2]
    rgb = 1 - (1 - ciel) * 0.62
    for n in ['lointain', 'puys', 'plaine', 'premier', 'nuages', 'perso']:
        if n in L:
            rgb = K.over(rgb, L[n][..., :3], L[n][..., 3])
    seps = separer(rgb)
    # paliers de trame (0, 15, 35, 60, 100 %) hors du ciel : un imprimeur choisit ses teintes
    hors_ciel = np.zeros((h, w), np.float32)
    for n in ['lointain', 'puys', 'plaine', 'premier', 'nuages', 'perso']:
        if n in L:
            hors_ciel = np.maximum(hors_ciel, L[n][..., 3])
    paliers = np.array([0, 0.15, 0.35, 0.6, 1.0], np.float32)
    for k in seps:
        d = seps[k]
        q = paliers[np.abs(d[..., None] - paliers[None, None]).argmin(-1)]
        seps[k] = d * (1 - hors_ciel) + q * hors_ciel
    # le ciel, dessiné par l'imprimeur : bleu dégradé en haut, orange qui monte de l'horizon, le soleil en réserve
    yy = np.linspace(0, 1, h, dtype=np.float32)[:, None] * np.ones((1, w), np.float32)
    bleu = np.clip(1 - yy / 0.62, 0, 1) ** 1.3 * 0.85
    orange = np.clip((yy - 0.25) / 0.6, 0, 1) ** 1.2 * 0.55 + 0.06
    soleil = np.clip(L['ciel'][..., :3].mean(-1) - 0.86, 0, 1) > 0
    orange = np.where(soleil, 0.12, orange)
    ciel = 1 - hors_ciel
    seps['bleu'] = seps['bleu'] * hors_ciel + bleu * ciel
    seps['orange'] = seps['orange'] * hors_ciel + orange * ciel
    seps['vert'] = seps['vert'] * hors_ciel
    if 'perso' in L:
        p = L['perso']
        lum = (p[..., :3] @ np.array([0.3, 0.55, 0.15], np.float32))
        trait = np.clip((0.33 - lum) / 0.08, 0, 1) * p[..., 3]
        seps['bleu'] = np.maximum(seps['bleu'], trait * 1.1)
        seps['orange'] = np.maximum(seps['orange'], trait * 0.6)
    return seps


def imprimer_seps(seps, seed=1, frame=0):
    h, w = seps['bleu'].shape
    out = K.paper(h, w, PAPIER, seed + 100, grain=0.03, fibre=0.06, mottling=0.02)
    rr = K.rng(seed * 31 + frame)
    for i, k in enumerate(ORDRE):
        cov = trame(seps[k], ANGLES[k], TRAME, seed + 40 * i, frame)
        dx, dy = rr.normal(0, 5), rr.normal(0, 5)
        if k == 'bleu':
            dx, dy = dx * 0.4, dy * 0.4
        cov = K.shift(cov, dx, dy, rr.normal(0, 0.12))
        out = K.multiply(out, ENCRES[k], np.clip(cov, 0, 1) * 0.97)
    return out


def main():
    for scene, sd in [('chute', 3), ('indemne', 5)]:
        img = imprimer_seps(source(scene), seed=sd)
        print(K.save(img, f'riso-{scene}.png', (1080, 1350)))
    frames = [imprimer_seps(source('marche', ph), seed=7, frame=i) for i, ph in enumerate(['0', '0.25', '0.5', '0.75'])]
    print(K.save_anim(frames, 'riso-marche.webp', 8, (1080, 540)))
    print(K.save_anim(frames, 'riso-marche.gif', 8, (540, 270)))


if __name__ == '__main__':
    main()
