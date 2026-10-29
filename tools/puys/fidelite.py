# -*- coding: utf-8 -*-
"""La chaîne de la carte de fidélité : les cinq puys à cadeau, du nord au sud, peints comme l'ouverture.

Les puys : la Louchadière (cône boisé égueulé), Chopine (dôme de lave, sommet nu), Côme (grand cône boisé),
Pariou (cône d'herbe et son cratère), le puy de Dôme (son profil relevé sur photo, tools/puys/puy-de-dome.json).
Relief exagéré (× 3 environ en hauteur), comme sur les tables d'orientation ; abscisses à peu près
proportionnelles aux points des cadeaux (1, 3, 6, 9, 12).

Même chaîne que l'ouverture (paint.py) :
  1. maquette : python tools/puys/fidelite.py maquette     → _gen/fid/base.svg, base.png (2048 × 384)
  2. peinture : python tools/puys/sdxl.py --init tools/puys/_gen/fid/base.png --size 2048x384 --preset chaine
                --lot fid --strengths .4,.5 --seeds 1,2 (la peinture retenue : tools/puys/source/peinture-chaine.png)
  3. calques  : python tools/puys/fidelite.py peindre      → assets/img/puys/chaine.svg (viewBox 1130 × 212)
                et la crête dans js/bb-fidelite.js (le bougnat marche dessus ; les noms et cadeaux se posent aux sommets)."""
import json
import os
import re
import subprocess
import sys

import numpy as np
import cv2

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import scene as SC  # noqa: E402
import motifs as M  # noqa: E402

ROOT = SC.ROOT
GEN = os.path.join(HERE, '_gen', 'fid')
SRC = os.path.join(HERE, 'source', 'peinture-chaine.png')
OUT_SVG = os.path.join(ROOT, 'assets', 'img', 'puys', 'chaine.svg')
JS = os.path.join(ROOT, 'js', 'bb-fidelite.js')
W, H = 1130, 212                     # la bande (unités) ; peinte en 2048 × 384
PW, PH = 2048, 384
K = PW / W                           # pixels par unité
SOL = 194.0                          # le plateau des Dômes, au pied des puys
X0 = 36.0                            # le départ du sentier


def haut(alt):
    """Altitude (m) → hauteur dessinée ; au-dessus de 1 300 m on tasse un peu (le Dôme tient sous les noms)."""
    return (min(alt, 1300) - 920) * 0.3 + max(0, alt - 1300) * 0.19


# ---------------------------------------------------------------- les cinq puys
PUYS = [
    dict(id='louchadiere', nom='Puy de la Louchadière', alt=1200, x=120.0, w=98.0, palier=0, foret=0.92),
    dict(id='chopine', nom='Puy Chopine', alt=1181, x=310.0, w=62.0, palier=1, foret=0.55),
    dict(id='come', nom='Puy de Côme', alt=1253, x=540.0, w=118.0, palier=2, foret=0.97),
    dict(id='pariou', nom='Puy de Pariou', alt=1209, x=768.0, w=92.0, palier=3, foret=0.0),
    dict(id='dome', nom='Puy de Dôme', alt=1465, x=1015.0, w=170.0, palier=4, foret=0.32),
]
for p in PUYS:
    p['h'] = haut(p['alt'])
DOME_SX = 0.7                       # le relevé du Dôme : × 0,45 en largeur, à la hauteur voulue


def plateau(x):
    x = np.asarray(x, np.float64)
    return 9 + 3 * np.sin(x * 0.011) + 2 * np.sin(x * 0.027 + 1.3) + 1.2 * np.sin(x * 0.06 + 0.4)


