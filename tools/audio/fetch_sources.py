"""Bougnat Burger — rapatrier les sources sonores (enregistrements réels, licence CC0 seulement).

    tools/audio/_work/venv/Scripts/python -I tools/audio/fetch_sources.py

Freesound : on lit la page publique de chaque son (titre, auteur, licence), on vérifie qu'elle est
bien CC0 (domaine public, usage commercial libre, sans attribution), puis on prend son aperçu
« hq » (MP3 128 kb/s, assez pour des sons d'interface). VCSL (Versilian Community Sample Library,
CC0) : les notes de marimba, tirées du dépôt GitHub.

Tout atterrit dans tools/audio/source/ (ignoré par git) avec manifest.json ; SOURCES.md en est
tiré. Ce sont des données venues d'ailleurs : on ne les exécute jamais, on ne fait que les lire
comme de l'audio (soundfile / ffmpeg)."""
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from html import unescape
from pathlib import Path

ICI = Path(__file__).resolve().parent
SRC = ICI / 'source'
UA = {'User-Agent': 'Mozilla/5.0 (bougnat-burger sound pipeline)'}

# id Freesound → à quoi il sert (rôle dans la palette)
FREESOUND = {
    # l'accordéon (musette) : la famille tonale
    484871: 'accordéon, attaque 1', 484708: 'accordéon, attaque 3', 484821: 'accordéon, attaque 5',
    484823: 'accordéon, attaque 6', 484836: 'accordéon, attaque 8', 484699: 'accordéon, attaque 9',
    485579: 'accordéon, attaque 10', 485591: 'accordéon, attaque 11', 485592: 'accordéon, attaque 12',
    485856: 'accordéon, attaque 14', 178092: 'accordéon viennois, do', 560859: 'accordéon, ré bémol 5',
    484711: 'accordéon, trémolo 3', 485836: 'accordéon, soufflet 1', 485839: 'accordéon, soufflet 3',
    # le tampon en bois
    362622: 'tampon', 362623: 'tampon', 362624: 'tampon', 470710: 'tampon traditionnel', 514486: 'tampon de bureau',
    # le sac en papier kraft, le papier
    40953: 'sac en papier', 716928: 'sac en papier froissé', 378266: 'sac en papier', 119142: 'sac en papier froissé',
    371897: 'papier froissé', 235556: 'carton froissé', 84322: 'carte retournée', 828802: 'page tournée',
    442857: 'page tournée',
    # le verre, la bière
    104815: 'verres qui trinquent', 573160: 'verre à vin', 573157: 'verre à vin', 433721: 'santé !',
    428334: 'bière tirée à la pression', 123003: 'bière versée', 333698: 'canette, pschitt bref',
    486553: 'bouteille de bière ouverte', 390337: 'bouteille de bière décapsulée', 757257: 'bouchon de vin',
    # la cuisine
    275582: 'couteau et fourchette', 444023: 'couteau sur la planche', 718595: "gousse d'ail tranchée",
    234124: 'grésillement', 436791: 'grésillement', 581640: 'steak claqué puis grésillant',
    381715: 'viande qui grésille', 266890: 'viande grasse claquée', 540077: 'viande claquée',
    532140: 'claque humide', 495118: 'éclaboussure humide', 561412: 'plop juteux', 676371: 'ketchup pressé',
    445973: 'plastique pressé', 388038: 'salade frappée', 412531: 'salade', 749872: 'chips croquées',
    267965: 'chips', 275015: 'croquer une pomme', 531755: 'gorgée', 404296: 'gorgée', 121197: 'noix qui roule',
    379012: 'noix', 623371: 'pain posé sur la grille', 872227: 'coussin, choc doux', 728541: 'coussin, flomp',
    181260: 'assiette posée', 418523: 'assiette posée', 528894: 'bol posé sur la table', 71273: "papier d'aluminium",
    # le bois, le comptoir
    742356: 'un coup sur le bois', 454222: 'pinte posée sur une table en bois', 629987: 'on frappe au bois',
    # le service
    685111: 'sonnette de comptoir', 149268: 'sonnette de comptoir', 221515: 'sonnette de service',
    57743: 'clochette de porte de boutique', 192761: 'clochette de porte',
    # l'air, le film
    423799: 'petit souffle', 496188: 'vêtement qui glisse (souffle)', 494797: 'tissu froissé',
    135034: 'vent (boucle)', 507446: 'avion qui passe', 620310: "parachute qui s'ouvre",
    447925: "craie sur l'ardoise", 822704: 'craie',
    # la salle
    216011: 'bistro (ambiance)', 79702: 'bistro (ambiance large)', 661686: 'bar sans musique (ambiance)',
    # les réponses impulsionnelles (la « pièce » commune)
    465296: 'réponse impulsionnelle : chambre', 382908: 'réponse impulsionnelle : petite cave',
    252847: 'réponse impulsionnelle : bureau', 732031: 'réponse impulsionnelle : petite pièce vivante',
}

