"""Desenha o quadro em xilogravura do início do telefone: um cenário por período do dia e, por
cima, o instrumento da pessoa. São arquivos separados, e o telefone baixa só um de cada.

Uso: python3 scripts/cordel.py   (grava em src/assets/cordel/)
Tudo é forma chapada com corte de goiva: sem degradê, desfoque nem filtro, para abrir
rápido em telefone antigo. A semente é fixa: rodar de novo dá o mesmo desenho.
"""
import math
import pathlib
import random

W, H = 400, 272
SAIDA = pathlib.Path(__file__).resolve().parent.parent / 'src/assets/cordel'

CORES = {
    # horizonte: a faixa de céu junto da serra; corte: os veios da madeira no céu.
    'manha': dict(madeira='#d99a4e', escuro='#7d4630', ceu='#f6dcc0', corte='#eabf9c', horizonte='#f0b48f', astro='#e8933a', tinta='#2a1c1c', longe='#86a878', meio='#587f52',
                  luz='#f0b48f', papel='#fbeeda', telha='#b5432c', fundo='#b7c6a0', ipe='#f0b83a', viola='#b5432c', titulo='#2a1c1c', folha='#e9a52c', mata='#3d6a94'),
    'dia': dict(madeira='#dd9638', escuro='#7a3f22', ceu='#ecd9ae', corte='#d9bd83', horizonte='#e7c987', astro='#c63f24', tinta='#1f1a17', longe='#76a046', meio='#4a7a33',
                luz='#d9a94e', papel='#f8eed6', telha='#c63f24', fundo='#a8bf72', ipe='#eeb02a', viola='#c63f24', titulo='#1f1a17', folha='#e9a52c', mata='#2f6290'),
    'tarde': dict(madeira='#d98a35', escuro='#5e2a1c', ceu='#e98a3c', corte='#d06f2b', horizonte='#f3b04a', astro='#b3261e', tinta='#24120f', longe='#75802f', meio='#47592a',
                  luz='#e98a3c', papel='#f9e2b8', telha='#b3261e', fundo='#b0872f', ipe='#f6c445', viola='#a8301f', titulo='#24120f', folha='#f6c445', mata='#2b4a66'),
    'noite': dict(madeira='#c98a45', escuro='#6e4232', ceu='#16294a', corte='#2b4673', horizonte='#1f3760', astro='#f2e6c3', tinta='#0a0f1c', longe='#2d5c58', meio='#1f4540',
                  luz='#4a70a6', papel='#f2e6c3', telha='#a8442e', fundo='#3b6c7c', ipe='#d99f2e', viola='#b5472e', titulo='#f2e6c3', folha='#e9a52c', mata='#2c5680'),
}


def n(v):
    return f'{v:.1f}'.rstrip('0').rstrip('.')


def caminho(p):
    return 'M' + 'L'.join(f'{n(x)} {n(y)}' for x, y in p) + 'z'