def forme(p, x):
    """Hauteur (au-dessus de SOL) du puy p en x."""
    x = np.asarray(x, np.float64)
    if p['id'] == 'dome':
        py = SC.dome_py(SC.SUMMIT_PX + (x - p['x']) / DOME_SX)
        sy = p['h'] / (SC.dome_py(np.array([SC.SUMMIT_PX + 0.0]))[0] - SC.dome_py(np.array([0.0]))[0]) * -1
        h = p['h'] - (py - SC.SUMMIT_PY) * sy
        # (le relevé est un peu anguleux à cette échelle : on l'arrondit, sommet compris)
        h = np.convolve(np.pad(h, 40, mode='edge'), np.ones(81) / 81, mode='same')[40:-40] if h.size > 120 else h
        return np.where(np.abs(x - p['x']) < 200, np.clip(h, 0, None), 0)
    u = (x - p['x']) / p['w']
    a = np.abs(u)
    # le pied s'évase (flancs concaves), l'épaule s'arrondit
    def cone(top, pied=1.55):
        lin = np.clip(1 - (a - top) / (1 - top), 0, 1)
        t = np.where(a <= top, 1.0, lin ** pied)
        return t - 0.06 * np.exp(-((a - top) / 0.07) ** 2)
    if p['id'] == 'chopine':           # dôme de lave : une cloche raide au sommet de trachyte, le pied qui s'étale
        t = np.clip(1 - a ** 1.7, 0, None) ** 1.7
        t = t + 0.04 * np.exp(-((u + 0.06) / 0.08) ** 2)
    elif p['id'] == 'come':            # grand cône à sommet large et ses deux cratères emboîtés
        t = cone(0.2, 1.45)
        t = t - 0.035 * np.exp(-((u + 0.06) / 0.06) ** 2) - 0.025 * np.exp(-((u - 0.1) / 0.05) ** 2)
    else:                              # cônes de scories : rebord du cratère, pied évasé
        top = 0.17 if p['id'] == 'pariou' else 0.15
        t = cone(top)
        crat = 0.085 if p['id'] == 'pariou' else 0.05
        t = t - crat * np.clip(1 - (a / top) ** 2, 0, 1)
        if p['id'] == 'louchadiere':   # égueulé : le rebord ouest est plus bas, le cratère s'ouvre de ce côté
            t = t - 0.07 * np.exp(-(((u + top * 0.6) / 0.12) ** 2))
    base = plateau(p['x'])
    return np.where(a < 1, base + (p['h'] - base) * np.clip(t, 0, None), 0)


def crete_h(x):
    x = np.asarray(x, np.float64)
    h = plateau(x)
    for p in PUYS:
        h = np.maximum(h, forme(p, x))
    return h


def crete_y(x):
    return SOL - crete_h(x)


def domine(p, x):
    return forme(p, x) >= crete_h(x) - 0.01


def sommet(p):
    xs = np.linspace(p['x'] - p['w'] * 0.4, p['x'] + p['w'] * 0.4, 400)
    if p['id'] == 'dome':
        return float(p['x']), float(crete_y(np.array([p['x']]))[0])
    i = int(np.argmin(crete_y(xs)))
    return float(xs[i]), float(crete_y(xs)[i])


def foret_y(p, x):
    """La lisière haute des bois sur un puy (sous la crête), festonnée."""
    x = np.asarray(x, np.float64)
    base = plateau(p['x'])
    lim = SOL - (base + (p['h'] - base) * p['foret'])
    y = np.maximum(lim + 3 * np.sin(x / 6.1 + p['x']) + 2 * np.sin(x / 2.7), crete_y(x) + 1.5)
    return y


def front_y(x):
    x = np.asarray(x, np.float64)
    return SOL + 7 + 2.4 * np.sin(x / 70 + 0.6) + 1.2 * np.sin(x / 23)


def far_y(x):
    """Au loin : les monts Dore, une longue crête bleu violacé, et une ligne de collines plus proche."""
    x = np.asarray(x, np.float64)
    return SOL - 26 - 14 * (0.5 + 0.5 * np.sin(x * 0.007 + 2.2)) * (0.6 + 0.4 * np.sin(x * 0.019 + 0.4))


def mid_y(x):
    x = np.asarray(x, np.float64)
    return SOL - 12 - 8 * (0.5 + 0.5 * np.sin(x * 0.017 + 0.4)) * (0.7 + 0.3 * np.sin(x * 0.05 + 1.0))


