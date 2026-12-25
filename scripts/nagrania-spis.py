"""Ze spisu źródeł (scripts/nagrania-zrodla.json) robi docs/dzwieki-zrodla.md, public/snd/autorzy.txt i stronę do odsłuchu robocze/dzwiek/miasto.html."""
import json, os, html
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
D, F = json.load(open(ROOT + '/scripts/nagrania-zrodla.json')), json.load(open(ROOT + '/scripts/nagrania.json'))
LIC = {'CC0': 'https://creativecommons.org/publicdomain/zero/1.0/', 'PD': 'https://creativecommons.org/publicdomain/mark/1.0/', 'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0/', 'CC BY 4.0': 'https://creativecommons.org/licenses/by/4.0/'}
unknown = [n for n in F if n not in D['dzwieki']]; assert not unknown, f'bez źródła: {unknown}'
Z = D['zrodla']; used = sorted({z for v in D['dzwieki'].values() for z in v['z']}); o = ['# Źródła dźwięków', '', 'Tabelę tworzy `scripts/nagrania-spis.py` ze `scripts/nagrania-zrodla.json`. Nagrania pobrano 24 i 25.12.2026 bez zakładania kont. Licencja była sprawdzona na stronie konkretnego pliku.', 'Co zmieniono we wszystkich: wycięcie fragmentu, zamiana na mono, filtr górnoprzepustowy, wyrównanie głośności, krótkie wejście i wyjście, zapis do MP3 96 kb/s. „Pętla” to dodatkowo wycinki tego samego nagrania nałożone na siebie po okręgu.', '', '## Prawdziwe nagrania w grze', '', '| Dźwięk | Nazwa w kodzie | Plików | Źródło |', '|---|---|---|---|']
for n, v in D['dzwieki'].items(): o.append(f"| {v['co']} | `{n}` | {len(F[n]['list'])}{' (pętla)' if 'dl' in F[n] else ''} | {', '.join(z for z in v['z'])} |")
o += ['', '## Autorzy i licencje', '', '| Źródło | Tytuł | Autor | Licencja |', '|---|---|---|---|']
for z in used: q = Z[z]; o.append(f"| {z} | [{q['t']}]({q['u']}) | {q['a']} | [{q['l']}]({LIC[q['l']]}) |")
if D['muzyka']: # utwory grajka: co = pliki lub nazwa w kodzie, t tytuł, k kompozytor i rok śmierci, a wykonawca, l licencja nagrania, u strona, uw uwagi
    for q in D['muzyka']: assert q['l'] in LIC and q['u'].startswith('https://') and q['k'] and q['a'], q['t']
    o += ['', '## Muzyka grajka', '', '| Utwór | Kompozytor | Wykonanie | Licencja nagrania | Uwagi |', '|---|---|---|---|---|'] + [f"| [{q['t']}]({q['u']}) | {q['k']} | {q['a']} | [{q['l']}]({LIC[q['l']]}) | {q.get('uw', '')} |" for q in D['muzyka']]
o += ['', '## Jeszcze wygenerowane', '', 'Te dźwięki zostają do czasu, aż znajdzie się dobre wolne nagranie.', '', '| Dźwięk | Skąd jest dziś |', '|---|---|'] + [f'| {a} | {b} |' for a, b in D['wygenerowane']]
o += ['', '## Odrzucone', ''] + ['- ' + x for x in D['odrzucone']]
open(ROOT + '/docs/dzwieki-zrodla.md', 'w').write('\n'.join(o) + '\n')
open(ROOT + '/public/snd/autorzy.txt', 'w').write('Nagrania w grze Warszawa 3D. Wszystkie są przycięte, zamienione na mono i wyrównane głośnością.\n\n' + '\n'.join(f"{Z[z]['t']}\n  autor: {Z[z]['a']}\n  licencja: {Z[z]['l']} {LIC[Z[z]['l']]}\n  źródło: {Z[z]['u']}\n" for z in used) + ''.join(f"\n{q['t']}\n  kompozytor: {q['k']}\n  wykonanie: {q['a']}\n  licencja: {q['l']} {LIC[q['l']]}\n  źródło: {q['u']}\n" for q in D['muzyka']))
h = ['<!doctype html><meta charset="utf-8"><title>Dźwięki miasta: odsłuch</title><style>body{font:16px/1.5 system-ui;max-width:860px;margin:32px auto;padding:0 16px}article{border-top:1px solid #ccc;padding:12px 0}audio{height:32px;width:260px;margin:4px 8px 4px 0}small{color:#555}</style><h1>Dźwięki miasta z prawdziwych nagrań</h1><p>Tak brzmią same pliki. W grze dochodzi odległość, strona i ruch pojazdu.</p>']
for n, v in D['dzwieki'].items(): h.append(f"<article><b>{html.escape(v['co'])}</b> <small>{n}</small><br>" + ''.join(f'<audio controls preload="none" src="../../public/snd/{f}"></audio>' for f in F[n]['list']) + '<br><small>' + '; '.join(f"<a href=\"{Z[z]['u']}\">{html.escape(Z[z]['a'])}</a>, {Z[z]['l']}" for z in v['z']) + '</small></article>')
open(ROOT + '/robocze/dzwiek/miasto.html', 'w').write('\n'.join(h))
