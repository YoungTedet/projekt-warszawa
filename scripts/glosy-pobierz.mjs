// Pobiera nagrania rozmów z osobnego, prywatnego repozytorium do folderu glosy/ (npm run glosy:pobierz). Bez nich gra działa, tylko przechodnie milczą.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const REPO = 'https://github.com/YoungTedet/projekt-warszawa-glosy.git', DIR = fileURLToPath(new URL('../glosy', import.meta.url));
const git = (...a) => spawnSync('git', a, { stdio: 'inherit' }).status === 0;
const has = existsSync(`${DIR}/.git`);
if (!has && existsSync(DIR) && readdirSync(DIR).some((f) => f !== '.DS_Store')) { console.error('W folderze glosy/ są już jakieś pliki. Przenieś je w inne miejsce i spróbuj jeszcze raz.'); process.exit(1); }
if (!(has ? git('-C', DIR, 'pull', '--ff-only') : git('clone', '--depth', '1', REPO, DIR))) { console.error('Nie udało się pobrać nagrań. Potrzebujesz dostępu do prywatnego repozytorium projekt-warszawa-glosy i zalogowanego gita.'); process.exit(1); }
console.log(`Nagrania: ${readdirSync(DIR).filter((f) => /\.(mp3|m4a|ogg)$/.test(f)).length}. Uruchom ponownie npm run dev albo npm run build.`);
