# Głosy do gry Warszawa 3D

Nagrania rozmów przechodniów. Kod gry jest w repozytorium [projekt-warszawa](https://github.com/YoungTedet/projekt-warszawa).

## Jak podłączyć

Pliki leżą w `glosy/` w głównym repozytorium gry, a `projekt-warszawa-glosy` jest ich kopią. Oba repozytoria są prywatne. Po dołożeniu plików uruchom ponownie `npm run dev` albo `npm run build`.

## Pochodzenie i zasady

- Głosy są syntetyczne: ElevenLabs, model eleven_v4, plan Starter. Pochodzą z biblioteki ElevenLabs, a kilka zaprojektowano z opisu. Nie naśladują prawdziwych osób.
- Nagrania służą tylko tej grze. **Nie obejmuje ich licencja kodu**, także wtedy, gdy kod trafi na wolną licencję.
- Nie wolno ich udostępniać osobno ani wydawać na wolnej licencji (MIT, CC0 i podobne): zabraniają tego [zasady ElevenLabs](https://elevenlabs.io/use-policy). Dlatego to repozytorium zostaje prywatne.
- Gra kierowana do osób poniżej 18 lat wymaga pisemnej zgody ElevenLabs.

Nazwa pliku to numer rozmowy i kwestii. Końcówka `.czysta` oznacza wersję bez przekleństw. Teksty są w repozytorium gry, w `src/data/glosy/`.

Lista głosów i ról: [GLOSY.md](GLOSY.md).