def suave(pts, passos=8):
    r = []
    for i in range(len(pts) - 1):
        a, b, c, d = pts[max(i - 1, 0)], pts[i], pts[i + 1], pts[min(i + 2, len(pts) - 1)]
        for s in range(passos):
            t = s / passos
            r.append(tuple(.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t
                                 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return r + [pts[-1]]


def elipse(cx, cy, rx, ry, giro=0., lados=18):
    c, s = math.cos(giro), math.sin(giro)
    return [(cx + rx * math.cos(a) * c - ry * math.sin(a) * s, cy + rx * math.cos(a) * s + ry * math.sin(a) * c)
            for a in (i / lados * 2 * math.pi for i in range(lados))]


# Contorno direito de cada corpo, do braço ao fundo; o esquerdo é o espelho. Boca em (0, -14).
OITO = [(0, -70), (24, -69), (38, -54), (38, -38), (29, -20), (31, -4), (49, 14), (54, 38), (42, 61), (18, 71), (0, 72)]
ARCO = [(0, -64), (16, -63), (31, -53), (33, -39), (25, -30), (20, -12), (24, 2), (37, 8), (42, 24), (36, 48), (19, 60), (0, 62)]
CHIFRE = [(0, -42), (9, -43), (14, -54), (25, -66), (33, -58), (28, -38), (25, -18), (29, 0), (40, 18), (42, 42), (30, 60), (12, 67), (0, 67)]
# cor, escala, pares de cordas, cordas por par, tarraxas (esquerda, direita), boca, mão, braço (topo)
INSTRUMENTOS = {
    'viola': dict(corpo=[(0, -68), (23, -67), (36, -53), (36, -37), (26, -19), (28, -5), (44, 14), (48, 36), (37, 57), (16, 67), (0, 68)],
                  cor='viola', pares=5, por_par=2, pinos=(5, 5)),
    'violao': dict(corpo=OITO, cor='madeira', pares=6, pinos=(3, 3)),
    'violao-7': dict(corpo=OITO, cor='escuro', pares=7, pinos=(4, 3)),
    'cavaquinho': dict(corpo=OITO, cor='madeira', escala=.8, pares=4, pinos=(2, 2), braco=-128),
    'ukulele': dict(corpo=[(0, -56), (22, -55), (36, -42), (36, -28), (30, -12), (33, 2), (48, 18), (51, 40), (39, 61), (17, 70), (0, 71)],
                    cor='ipe', escala=.8, pares=4, pinos=(2, 2), braco=-112),
    'bandolim': dict(corpo=[(0, -62), (8, -60), (20, -44), (38, -14), (49, 16), (46, 44), (31, 62), (14, 69), (0, 70)], cor='madeira',
                     escala=.88, pares=4, por_par=2, pinos=(4, 4), boca='oval', braco=-126),
    'violino': dict(corpo=ARCO, cor='viola', escala=.86, pares=4, pinos=(2, 2), boca='efes', mao='voluta', braco=-128),
    'violoncelo': dict(corpo=[(x * 1.16, y * 1.08) for x, y in ARCO], cor='escuro', pares=4, pinos=(2, 2), boca='efes', mao='voluta', espigao=True),
    'guitarra-portuguesa': dict(corpo=[(0, -58), (9, -57), (30, -40), (49, -8), (54, 24), (43, 52), (22, 67), (0, 70)], cor='madeira',
                                pares=6, por_par=2, boca='redonda', mao='leque', pinos=(0, 0), braco=-132),
    'guitarra-baiana': dict(corpo=CHIFRE, cor='mata', escala=.88, pares=5, pinos=(3, 2), boca='captadores', braco=-128),
    'charango': dict(corpo=OITO, cor='escuro', escala=.8, pares=5, por_par=2, pinos=(5, 5), braco=-122),
    'banjo-4': dict(corpo='tambor', cor='papel', pares=4, pinos=(2, 2), boca='pele'),
    'banjo': dict(corpo='tambor', cor='papel', pares=5, pinos=(2, 2), boca='pele', quinta=True),
    'contrabaixo': dict(corpo=CHIFRE, cor='viola', pares=4, pinos=(4, 0), boca='captadores', braco=-150),
}

LETRAS = {  # caixa de 100 de altura; o segundo contorno em diante é furo
    'V': (72, [[(0, 0), (26, 0), (37, 62), (48, 0), (72, 0), (49, 100), (24, 100)]]),
    'I': (26, [[(0, 0), (26, 0), (26, 100), (0, 100)]]),
    'O': (72, [[(20, 0), (52, 0), (72, 22), (72, 78), (52, 100), (20, 100), (0, 78), (0, 22)],
               [(30, 22), (25, 32), (25, 69), (31, 78), (42, 78), (47, 69), (47, 31), (42, 22)]]),
    'L': (54, [[(0, 0), (26, 0), (26, 77), (54, 77), (54, 100), (0, 100)]]),
    'A': (76, [[(25, 0), (51, 0), (76, 100), (50, 100), (46, 80), (30, 80), (26, 100), (0, 100)], [(38, 26), (33, 60), (43, 60)]]),
    'B': (66, [[(0, 0), (46, 0), (62, 13), (62, 36), (52, 48), (66, 60), (66, 86), (50, 100), (0, 100)],
               [(25, 20), (25, 40), (36, 40), (39, 36), (39, 24), (36, 20)], [(25, 59), (25, 80), (38, 80), (42, 75), (42, 64), (38, 59)]]),
    'R': (68, [[(0, 0), (48, 0), (64, 14), (64, 44), (52, 56), (68, 100), (42, 100), (31, 62), (25, 62), (25, 100), (0, 100)],
               [(25, 21), (25, 43), (36, 43), (39, 38), (39, 26), (36, 21)]]),
    'E': (54, [[(0, 0), (54, 0), (54, 22), (25, 22), (25, 39), (48, 39), (48, 60), (25, 60), (25, 78), (54, 78), (54, 100), (0, 100)]]),
}


def desenhar(periodo, instrumento=None):
    R = random.Random(11)
    cores = CORES[periodo]
    out = []
    cortes = {}

    def poly(p, cor):
        out.append(f'<path fill="{cores[cor]}" d="{caminho(p)}"/>')

    def torto(p, j=.6):
        return [(x + R.uniform(-j, j), y + R.uniform(-j, j)) for x, y in p]

    def goiva(x, y, ang, comp, larg, cor):
        dx, dy = math.cos(ang), math.sin(ang)
        k, t = R.uniform(.3, .6), R.uniform(-.07, .07) * comp
        a, b = larg / 2 * R.uniform(.7, 1.2), larg / 2 * R.uniform(.7, 1.2)
        mx, my = x + dx * comp * k - dy * t, y + dy * comp * k + dx * t
        cortes.setdefault(cor, []).append(caminho([(x, y), (mx - dy * a, my + dx * a), (x + dx * comp, y + dy * comp), (mx + dy * b, my - dx * b)]))

    def solta():
        for cor, lista in cortes.items():
            out.append(f'<path fill="{cores[cor]}" d="{"".join(lista)}"/>')
        cortes.clear()

    def toca(spec):
        """O instrumento encostado na cerca, com a folha da marca saindo do ombro do corpo."""
        ang, esc = .17, .83 * spec.get('escala', 1)
        co, se = math.cos(ang) * esc, math.sin(ang) * esc
        # Os menores descem, para todos pousarem no mesmo chão.
        ox, oy = 344 + 68 * math.sin(ang) * (esc - .83), 206 - 68 * math.cos(ang) * (esc - .83)
        topo, cor, boca = spec.get('braco', -138), spec['cor'], spec.get('boca', 'redonda')
        total = spec['pares']

        def v(pts):
            return [(ox + x * co - y * se, oy + x * se + y * co) for x, y in pts]

        def corte(x, y, comp, larg=1.2, tinta='tinta'):
            goiva(*v([(x, y)])[0], math.pi / 2 + ang, comp, larg, tinta)

        if spec['corpo'] == 'tambor':
            corpo = [(x, y + 20) for x, y in elipse(0, 0, 49, 49, lados=48)]
        else:
            meia = suave(spec['corpo'], 6)
            corpo = meia + [(-x, y) for x, y in meia[::-1]]
        meio = 20 if spec['corpo'] == 'tambor' else 0

        def escala(k):
            return [(x * k, meio + (y - meio) * k) for x, y in corpo]

        if spec.get('espigao'):
            poly(v([(-2, 64), (2, 64), (.8, 80), (-.8, 80)]), 'tinta')
        poly(v(escala(1.12)), 'luz')
        poly(torto(v(escala(1.06)), .3), 'tinta')
        poly(v(escala(.95)), 'madeira' if boca == 'pele' else cor)
        if boca == 'pele':  # banjo: aro com ganchos e o couro claro
            for i in range(24):
                a = i / 24 * 2 * math.pi
                c, d = math.cos(a), math.sin(a)
                poly(v([(44 * c - 1.3 * d, 20 + 44 * d + 1.3 * c), (51 * c - 1.3 * d, 20 + 51 * d + 1.3 * c),
                        (51 * c + 1.3 * d, 20 + 51 * d - 1.3 * c), (44 * c + 1.3 * d, 20 + 44 * d - 1.3 * c)]), 'tinta')
            poly(v(escala(.83)), 'tinta')
            poly(v(escala(.79)), 'papel')
        elif boca != 'captadores':
            poly(v(escala(.86)), 'tinta')
            poly(v(escala(.83)), cor)
        for i in range(28):
            x = -38 + i * 2.8
            ys = [y for u, y in corpo if abs(u - x) < 4]
            for y in (-46, 6, 36):
                if abs(x) > (11 if boca != 'efes' else 15) and min(ys) + 15 < y < max(ys) - 24 and math.hypot(x, y + 2) > 22 and boca != 'pele':
                    corte(x, y, R.uniform(9, 16) * esc / .83)
        solta()
        fim = 36
        if boca == 'redonda':
            for raio, c in ((19, 'tinta'), (17, 'papel'), (14.5, 'tinta'), (13, 'papel'), (11.5, 'tinta')):
                poly(v(elipse(0, -14, raio, raio, lados=28)), c)
        elif boca == 'oval':
            for k, c in ((1, 'tinta'), (.86, 'papel'), (.68, 'tinta')):
                poly(v(elipse(0, -8, 19 * k, 13 * k, lados=28)), c)
        elif boca == 'efes':
            for s in (-1, 1):
                efe = suave([(s * 15, -12), (s * 19, -16), (s * 21, -11), (s * 19, 0), (s * 22, 12), (s * 27, 16), (s * 27, 10)], 5)
                volta = [(x - s * (2.6 if 4 < i < 26 else 1.2), y + 1) for i, (x, y) in enumerate(efe)]
                poly(v(efe + volta[::-1]), 'tinta')
                for x, y in ((s * 15.5, -11), (s * 26, 13)):
                    poly(v(elipse(x, y, 2.6, 2.6, lados=10)), 'tinta')
            poly(v([(-7, 30), (7, 30), (5, 56), (-5, 56)]), 'tinta')  # estandarte
            fim = 31
        elif boca == 'captadores':
            placa = suave([(8, -34), (19, -26), (20, -6), (25, 14), (29, 34), (20, 42), (9, 34), (8, -34)], 5)
            poly(v(placa), 'papel')
            for y in (-18, 6):
                poly(v([(-14, y - 5), (14, y - 5), (14, y + 5), (-14, y + 5)]), 'tinta')
                for i in range(total):
                    poly(v(elipse((i - (total - 1) / 2) * 3.8, y, 1.1, 1.1, lados=8)), 'papel')
            for x, y in ((22, 22), (22, 34)):
                poly(v(elipse(x, y, 3.4, 3.4, lados=12)), 'tinta')
        # Braço com trastes.
        larg = 5 + total * .32
        casa = {'efes': -8, 'captadores': -28, 'pele': -30}.get(boca, -26)
        poly(v([(-larg - 1.4, casa), (-larg, topo), (larg, topo), (larg + 1.4, casa)]), 'tinta')
        if boca != 'efes':
            passo = (-40 - topo) / 9.4
            for i in range(9):
                y = -40 - i * passo
                poly(v([(-larg, y), (larg, y), (larg, y - 1.4), (-larg, y - 1.4)]), 'papel')

        def tarraxa(x, y, s):
            """Haste fina e botão oval, como madrepérola."""
            poly(v([(x, y - .9), (x + s * 8, y - 1.5), (x + s * 8, y + .3), (x, y + .9)]), 'tinta')
            poly(v(elipse(x + s * 10.6, y - 1.2, 4.9, 3.5, s * -.14, 14)), 'tinta')
            poly(v(elipse(x + s * 10.6, y - 1.2, 3.8, 2.4, s * -.14, 14)), 'papel')
        if spec.get('quinta'):
            tarraxa(-6, topo + 46, -1)
        mao = spec.get('mao', 'fenda')
        maior = max(spec['pinos'])
        if mao == 'voluta':
            for i, (s, y) in enumerate(((-1, -9), (1, -14), (-1, -20), (1, -25))):
                poly(v([(s * 2, topo + y - 1), (s * 13, topo + y - 1.8), (s * 13, topo + y + 1.2), (s * 2, topo + y + 1)]), 'tinta')
                poly(v(elipse(s * 16, topo + y - .3, 4, 2.9, 0, 12)), 'tinta')
            poly(v([(-5.5, topo + 2), (-5, topo - 30), (5, topo - 30), (5.5, topo + 2)]), 'tinta')
            poly(v([(-2, topo - 5), (-1.8, topo - 27), (1.8, topo - 27), (2, topo - 5)]), cor)
            for r, c, dx in ((9.5, 'tinta', 0), (6.6, cor, 0), (4.4, 'tinta', .8), (2.2, cor, 1.2)):
                poly(v(elipse(dx, topo - 35, r, r, lados=20)), c)
        elif mao == 'leque':  # a chapa em leque da guitarra portuguesa
            poly(v([(-6, topo + 2), (-9, topo - 14), (9, topo - 14), (6, topo + 2)]), 'tinta')
            leque = [(25 * math.cos(a), topo - 14 + 27 * math.sin(a)) for a in (-math.pi + .22 + i / 16 * (math.pi - .44) for i in range(17))]
            for x, y in leque[1:-1:1]:
                d = math.hypot(x, y - topo + 14)
                ux, uy = x / d, (y - topo + 14) / d
                poly(v(elipse(x + ux * 5, y + uy * 5, 2, 2, lados=8)), 'tinta')
            poly(v([(-9, topo - 12)] + leque + [(9, topo - 12)]), 'tinta')
            poly(v([(x * .78, topo - 14 + (y - topo + 14) * .78) for x, y in leque]), 'papel')
            for i in range(2, 15, 2):
                x, y = leque[i]
                poly(v([(x * .2 - .5, topo - 18), (x * .72, topo - 14 + (y - topo + 14) * .72), (x * .2 + .5, topo - 18)]), 'tinta')
        else:
            vao = 8.2 if maior > 3 else 10.5
            alto = 9 + (maior - 1) * vao
            for lado, qtd in ((-1, spec['pinos'][0]), (1, spec['pinos'][1])):
                for i in range(qtd):
                    tarraxa(lado * 8, topo - 9 - i * vao, lado)
            m = suave([(larg, topo + 1), (9, topo - 4), (10.5, topo - 12), (11, topo - alto + 1), (12.5, topo - alto - 13), (9, topo - alto - 19),
                       (4, topo - alto - 16), (0, topo - alto - 21)], 4)
            poly(v(m + [(-x, y) for x, y in m[::-1]]), 'tinta')
            if boca == 'captadores':
                poly(v([(-6.5, topo - 5), (-7, topo - alto - 5), (7, topo - alto - 5), (6.5, topo - 5)]), cor)
            else:
                for s in (-1, 1):
                    poly(v([(s * 5.6, topo - 8), (s * 3.2, topo - 10), (s * 3.2, topo - alto - 9), (s * 5.6, topo - alto - 11),
                            (s * 7.2, topo - alto - 8), (s * 7.2, topo - 11)]), 'viola' if cor != 'viola' else 'madeira')
            for lado, qtd in ((-1, spec['pinos'][0]), (1, spec['pinos'][1])):
                for i in range(qtd):
                    y = topo - 9 - i * vao
                    poly(v([(lado * 2.6, y - 1.2), (lado * 8, y - 1.2), (lado * 8, y + .6), (lado * 2.6, y + .6)]), 'papel')
        # Cavalete e cordas.
        if boca == 'efes':
            poly(v([(-12, 4), (-9, -1), (9, -1), (12, 4), (8, 5), (-8, 5)]), 'papel')
        elif boca == 'pele':
            poly(v([(-13, 34), (13, 34), (11, 39), (-11, 39)]), 'tinta')
            fim = 60
        elif boca == 'captadores':
            poly(v([(-13, 26), (13, 26), (13, 34), (-13, 34)]), 'tinta')
            fim = 28
        else:
            poly(v([(-19, 37), (-15, 33), (15, 33), (19, 37), (19, 42), (-19, 42)]), 'tinta')
        por = spec.get('por_par', 1)
        g = .55 if por == 1 else .42
        for i in range(total):
            for o in range(por):
                x = (i - (total - 1) / 2) * (2 * larg - 2.6) / max(1, total - 1) + o * .85 - (por - 1) * .4
                poly(v([(x * 1.75, fim), (x * .95, topo - 2), (x * .95 + g, topo - 2), (x * 1.75 + g * 1.3, fim)]), 'papel')
                if boca == 'pele':  # sobre o couro claro a corda clara some
                    poly(v([(x * 1.75, fim), (x * 1.4, -28), (x * 1.4 + g, -28), (x * 1.75 + g * 1.3, fim)]), 'tinta')
        # A folha do logo, no ombro esquerdo.
        borda = min((p for p in corpo if p[0] < 0 and p[1] < -10), key=lambda p: p[0] + p[1])
        fx, fy = borda[0] + 5, borda[1] + 6
        f = suave([(0, 0), (-17, 0), (-33, -11), (-42, -31), (-22, -30), (-6, -18), (0, 0)], 6)
        f = [(fx + x * .83 / esc, fy + y * .83 / esc) for x, y in f]
        mx, my = sum(p[0] for p in f) / len(f), sum(p[1] for p in f) / len(f)
        poly(v([(mx + (x - mx) * 1.16, my + (y - my) * 1.2) for x, y in f]), 'tinta')
        poly(v(f), 'folha')
        poly(v([(fx - 2 + x * .83 / esc, fy - 2 + y * .83 / esc) for x, y in ((0, 0), (-17, -14.4), (-34, -24), (-18, -12.6))]), 'tinta')

    cabeca = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}">'
    if instrumento:
        toca(INSTRUMENTOS[instrumento])
        return cabeca + ''.join(out) + '</svg>\n'

    poly([(0, 0), (W, 0), (W, H), (0, H)], 'ceu')

    # Faixa clara no horizonte, de borda talhada, no lugar de um degradê.
    if periodo != 'dia':
        topo = [(x, 138 + (7 if (x // 10) % 2 else -5) + R.uniform(-3, 3)) for x in range(-10, W + 20, 10)]
        poly(topo + [(W + 10, 230), (-10, 230)], 'horizonte')

    astro = {'manha': (222, 170, 34), 'dia': (262, 62, 31), 'tarde': (232, 160, 44), 'noite': (258, 62, 30)}[periodo]
    cx, cy, r0 = astro
    for _ in range(70):
        x, y = R.uniform(-30, W), R.uniform(4, 150)
        if math.hypot(x + 18 - cx, y - cy) > r0 * 2:
            goiva(x, y, R.uniform(-.04, .04), R.uniform(14, 46), R.uniform(1, 2), 'corte')
    solta()

    if periodo == 'noite':
        def estrela(x, y, s):
            p = []
            for i in range(8):
                a, r = i * math.pi / 4 - math.pi / 2, s if i % 2 == 0 else s * .3
                p.append((x + r * math.cos(a), y + r * math.sin(a)))
            poly(p, 'astro')
        for x, y, s in ((206, 24, 5), (312, 30, 6), (334, 92, 4), (214, 104, 4.5), (300, 118, 5), (378, 22, 4.5), (190, 132, 3.5),
                        (30, 14, 4), (120, 12, 3.5), (252, 128, 3), (388, 118, 4), (60, 128, 4)):
            estrela(x, y, s)
        # Lua crescente: o disco e, por cima, outro da cor do céu.
        poly(torto(elipse(cx, cy, r0, r0, lados=40), .5), 'astro')
        poly(torto(elipse(cx + 15, cy - 8, r0 * .86, r0 * .86, lados=40), .4), 'ceu')
        for i in range(9):
            a = 1.3 + i * .25
            goiva(cx + 27 * math.cos(a), cy + 27 * math.sin(a), a + 1.6, 7, 1.6, 'tinta')
        solta()
    else:
        raios = {'manha': 40, 'dia': 32, 'tarde': 44}[periodo]
        alcance = {'manha': (62, 34), 'dia': (27, 14), 'tarde': (40, 22)}[periodo]
        for i in range(raios):
            a = i / raios * 2 * math.pi + R.uniform(-.02, .02)
            r, comp = r0 + 6, alcance[i % 2] + R.uniform(-4, 4)
            w = .07 if i % 2 == 0 else .045
            poly([(cx + r * math.cos(a - w), cy + r * math.sin(a - w)), (cx + (r + comp) * math.cos(a), cy + (r + comp) * math.sin(a)),
                  (cx + r * math.cos(a + w), cy + r * math.sin(a + w))], 'astro')
        poly(torto(elipse(cx, cy, r0 + 2.5, r0 + 2.5, lados=40), .5), 'tinta')
        poly(torto(elipse(cx, cy, r0, r0, lados=40), .5), 'astro')
        if periodo == 'tarde':  # o sol baixo, cortado em faixas
            for k in range(5):
                y = cy - 30 + k * 9
                meia = math.sqrt(max(0, r0 * r0 - (y - cy) ** 2)) - 3
                poly(torto([(cx - meia, y), (cx, y - 1.4 - k * .3), (cx + meia, y), (cx, y + 1.4 + k * .3)], .3), 'horizonte')
        else:
            for k in range(3):
                for i in range(11):
                    a = .1 + i / 11 * 1.8
                    goiva(cx + (r0 - 4 - k * 5) * math.cos(a), cy + (r0 - 4 - k * 5) * math.sin(a), a + 1.65, 5.5, 1.5, 'tinta')
            solta()

    if periodo != 'noite':
        bando = {'manha': ((296, 60, .8), (322, 46, .6), (330, 74, .5)), 'dia': ((206, 112, .6), (228, 124, .45)),
                 'tarde': ((292, 70, .75), (316, 56, .6), (270, 52, .5), (326, 84, .45))}[periodo]
        for x, y, s in bando:
            poly([(x - 20 * s, y - 7 * s), (x - 8 * s, y - 9 * s), (x, y), (x + 9 * s, y - 10 * s), (x + 22 * s, y - 6 * s),
                  (x + 9 * s, y - 4 * s), (x + s, y + 6 * s), (x - 7 * s, y - 3 * s)], 'tinta')

    def serra(pts, cor, corte, linhas, esp, denso):
        """Veios que seguem a crista e rareiam para baixo, como a goiva corre na madeira."""
        c = suave(pts, 10)
        poly(torto(c, .5) + [(W + 10, H + 4), (-10, H + 4)], cor)
        for k in range(linhas):
            i = R.randint(1, 4)
            while i < len(c) - 5:
                passo = R.randint(2, 4)
                (x0, y0), (x1, y1) = c[i], c[i + passo]
                if R.random() < denso - k * .06:
                    d = 5 + k * esp * (1 + k * .05)
                    goiva(x0, y0 + d, math.atan2(y1 - y0, x1 - x0), math.hypot(x1 - x0, y1 - y0) * 1.05, R.uniform(1.3, 2.3), corte)
                i += passo + R.randint(0, 2)
        solta()

    # Mar de morros: três camadas de meias-laranjas, a mais longe mais clara.
    serra([(-10, 170), (30, 156), (74, 150), (118, 158), (156, 168), (196, 154), (240, 144), (284, 152), (320, 166), (360, 156), (410, 150)],
          'fundo', 'longe', 4, 7, .85)
    serra([(-10, 178), (28, 172), (70, 178), (104, 188), (146, 176), (190, 168), (236, 174), (272, 188), (312, 178), (352, 172), (410, 184)],
          'longe', 'tinta', 4, 7, .75)
    for x, y, r in ((206, 168, 5.5), (236, 174, 6.5), (249, 178, 4.5), (112, 187, 4.5), (286, 184, 5)):
        poly([(x - .8, y + 1), (x + .8, y + 1), (x + .6, y - r), (x - .6, y - r)], 'tinta')
        poly(torto(elipse(x, y - r * 1.5, r + 1, r * .85 + 1, lados=12), .5), 'tinta')
        poly(torto(elipse(x, y - r * 1.5, r, r * .85, lados=12), .5), 'ipe')
    serra([(-10, 206), (50, 196), (112, 200), (170, 212), (232, 202), (290, 192), (344, 196), (410, 210)], 'meio', 'tinta', 5, 7, .8)

    # Casa de sítio: telhado de duas águas com beiral, telhas em fileira, porta em duas folhas e janelas.
    def q(pts, cor, j=.35):
        poly(torto([(116 + x, 232 + y) for x, y in pts], j), cor)
    q([(60, -44), (60, -58), (70, -58), (70, -38)], 'tinta')           # chaminé
    q([(58.5, -58), (58.5, -61), (71.5, -61), (71.5, -58)], 'telha')
    for i, (x, y, g) in enumerate(((66, -64, -1.2), (70, -72, -.9), (77, -78, -1.3), (81, -87, -.8))):
        goiva(116 + x, 232 + y, g, 10, 4 - i * .6, 'papel')
    solta()
    q([(-2, -27), (-2, 2), (92, 2), (92, -27)], 'tinta')
    q([(0, -27), (0, 0), (90, 0), (90, -27)], 'papel')
    q([(0, -6), (0, 0), (90, 0), (90, -6)], 'telha')                     # barrado
    q([(-10, -24), (10, -47), (80, -47), (100, -24)], 'tinta')
    q([(-6, -26), (11, -45), (79, -45), (96, -26)], 'telha', .2)
    for fila in range(3):                                                 # telhas: meia-cana por meia-cana
        y0 = -44.5 + fila * 6.2
        abre = fila * 5.5
        qtd = 10 + fila
        for i in range(qtd):
            x = 12 - abre + (i + (.5 if fila % 2 else 0)) * (68 + 2 * abre) / qtd
            l = (68 + 2 * abre) / qtd
            out.append(f'<path fill="none" stroke="{cores["tinta"]}" stroke-width="1" d="M{n(116 + x)} {n(232 + y0 + 3)}q{n(l / 2)} 5 {n(l)} 0"/>')
    q([(39, -22), (39, 0), (54, 0), (54, -22)], 'tinta', .2)             # porta, uma folha aberta
    q([(40.5, -20.5), (40.5, -1), (46.2, -1), (46.2, -20.5)], 'mata', .2)
    q([(54, -22), (54, 0), (59.5, 1.5), (59.5, -20)], 'mata', .2)
    for x0 in (10, 70):                                                   # janelas com as folhas abertas
        q([(x0, -21), (x0, -10), (x0 + 11, -10), (x0 + 11, -21)], 'tinta', .2)
        q([(x0 - 5, -21.5), (x0 - 5, -9.5), (x0 - .5, -10), (x0 - .5, -21)], 'mata', .2)
        q([(x0 + 11.5, -21), (x0 + 11.5, -10), (x0 + 16, -9.5), (x0 + 16, -21.5)], 'mata', .2)
        if periodo in ('noite', 'tarde'):
            q([(x0 + 1.2, -19.8), (x0 + 1.2, -11.2), (x0 + 9.8, -11.2), (x0 + 9.8, -19.8)], 'folha', .1)
            q([(x0 + 5, -20), (x0 + 5, -11), (x0 + 6.1, -11), (x0 + 6.1, -20)], 'tinta', 0)
    for i in range(5):                                                    # cerca
        q([(102 + i * 11, -12), (103.5 + i * 11, -14.5), (105 + i * 11, -12), (105 + i * 11, 4), (102 + i * 11, 4)], 'tinta', .4)
    q([(94, -9.5), (150, -8), (150, -6), (94, -7.3)], 'tinta')
    q([(94, -3.5), (150, -2.2), (150, -.2), (94, -1.5)], 'tinta')

    serra([(-10, 236), (60, 229), (130, 235), (210, 234), (290, 240), (350, 234), (410, 230)], 'tinta', 'luz', 5, 7, .8)

    # Ipê-amarelo florido, com flores caídas no chão.
    def galho(pts, l0, l1):
        c = suave(pts, 6)
        a, b = [], []
        for i, (x, y) in enumerate(c):
            p, q2 = c[max(i - 1, 0)], c[min(i + 1, len(c) - 1)]
            an, l = math.atan2(q2[1] - p[1], q2[0] - p[0]), l0 + (l1 - l0) * i / (len(c) - 1)
            a.append((x - math.sin(an) * l, y + math.cos(an) * l))
            b.append((x + math.sin(an) * l, y - math.cos(an) * l))
        poly(torto(a + b[::-1], .3), 'tinta')
    galho([(44, 246), (42, 222), (46, 200), (44, 176)], 5, 2.6)
    galho([(44, 214), (34, 200), (24, 184)], 2.8, 1.2)
    galho([(45, 208), (58, 196), (68, 180)], 2.8, 1.2)
    galho([(45, 194), (52, 180), (54, 162)], 2.2, 1)
    copas = ((20, 180, 14), (70, 176, 14), (33, 163, 16), (58, 160, 16), (45, 150, 14), (46, 174, 13))

    def copa(x, y, r, cor):
        poly([(x + (r + (1.6 if i % 2 else -1.2)) * math.cos(i / 22 * 2 * math.pi), y + (r * .86 + (1.6 if i % 2 else -1.2)) * math.sin(i / 22 * 2 * math.pi))
              for i in range(22)], cor)
    for x, y, r in copas:
        copa(x, y, r + 2, 'tinta')
    for x, y, r in copas:
        copa(x, y, r, 'ipe')
    for x, y, r in copas:  # sombra talhada na barriga de cada tufo
        for k in range(2):
            for i in range(7):
                a = .35 + i / 7 * 2.1
                d = r - 3.5 - k * 4.5
                goiva(x + d * math.cos(a), y + d * .86 * math.sin(a), a + 1.6, 4.6, 1.5, 'tinta')
    for _ in range(16):
        goiva(R.uniform(12, 82), R.uniform(240, 254), R.uniform(-.4, .4), 4, 2.4, 'ipe')
    solta()

    # O nome, talhado como título de folheto.
    def escreve(texto, x, y, alt):
        k = alt / 100
        for ch in texto:
            larg, contornos = LETRAS[ch]
            giro = R.uniform(-.018, .018)
            d = ''
            for c in contornos:
                d += caminho([(x + (u - t * giro) * k + R.uniform(-.5, .5), y + (t + u * giro) * k + R.uniform(-.5, .5)) for u, t in c])
            out.append(f'<path fill="{cores["titulo"]}" fill-rule="evenodd" d="{d}"/>')
            for _ in range(3):
                goiva(x + R.uniform(.05, .2) * larg * k, y + R.uniform(.12, .85) * alt, math.pi / 2 + R.uniform(-.08, .08), alt * .16, 1.3, 'ceu')
            x += (larg + 9) * k
        solta()
    escreve('VIOLA', 16, 26, 45)
    escreve('LIBRE', 16, 79, 45)

    return cabeca + ''.join(out) + '</svg>\n'


if __name__ == '__main__':
    SAIDA.mkdir(parents=True, exist_ok=True)
    for periodo in CORES:
        (SAIDA / f'{periodo}.svg').write_text(desenhar(periodo))
        for instrumento in INSTRUMENTOS:
            (SAIDA / f'{instrumento}-{periodo}.svg').write_text(desenhar(periodo, instrumento))
