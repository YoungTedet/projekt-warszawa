# Przymiarka 15 · indywidualne projekty

Wszystkie 238 osób i garderobę wczytasz przez [createCityCast](Garderoba-15.md). W grze włącz limit przez `createCityCast({baseURL, residents, triangleBudget: 15000})`. Poniższe przykłady pokazują osobny dostęp do 35 projektów w pełnej geometrii.

Katalog `designs` obejmuje 35 projektów, akcesoria, pięć rowerów i cztery poziomy jakości. Dołączone GLB są bazami szkieletowymi. Końcowy wygląd, materiały, pozy i dodatki tworzy biblioteka w przeglądarce. Do aplikacji z bundlerem dodaj `three@0.188.0`, zaimportuj `web/warszawa.js` i wystaw `web/rigs/` pod adresem `/modele/rigs/`.

```js
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js'
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js'
import {designs, loadDesign, outfit, applyOutfit} from './web/warszawa.js'

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const read = path => loader.loadAsync('/modele/' + path)
const profile = designs.find(p => p.id === 'C03')
const kamil = await loadDesign(profile, read, 0)
const look = outfit(profile.id, {patch: true, glasses: true})
applyOutfit(kamil, look)
scene.add(kamil.root)
kamil.sample(0, 'pose')

// Przy aktualizacji klatki t oznacza czas od początku ruchu w sekundach.
function step(t) {
  kamil.sample(t, 'walk')
}

// Przy usunięciu postaci ze sceny
function removeKamil() {
  kamil.root.removeFromParent()
  kamil.dispose()
}
```

| Identyfikator | Postać | Wybrane ustawienia stroju |
| --- | --- | --- |
| A02 | Kinga | `sweater`, `headphones`, `earrings`, `cup` (filiżanka i spodek), `bag` |
| B08 | Paweł | `shades`, `earbuds`, `camo` |
| B09 | Oskar | `beanie`, `moustache`, `plaid` |
| A06 | Hanna | `pattern`, `necklace`, `fringe` |
| A11 | Irek | `print`, `belt`, `board` |
| B11 | Kajtek | `print`, `shades`, `bracelets` |
| B03 | Ulka | `bracelets`, `necklace`, `board` |
| B04 | Ola | `drawstring`, `earrings`, `board` |
| C05 | Staszek | `floral`, `watch` |
| C06 | Maks | `cap`, `shades`, `ink`, `earbuds` |
| C07 | Zofia | `shades`, `scarf`, `watch` |
| D10 | Ala | `helmet`, `shades`, `band`, dodatkowe ruchy `cycle` i `rest` |
| C09 | Majka | `bracelets`, `earrings` |
| A07 | Marta | `glasses`, `belt` |
| A13 | Jonasz | `cap`, `shades`, `print`, `keys`, `apron` (fartuch zasłania pasek i klucze) |
| C02 | Dominik | `jacket`, `moustache` |
| A01 | Iga | `jacket`, `shades`, `earrings`, `bag` |
| C04 | Tomasz | `cap`, `jacket`, `tools` |
| B07 | Witek | `beanie`, `print`, `delivery` (plecak), dodatkowy ruch `cycle` |
| H07 | Stefania | `pearls`, `glasses` |
| G02 | Zenon | `overalls` (karczek i szelki), domyślnie obie dłonie wolne |
| A09 | Ada | `coat`, `embroidery`, `earrings`, `glasses` |
| C03 | Kamil | `patch`, `glasses` |
| A10 | Olga | `cardigan`, `shirt`, `tie`, `cup`, `rings`, `hat`, `sash` |
| A12 | Grzesiek | `cap`, `board` |
| A08 | Tamara | `jacket`, `shirt`, `tie` |
| D01 | Sara | `bib`, `watch` |
| G01 | Edmund | `jacket`, `shirt`, `scarf` |
| D14 | Rysiek | `helmet`, `shades`, dodatkowy ruch `cycle` |
| D09 | Pola | `necklace`, `scrunchie`, dodatkowe ruchy `cycle` i `rest` |
| D15 | Kaj | `cap`, `shades`, dodatkowy ruch `cycle` |
| H03 | Halina | `headscarf`, `vest` |
| H08 | Janina | `headscarf`, `apron`, obie dłonie wolne |
| G04 | Roch | `hat`, `sweater`, pod swetrem koszula w kratę |
| B10 | Marysia | `shades`, `flannel`, `necklace`, `earrings` |

Każdy projekt udostępnia własne przełączniki warstw. Do przenoszenia ubrań używaj wspólnej garderoby i metody `cast.closet.dress`. Wartości przełączników są logiczne. Koszula przyjmuje `white`, `ink`, `oxford` i u Edmunda dodatkowo `plaid`. Krawat przyjmuje `wine`, `navy`, `black` lub `none`. Dla wszystkich postaci dostępne jest też pole `bag`, np. `{cut:'satchel',hand:'left'}` albo `null`. Zapisz identyfikator i wynik `outfit(id, ustawienia)` jako JSON. Po zmianie wywołaj `applyOutfit` i ponownie `sample`.

U Kingi filiżanka i spodek są widoczne w pozie `pose` z włączonym `cup`, jeśli prawa ręka nie trzyma torebki. U Oli i Pawła biblioteka tworzy japonki na podstawie położenia stawów stopy. U Irka, Ulki i Oli deska jest dodatkiem w pozie. U Majki telefon i przewód słuchawek widać w pozie bez torby.

Gdy profil ma pole `bike`, biblioteka składa rower razem z postacią. Podczas jazdy wywołuj `actor.sample(t,'cycle')` i przesuwaj cały `actor.root` po trasie. Kaj pozdrawia przechodniów na początku 9,6-sekundowego cyklu. Dla Poli i Ali wywołanie `actor.sample(t,'rest')` ustawia siedzącą pozę bez butów i kładzie obok niej rower. Zostaw miejsce na postać i rower poza trasą. Podczas chodu i zwykłej pozy rower jest schowany. Dłoń Kaja jest ustawiana w przybliżeniu, a podeszwy butów w próbkach jazdy zachodzą na pedały o mniej niż 7 mm.

Wysoki detal (0) wymaga pełnej bazy GLB. Niski (1), bardzo niski (2) i minimalny (3) korzystają ze wspólnej bazy z końcówką `-low`. Zmiana detalu wymaga ponownego złożenia aktora. Podczas zmiany zachowaj ustawienia i czas animacji. Wersje uproszczone są przeznaczone do oglądania z dystansu. Przy skrajnych ruchach mogą zdarzyć się miejscowe przenikania.