# ---------------------------------------------------------------- utilitaires
def line(fn, x0=-10, x1=W + 10, step=1.0, eps=0.04):
    xs = np.arange(x0, x1 + step / 2, step)
    return M.rdp(np.column_stack([xs, fn(xs)]), eps)


def below(fn, bottom=H + 4, x0=-10, x1=W + 10, step=1.0, eps=0.04):
    return M.polyline(line(fn, x0, x1, step, eps), prec=2) + f'V{bottom}H{x0}Z'


def puy_path(p, fn_top=None, fn_bot=None):
    """Le puy p là où il domine : de sa crête (ou fn_top) jusqu'au plateau (ou fn_bot)."""
    xs = np.arange(p['x'] - p['w'] * 1.6, p['x'] + p['w'] * 1.6, 0.5)
    xs = xs[domine(p, xs) & (forme(p, xs) > plateau(xs) + 0.3)]
    if not len(xs):
        return ''
    top = (fn_top or crete_y)(xs)
    bot = (fn_bot(xs) if fn_bot else SOL - plateau(xs) + 3)
    top = np.minimum(top, bot)
    pts = np.vstack([np.column_stack([xs, top]), np.column_stack([xs[::-1], bot[::-1]])])
    return M.polyline(M.rdp_closed(pts, 0.05), closed=True, prec=2)