VCSL = 'https://raw.githubusercontent.com/sgossner/VCSL/master/'
VCSL_FILES = [f'Idiophones/Struck Idiophones/Marimba/Marimba_hit_Outrigger_{n}_{v}_01.wav'
              for n in ('F3', 'C4', 'G4', 'B4', 'F5', 'C6') for v in ('soft', 'med')]
VCSL_FILES += ['LICENSE']


def get(url, binary=False):
    req = urllib.request.Request(url, headers=UA)
    with urllib.request.urlopen(req, timeout=60) as r:
        data = r.read()
    return data if binary else data.decode('utf-8', 'replace')


def freesound(sid, role, man):
    dst = SRC / 'freesound' / f'{sid}.mp3'
    key = f'freesound:{sid}'
    if key in man and dst.exists():
        return
    page = get(f'https://freesound.org/s/{sid}/')
    lic = set(re.findall(r'creativecommons\.org/(?:publicdomain/zero|licenses/[a-z-]+)/[0-9.]+/', page))
    if lic != {'creativecommons.org/publicdomain/zero/1.0/'}:
        print(f'  ! {sid} : licence {lic or "introuvable"} → écarté')
        return
    url = re.search(r'og:url" content="([^"]+)"', page).group(1)
    titre = unescape(re.search(r'data-title="([^"]*)"', page).group(1))
    auteur = unescape(urllib.parse.unquote(re.search(r'/people/([^/]+)/sounds/', url).group(1)))
    mp3 = re.search(r'data-mp3="([^"]+)"', page).group(1).replace('-lq.mp3', '-hq.mp3')
    if not mp3.startswith('https://cdn.freesound.org/previews/'):
        print(f'  ! {sid} : aperçu inattendu {mp3}')
        return
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(get(mp3, binary=True))
    man[key] = {'fichier': str(dst.relative_to(ICI)).replace('\\', '/'), 'titre': titre, 'auteur': auteur,
                'url': url, 'licence': 'CC0 1.0', 'role': role, 'telecharge': mp3}
    print(f'  {sid:>7} {auteur[:20]:20} {titre[:50]}')
    time.sleep(0.4)


def vcsl(path, man):
    dst = SRC / 'vcsl' / Path(path).name
    key = f'vcsl:{path}'
    if key in man and dst.exists():
        return
    dst.parent.mkdir(parents=True, exist_ok=True)
    dst.write_bytes(get(VCSL + urllib.parse.quote(path), binary=True))
    man[key] = {'fichier': str(dst.relative_to(ICI)).replace('\\', '/'), 'titre': Path(path).name,
                'auteur': 'Versilian Studios (VCSL)', 'url': 'https://github.com/sgossner/VCSL/blob/master/' + urllib.parse.quote(path),
                'licence': 'CC0 1.0', 'role': 'marimba' if path != 'LICENSE' else 'texte de la licence'}
    print('  vcsl', Path(path).name)


def main():
    SRC.mkdir(exist_ok=True)
    mf = SRC / 'manifest.json'
    man = json.loads(mf.read_text('utf-8')) if mf.exists() else {}
    for v in man.values():  # (l'auteur : celui de l'adresse de la page)
        m = re.search(r'/people/([^/]+)/sounds/', v['url'])
        if m and not v.get('auteur'):
            v['auteur'] = unescape(urllib.parse.unquote(m.group(1)))
    only = {int(a) for a in sys.argv[1:] if a.isdigit()}
    for sid, role in FREESOUND.items():
        if only and sid not in only:
            continue
        try:
            freesound(sid, role, man)
        except Exception as e:  # réseau : on continue, on relancera
            print(f'  ! {sid} : {e}')
        mf.write_text(json.dumps(man, ensure_ascii=False, indent=1), 'utf-8')
    if not only:
        for p in VCSL_FILES:
            try:
                vcsl(p, man)
            except Exception as e:
                print(f'  ! {p} : {e}')
    mf.write_text(json.dumps(man, ensure_ascii=False, indent=1), 'utf-8')
    print(len(man), 'sources')


if __name__ == '__main__':
    main()
