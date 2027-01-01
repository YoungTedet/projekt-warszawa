import skorki from './skorki.js';
import zloteTarasy from './zlote-tarasy.js';
import zlota44 from './zlota-44.js';
import dworzec from './dworzec-centralny.js';
import hala from './dworzec-hala.js';
import wieze from './wieze-zachod.js';
import wiadukt from './wiadukt.js';
import metro from './metro.js';
import metroCentrum from './metro-centrum.js';
import schody from './schody.js';
import wejscia from './wejscia-zachod.js';
import { palacKultury } from './palac-kultury.js';
import { palacZachod } from './palac-zachod.js';
import { muzeumSztuki } from './muzeum-sztuki.js';
import { placCentralny } from './plac-centralny.js';
import { marszalkowska } from './marszalkowska.js';
import { siatki } from './siatki.js';
import rondo from './rondo.js';
import { spotMurek } from './spot-murek.js';
import { spoty, rekwizytySpotow } from './spoty.js';
import { palacTeatr } from './palac-teatr.js';
import placMeble from './plac-meble.js';
import { palacPlac } from './palac-plac.js';
import { palacSpoty } from './palac-spoty.js';
import { filmy } from './filmy.js';
import { zlota } from './zlota.js';
import { pasazWiecha } from './pasaz-wiecha.js';
import { tarasyPlac } from './tarasy-plac.js';
import { kinoOdlot } from './kino-odlot.js';
import { znaki } from './znaki.js';
import pomniki from './pomniki.js';
import { zjazd } from './zjazd.js';
import { placGrzybowski } from './plac-grzybowski.js';
import okolicaGrzybowski from './okolica-grzybowski.js';
import kosciolGrzybowski from './kosciol-grzybowski.js';
import { patelnia } from './patelnia.js';
import { zagroda } from './zagroda.js';
import podworka from '../../world/podworka.js';
import kongresowa from './kongresowa.js';
import bramy from '../../world/bramy.js';
import zielna from './zielna.js';
import srodmiescie from './srodmiescie.js';
import obwod from './obwod.js';
import { budka } from './lessi.js';
import { pkp } from './srodmiescie-pkp.js';
import przychodnia from './przychodnia.js';
import { graffiti } from '../../world/graffiti.js';
import { flagi } from './flagi.js';
import { karciarze } from './karciarze.js';
import { autograt } from './autograt.js';
import { baked } from './baked.js';
import pas100 from './pas100.js';
// Detale landmarków, których nie da się zapisać bryłami z kit.js (faliste dachy, neony, kratownice, zieleń placu).
// Każdy plik eksportuje funkcję ({ facadeMaterial, propMaterial, lampMaterial, worldUniforms }) → Object3D[]; tu dopisujemy tylko import i wpis.
export const DECOR = [
  spotMurek, spoty, rekwizytySpotow, palacTeatr,
  zloteTarasy, tarasyPlac, dworzec, hala, zlota44, skorki, wieze, wiadukt, metro, metroCentrum, schody, wejscia,
  palacKultury, kongresowa,
  muzeumSztuki, placCentralny, placMeble, palacZachod, palacPlac, palacSpoty, kinoOdlot, filmy, zlota, pasazWiecha, znaki, pomniki, zjazd, placGrzybowski, kosciolGrzybowski, okolicaGrzybowski, marszalkowska, siatki, rondo, patelnia, zagroda, podworka, bramy, zielna, srodmiescie, obwod, budka, pkp, przychodnia, graffiti, flagi, karciarze, autograt, baked, pas100,
];
// Start pod ziemią: bez tych brył w kadrze widać niebo zamiast posadzki i ścian, więc powstają pierwsze, jeszcze za zasłoną (World.open).
export const BELOW = { wschod: [patelnia, metroCentrum, schody], zachod: [dworzec, hala, schody] };