# ---------------------------------------------------------------- 1. la maquette (aplats et dégradés)
def maquette():
    os.makedirs(GEN, exist_ok=True)
    rng = np.random.default_rng(11)
    soleil = (1090.0, 128.0)
    d = []
    defs = [
        '<linearGradient id="ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C2238"/><stop offset=".34" stop-color="#5E3F55"/>'
        '<stop offset=".62" stop-color="#C98F93"/><stop offset=".8" stop-color="#F2B48C"/><stop offset=".95" stop-color="#F9DE9E"/></linearGradient>',
        f'<radialGradient id="lueur" cx="{soleil[0]}" cy="{soleil[1]}" r="420" gradientUnits="userSpaceOnUse">'
        '<stop offset="0" stop-color="#FFE9B8" stop-opacity=".95"/><stop offset=".3" stop-color="#F9C98E" stop-opacity=".55"/>'
        '<stop offset="1" stop-color="#F2B48C" stop-opacity="0"/></radialGradient>',
        '<linearGradient id="loin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#A79CB8"/><stop offset="1" stop-color="#C9A9AE"/></linearGradient>',
        '<linearGradient id="milieu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7F8577"/><stop offset="1" stop-color="#9C9A80"/></linearGradient>',
        '<linearGradient id="pres" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8F9C58"/><stop offset="1" stop-color="#6A7634"/></linearGradient>',
        '<linearGradient id="devant" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3A4419"/><stop offset="1" stop-color="#1E240E"/></linearGradient>',
    ]
    d.append(f'<rect width="{W}" height="{H}" fill="url(#ciel)"/><rect width="{W}" height="{H}" fill="url(#lueur)"/>')
    d.append(f'<path d="{below(far_y)}" fill="url(#loin)" opacity=".9"/>')
    d.append(f'<path d="{below(mid_y)}" fill="url(#milieu)" opacity=".85"/>')
    # le plateau : des prés, des haies, quelques bosquets
    d.append(f'<path d="{below(lambda x: SOL - plateau(x))}" fill="url(#pres)"/>')
    for k in range(5):
        y0 = lambda x, k=k: SOL - plateau(x) + 2 + k * 2.6 + 0.6 * np.sin(np.asarray(x) / (11 + 3 * k) + k)
        d.append(f'<path d="{M.polyline(line(y0), prec=2)}" fill="none" stroke="#4F5A22" stroke-width=".7" opacity=".55"/>')
    for p in PUYS:
        lit = '#C4C46E' if p['id'] != 'dome' else '#D2C87A'
        gid = 'g-' + p['id']
        defs.append(f'<linearGradient id="{gid}" gradientUnits="userSpaceOnUse" x1="{p["x"] - p["w"]}" y1="0" x2="{p["x"] + p["w"]}" y2="0">'
                    f'<stop offset="0" stop-color="#2F3815"/><stop offset=".45" stop-color="#55612A"/><stop offset=".62" stop-color="#7C8A3A"/>'
                    f'<stop offset=".85" stop-color="{lit}"/><stop offset="1" stop-color="#E9D493"/></linearGradient>')
        d.append(f'<path d="{puy_path(p)}" fill="url(#{gid})"/>')
        if p['id'] == 'pariou':      # l'herbe rase, le rebord du cratère
            sx, sy = sommet(p)
            d.append(f'<ellipse cx="{p["x"]:.1f}" cy="{sy + 3:.1f}" rx="{p["w"] * 0.19:.1f}" ry="2.2" fill="#3E4A1B" opacity=".75"/>')
            d.append(f'<path d="M{p["x"] - p["w"] * 0.2:.1f} {sy + 2:.1f}Q{p["x"]:.1f} {sy - 1.2:.1f} {p["x"] + p["w"] * 0.2:.1f} {sy + 2:.1f}" fill="none" stroke="#E9D493" stroke-width=".9" opacity=".7"/>')
        if p['foret']:
            fid = 'f-' + p['id']
            defs.append(f'<linearGradient id="{fid}" gradientUnits="userSpaceOnUse" x1="{p["x"] - p["w"]}" y1="0" x2="{p["x"] + p["w"]}" y2="0">'
                        '<stop offset="0" stop-color="#1F2A10"/><stop offset=".55" stop-color="#2F3D17"/><stop offset="1" stop-color="#55662A"/></linearGradient>')
            d.append(f'<path d="{puy_path(p, fn_top=lambda xs, p=p: foret_y(p, xs))}" fill="url(#{fid})"/>')
            # les houppiers : éclairés à droite (le couchant), ombrés à gauche
            xs = np.arange(p['x'] - p['w'], p['x'] + p['w'], 3.2)
            for x in xs:
                if not domine(p, np.array([x]))[0]:
                    continue
                y0 = float(foret_y(p, np.array([x]))[0])
                y1 = SOL - float(plateau(np.array([x]))[0])
                for y in np.arange(y0 + 1.5, y1, 4.2):
                    r = 1.8 + rng.random() * 1.4
                    cx = x + (rng.random() - 0.5) * 2.4
                    side = (cx - p['x']) / p['w']
                    lumi = np.clip(0.35 + 0.5 * side + 0.15 * rng.random(), 0, 1)
                    col = '#{:02X}{:02X}{:02X}'.format(int(36 + 70 * lumi), int(48 + 74 * lumi), int(20 + 26 * lumi))
                    d.append(f'<circle cx="{cx:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{col}"/>')
        if p['id'] == 'dome':        # la voie du Panoramique : elle sort des bois à gauche et traverse la face en montant
            t = np.linspace(0, 1, 50)
            sx, sy = sommet(p)
            P0, P1, P2, P3 = np.array([p['x'] - 92, SOL - 44.0]), np.array([p['x'] - 40, SOL - 54.0]), np.array([p['x'] + 20, sy + 46]), np.array([p['x'] + 58, sy + 26])
            pts = ((1 - t) ** 3)[:, None] * P0 + (3 * (1 - t) ** 2 * t)[:, None] * P1 + (3 * (1 - t) * t ** 2)[:, None] * P2 + (t ** 3)[:, None] * P3
            pts[:, 1] = np.maximum(pts[:, 1], crete_y(pts[:, 0]) + 4)
            d.append(f'<path d="{M.polyline(pts, prec=1)}" fill="none" stroke="#EADBB4" stroke-width="1.1" opacity=".75" stroke-linecap="round"/>')
    d.append(f'<path d="{M.polyline(line(crete_y, step=0.5), prec=2)}" fill="none" stroke="#F3DDA0" stroke-width=".8" opacity=".45"/>')
    d.append(f'<path d="{below(front_y)}" fill="url(#devant)"/>')
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{PW}" height="{PH}" preserveAspectRatio="none">'
           f'<defs>{"".join(defs)}</defs>{"".join(d)}</svg>')
    p_svg = os.path.join(GEN, 'base.svg')
    open(p_svg, 'w', encoding='utf-8').write(svg)
    subprocess.run(['node', os.path.join(HERE, 'raster.mjs'), p_svg, os.path.join(GEN, 'base.png'), str(PW), str(PH)], check=True)
    print('maquette :', os.path.join(GEN, 'base.png'))


