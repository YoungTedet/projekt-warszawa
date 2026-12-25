Gałąź robocza, nie do scalania w całości.

- src/world/light.js: propozycja jaśniejszego i mniej granatowego cienia na ziemi w dzień (kwNoon). Niesprawdzona w grze w tej sile, koszt niezmierzony.
- latki/main-loki.patch: wygląd deskorolkarza najpierw trafia na kartę, potem się pokazuje. Wymaga nowego src/world/porcje.js z prac nad płynnością, więc nie jest nałożona. Wejdzie z wersją 38.
- latki/obraz-polaczone.patch: cała praca nad materiałami, na gałąź swiatlo (00611c5) po połączeniu z tą gałęzią (kwNoon). Zawiera też tkaniny. Próby włącza `?proby=witryny,tynk,asfalt,szyby,liscie,tkaniny,mokre,jezdnia,cien`, domyślnie wszystko wyłączone. Składnia sprawdzona, w grze nieuruchomione.
- latki/tkaniny.patch: sama próba „tkaniny” do czytania: płócienny parasol, drewniane krzesła i stolik (src/world/tkaniny.js, furniture.js) oraz płótno markiz (shopfront.js). Wzory są w shaderze, bez zdjęć.