# ---------------------------------------------------------------- 2. la peinture, sans GPU : le grain des peintures de l'ouverture
FORET_SRC = os.path.join(HERE, 'source', 'peinture-foret.jpg')
COMPO = os.path.join(GEN, 'composite.png')


def colonnes(fn):
    """Une fonction y(x) (unités) → y en pixels pour chaque colonne de la peinture."""
    xs = (np.arange(PW) + 0.5) / K
    return fn(xs) * K


def grain(box, scale, out_w, out_h, sigma=6.0, force=1.0, patch=64, seed=1, sy=1.0):
    """Le grain d'une zone de peinture (houppiers, haies…) : sa clarté rapportée à sa moyenne locale, mise à
    l'échelle (sy : tassé en hauteur), puis semée en pièces prises au hasard qui se chevauchent sous une fenêtre douce
    (ni répétition ni couture visibles). Multiplie la maquette sans changer ses couleurs ni sa lumière."""
    src = cv2.imread(FORET_SRC, cv2.IMREAD_COLOR).astype(np.float32)
    x0, y0, x1, y1 = box
    crop = src[y0:y1, x0:x1]
    crop = cv2.resize(crop, (max(8, int((x1 - x0) * scale)), max(8, int((y1 - y0) * scale * sy))), interpolation=cv2.INTER_AREA)
    L = cv2.cvtColor(np.clip(crop, 0, 255).astype(np.uint8), cv2.COLOR_BGR2LAB)[..., 0].astype(np.float32) + 4
    d = L / cv2.GaussianBlur(L, (0, 0), sigma)
    d = np.clip(1 + (d - 1) * force, 0.45, 1.6)
    ph, pw = min(patch, d.shape[0]), min(patch, d.shape[1])
    win = np.outer(np.hanning(ph + 2)[1:-1], np.hanning(pw + 2)[1:-1]).astype(np.float32) + 1e-4
    acc = np.zeros((out_h + 2 * ph, out_w + 2 * pw), np.float32)
    wsum = np.zeros_like(acc)
    rng = np.random.default_rng(seed)
    for y in range(0, out_h + ph, max(4, ph // 3)):
        for x in range(0, out_w + pw, max(4, pw // 3)):
            sy0 = rng.integers(0, d.shape[0] - ph + 1)
            sx0 = rng.integers(0, d.shape[1] - pw + 1)
            acc[y:y + ph, x:x + pw] += d[sy0:sy0 + ph, sx0:sx0 + pw] * win
            wsum[y:y + ph, x:x + pw] += win
    g = acc / np.maximum(wsum, 1e-3)
    # (le mélange adoucit le contraste : on le rend)
    g = 1 + (g - g.mean()) * (d.std() / max(1e-3, g.std()))
    return g[ph:ph + out_h, pw:pw + out_w]


def masques():
    """Les zones de la peinture (pixels) : bois, herbe des pentes, prés, talus de devant."""
    Y = np.arange(PH)[:, None] + 0.5
    m_foret = np.zeros((PH, PW), bool)
    m_herbe = np.zeros((PH, PW), bool)
    xs = (np.arange(PW) + 0.5) / K
    sol = (SOL - plateau(xs)) * K
    for p in PUYS:
        dom = domine(p, xs) & (forme(p, xs) > plateau(xs) + 0.3)
        top = crete_y(xs) * K
        m_p = dom[None, :] & (Y >= top[None, :]) & (Y < sol[None, :] + 5)
        if p['foret']:
            fy = foret_y(p, xs) * K
            m_f = m_p & (Y >= fy[None, :])
            m_foret |= m_f
            m_herbe |= m_p & ~m_f
        else:
            m_herbe |= m_p
    m_pres = (Y >= sol[None, :]) & (Y < colonnes(front_y)[None, :])
    m_devant = Y >= colonnes(front_y)[None, :]
    return m_foret, m_herbe, m_pres, m_devant


def composer():
    base = cv2.imread(os.path.join(GEN, 'base.png'), cv2.IMREAD_COLOR).astype(np.float32)
    m_foret, m_herbe, m_pres, m_devant = masques()
    out = base.copy()
    # les bois : les houppiers de la forêt du Dôme (peinture de l'ouverture), à l'échelle des puys
    g_f = grain((320, 596, 1150, 676), 0.95, PW, PH, sigma=9, force=1.3, patch=56, seed=3)
    out[m_foret] *= g_f[m_foret][:, None]
    # (l'herbe des pentes reste lisse, en dégradés, comme le cône de l'ouverture)
    # les prés : parcelles et haies, très tassés en hauteur (vus de loin)
    g_p = grain((200, 700, 1300, 780), 0.8, PW, PH, sigma=5, force=1.1, patch=36, seed=5, sy=0.45)
    out[m_pres] *= g_p[m_pres][:, None]
    # (le talus de devant reste sombre et lisse : ses herbes sont posées en vectoriel)
    out = np.clip(out, 0, 255)
    cv2.imwrite(COMPO, out.astype(np.uint8))
    cv2.imwrite(os.path.join(GEN, 'composite-apercu.jpg'), cv2.resize(out, (PW // 2, PH // 2)).astype(np.uint8))
    print('composite :', COMPO)


# ---------------------------------------------------------------- 3. les calques peints, vectorisés
def masque(fn_top, fn_bot=None):
    xs = (np.arange(PW) + 0.5) / K
    ys = (np.arange(PH) + 0.5) / K
    Y = ys[:, None]
    m = Y >= fn_top(xs)[None, :]
    if fn_bot is not None:
        m &= Y < fn_bot(xs)[None, :]
    return m


def peindre():
    import paint as P  # (la vectorisation de l'ouverture)
    src = SRC if os.path.exists(SRC) else COMPO     # une peinture SDXL si elle existe, sinon le composite
    img = cv2.imread(src, cv2.IMREAD_COLOR)[..., ::-1].astype(np.float32)
    img = cv2.resize(img, (PW, PH), interpolation=cv2.INTER_AREA)
    img = P.grade(img, L=0.97, C=1.02, warm=1.0)
    m_land = masque(crete_y)
    m_front = masque(front_y)
    m_far = masque(far_y) & ~m_land
    m_foret, m_herbe, m_pres, m_devant = masques()
    m_reste = m_land & ~m_front & ~m_foret
    body, defs = [], []
    # le ciel : le dégradé de la maquette, net (la peinture y laisse des stries)
    defs.append('<linearGradient id="c-ciel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C2238"/><stop offset=".34" stop-color="#5E3F55"/>'
                '<stop offset=".62" stop-color="#C98F93"/><stop offset=".8" stop-color="#F2B48C"/><stop offset=".95" stop-color="#F9DE9E"/></linearGradient>'
                '<radialGradient id="c-lueur" cx="1090" cy="128" r="420" gradientUnits="userSpaceOnUse"><stop offset="0" stop-color="#FFE9B8" stop-opacity=".95"/>'
                '<stop offset=".3" stop-color="#F9C98E" stop-opacity=".55"/><stop offset="1" stop-color="#F2B48C" stop-opacity="0"/></radialGradient>')
    body.append(f'<rect width="{W}" height="{H}" fill="url(#c-ciel)"/><rect width="{W}" height="{H}" fill="url(#c-lueur)"/>')
    for name, region, visible, kw in (
        ('cl', m_far, m_far, dict(k=10, min_area=30, lam=0.01, blur_x=2.0)),
        ('cp', m_land, m_reste, dict(k=18, min_area=20, lam=0.012, mode=3)),
        ('cb', m_foret, m_foret, dict(k=12, min_area=6, lam=0.0015, mode=3, close=0, soften=0.4, core=1)),
        ('cf', m_front, m_front, dict(k=8, min_area=30, lam=0.01)),
    ):
        vz, b = P.vector_plane(name, img, region, visible, **kw)
        defs.append(''.join(vz.defs) if hasattr(vz, 'defs') else '')
        body.append(f'<g transform="scale({1 / K:.6f})">{b}</g>')
        if name == 'cb':
            body.append(details_svg())
    svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">\n'
           f'<!-- La chaîne de la carte de fidélité : cinq puys peints (généré par tools/puys/fidelite.py) -->\n'
           f'<defs>{"".join(defs)}</defs>{"".join(body)}</svg>\n')
    open(OUT_SVG, 'w', encoding='utf-8').write(svg)
    print('écrit :', OUT_SVG, f'{len(svg) / 1024:.0f} Ko')
    ecrire_js()


# ---------------------------------------------------------------- les détails nets, par-dessus la peinture
def cercles(items, prec=1):
    """Des disques (x, y, r) en un seul chemin (léger)."""
    f = lambda v: f'{v:.{prec}f}'.rstrip('0').rstrip('.')
    return ''.join(f'M{f(x - r)} {f(y)}a{f(r)} {f(r)} 0 1 0 {f(2 * r)} 0a{f(r)} {f(r)} 0 1 0 {f(-2 * r)} 0' for x, y, r in items)


def details_svg():
    rng = np.random.default_rng(17)
    out = []
    ombres, teintes = [], {k: [] for k in range(4)}
    TEINTES = ['#4A5823', '#5E6E2C', '#7A8A3A', '#A2AC58']
    lisiere = []
    for p in PUYS:
        if not p['foret']:
            continue
        # la lisière : un houppier tous les 3 à 4,5 u
        x = p['x'] - p['w'] * 1.3
        while x < p['x'] + p['w'] * 1.3:
            xa = np.array([x])
            if domine(p, xa)[0] and forme(p, xa)[0] > plateau(xa)[0] + 0.5:
                lisiere.append((x, float(foret_y(p, xa)[0])))
            x += 3 + rng.random() * 1.5
        # les houppiers : semés en grappes (3 à 6 arbres serrés), de tailles inégales
        x0, x1 = p['x'] - p['w'] * 1.3, p['x'] + p['w'] * 1.3
        n = int((x1 - x0) * p['h'] * p['foret'] / 52)
        for _ in range(n):
            cx = x0 + rng.random() * (x1 - x0)
            ca = np.array([cx])
            if not (domine(p, ca)[0] and forme(p, ca)[0] > plateau(ca)[0] + 0.5):
                continue
            y0 = float(foret_y(p, ca)[0]) + 2.0
            y1 = SOL - float(plateau(ca)[0]) - 1.5
            if y1 <= y0:
                continue
            cy = y0 + rng.random() * (y1 - y0)
            for _ in range(rng.integers(2, 6)):
                x = cx + rng.normal(0, 2.2)
                y = cy + rng.normal(0, 1.4)
                xa = np.array([x])
                if y < float(foret_y(p, xa)[0]) + 1.2 or y > SOL - float(plateau(xa)[0]) - 1:
                    continue
                r = 1.2 + rng.random() ** 1.6 * 1.9
                side = np.clip((x - p['x']) / p['w'], -1, 1)
                lum = 1.2 + 1.7 * side + rng.normal(0, 0.7)
                ombres.append((x - r * 0.3, y + r * 0.4, r * 0.95))
                if lum > 0.6 and rng.random() < 0.75:
                    k = int(np.clip(lum, 0, 3))
                    teintes[k].append((x + r * 0.3, y - r * 0.3, r * (0.45 + 0.2 * rng.random())))
    out.append(f'<path d="{cercles(ombres)}" fill="#1E2A0E" opacity=".22"/>')
    for k, items in teintes.items():
        if items:
            out.append(f'<path d="{cercles(items)}" fill="{TEINTES[k]}" opacity="{0.32 + 0.1 * k:.2f}"/>')
    # la lisière haute des bois : une rangée de houppiers en feston, éclairés à droite
    out.append(f'<path d="{cercles([(x, y + 1.2, 2.1) for x, y in lisiere])}" fill="#3C4A1C"/>')
    out.append(f'<path d="{cercles([(x + 0.7, y + 0.7, 1.0) for x, y in lisiere if x > 0 and rng.random() < 0.5])}" fill="#8E9A48" opacity=".4"/>')
    # le liseré du couchant sur les flancs tournés vers la lumière (à droite)
    xs = np.arange(0, W, 0.5)
    ys = crete_y(xs)
    pente = np.gradient(ys)
    seg, cur = [], []
    for x, y, g in zip(xs, ys, pente):
        if g > 0.08 and y < SOL - plateau(np.array([x]))[0] - 3:
            cur.append((x, y + 0.5))
        elif cur:
            seg.append(cur); cur = []
    if cur:
        seg.append(cur)
    d = ''.join(M.polyline(M.rdp(np.array(c), 0.05), prec=2) for c in seg if len(c) > 6)
    out.append(f'<path d="{d}" fill="none" stroke="#F6E2A6" stroke-width="1.3" stroke-linecap="round" opacity=".75"/>')
    # Pariou : le creux du cratère et son rebord
    par = next(p for p in PUYS if p['id'] == 'pariou')
    sx, sy = sommet(par)
    rx = par['w'] * 0.15
    out.append(f'<ellipse cx="{par["x"]:.1f}" cy="{sy + 1.6:.1f}" rx="{rx:.1f}" ry="1.9" fill="#3A4519" opacity=".85"/>')
    out.append(f'<path d="M{par["x"] - rx:.1f} {sy + 1.6:.1f}A{rx:.1f} 1.9 0 0 0 {par["x"] + rx:.1f} {sy + 1.6:.1f}" fill="none" stroke="#E9D493" stroke-width=".8" opacity=".8"/>')
    return ''.join(out)


# ---------------------------------------------------------------- la crête et les sommets, pour bb-fidelite.js
def ecrire_js():
    pts = line(crete_y, 0, W, 1.0, 0.12)
    crete = ' '.join(f'{x:.1f},{y:.1f}' for x, y in pts).replace('.0,', ',').replace('.0 ', ' ')
    som = []
    for p in PUYS:
        sx, sy = sommet(p)
        som.append({'nom': p['nom'], 'alt': p['alt'], 'x': round(sx, 1), 'y': round(sy, 1), 'palier': p['palier']})
    bloc = (f"  // CHAINE:START (généré par tools/puys/fidelite.py : la crête peinte dans assets/img/puys/chaine.svg)\n"
            f"  const W = {W}, H = {H}, SOL = {SOL:g}, X0 = {X0:g};\n"
            f"  const CRETE = '{crete}';\n"
            f"  const PUYS = {json.dumps(som, ensure_ascii=False)};\n"
            f"  // CHAINE:END")
    s = open(JS, encoding='utf-8').read()
    s2, n = re.subn(r'  // CHAINE:START[\s\S]*?// CHAINE:END', lambda m: bloc, s)
    if not n:
        print('⚠ bloc CHAINE introuvable dans bb-fidelite.js : à poser à la main')
        print(bloc)
        return
    open(JS, 'w', encoding='utf-8').write(s2)
    print('crête écrite dans', JS, f'({len(pts)} points)')


if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'maquette'
    {'maquette': maquette, 'composer': composer, 'peindre': peindre, 'js': ecrire_js}[cmd]()
