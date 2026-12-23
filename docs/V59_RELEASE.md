# Squirrel Splash – Fernsicht und Red Turbo Loop in V59

23. Dezember 2026

[Everglades testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v59/?strecke=1) · [Test mit FPS](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v59/?strecke=1&debug=1) · [V59 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v59/) · [V59 fürs iPhone](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v59/)

## Direkt testen

Tippe auf „Everglades testen“. Der Countdown beginnt auf dem Wasser. Der Test springt zur 14. Fahrsekunde der Karte. Nach zwei weiteren Sekunden erscheint der rote Looping am Horizont. Die Spur variiert. Richte Sammy auf die flache Einfahrt aus. Später weist ein Paar türkiser Pfeilmarkierungen auf die schwarze Deep-Dive-Schanze hin. Die Testfahrt speichert weder Bestleistungen noch Fortschritt. Der Link mit FPS-Anzeige erlaubt die lokale Messung auf dem Gerät.

## Fernsicht auf dem Wasser

Die Strecke erzeugt den nächsten Abschnitt 42 Spieleinheiten früher. Das gibt bei normalem Tempo drei Sekunden mehr Vorschau. Die erste Strecke bleibt gefüllt. In der Ferne sind die Gegenstände etwas größer, beim Näherkommen nehmen sie weich ihre gewohnte Größe an. Die Reichweite zum Einsammeln und die Trefferbereiche bleiben unverändert. Haie zeigen sich früher an der Oberfläche.

| Objekt | Vorlauf in V58 | Vorlauf in V59 |
| --- | ---: | ---: |
| Erste Reihe eines regulären Abschnitts | 4,6 s | 7,6 s |
| Red Turbo Loop | 3,4 s | 7,4 s |
| Deep Dive | 3,4 s | 7,4 s |
| Raketentunnel auf den Florida Keys | 3,4 s | 6,4 s |

Die Zeiten sind auf normales Tempo gerundet. Bei doppeltem Tempo halbiert sich der Vorlauf. Die Spezialstrecken erreichen Sammy bei normaler Fahrt zur gewohnten Zeit. Der Raketentunnel bleibt selbst mit vollem Boost erst nach 30 Sekunden erreichbar. Der Spurhinweis steht beim Anfahren weiter unten, damit der Horizont frei bleibt.

## Everglades

Die Reihenfolge bleibt Florida Keys, Miami Beach, Everglades und Gulf Coast Sunset. Die zusätzliche Tierdichte gilt für die Wasserstrecke der Everglades. Einige TNT-Plätze werden zu Schwimmtieren. Gelegentlich schwimmt gegenüber einer Eichelreihe ein weiteres Tier. Das Spiel prüft die geänderten Abschnitte bei normalem Tempo und bei vollem Boost.

Im reproduzierbaren Vergleich mit demselben Zufallsstart über 1.800 simulierte Abschnitte stieg die Zahl der Wassertiere von 1.393 auf 1.956. Darunter waren 901 grüne Wasserschlangen gegenüber 278 zuvor. Es gab 1.055 Alligatoren und keine Haie. Die Anzahl in einem konkreten Lauf hängt von der zufälligen Strecke und dem Tempo ab. Miami Beach und die Tierauswahl im Strudel behalten ihre bisherige Verteilung.

## Red Turbo Loop

| Bewegung | V58 | V59 |
| --- | ---: | ---: |
| Radius in Spieleinheiten | 4,4 | 6,65 |
| Zeit für den Kreis | 1,96 s | 1,86 s |
| Gesamte Sequenz | 2,8 s | 3,5 s |
| Flug ab der Kante | 0,36 s | 0,98 s |
| Flugweite in Spieleinheiten | 10,08 | 26,95 |
| Höchster Punkt des Sprungs über dem Wasser | 3,56 | 8,38 |

Die sichtbare Fahrbahn und der Jetski folgen derselben Kurve. Der Jetski übernimmt beim Einfahren das aktuelle Tempo, steigt zur Kuppe und beschleunigt beim Herunterfahren. Die Kamera schwenkt zur Seite und kehrt während des Sprungs hinter Sammy zurück. Beim Aufsetzen spritzt Gischt nach beiden Seiten. Die sechs Eicheln im Looping, 1,5 Sekunden kostenloser Boost und 2,5 Sekunden Schutz bleiben erhalten.

## Prüfung

Alle 1.571 automatisierten Tests bestanden. Die Kameraprüfung erfasst alle drei Einfahrten im Hoch- und Querformat, auch mit reduzierter Bewegung. Die Bahn wurde bei 10, 30, 60 und 120 simulierten Bildern pro Sekunde geprüft. Die 14 Grafikprogramme wurden unter OpenGL ES 3 kompiliert und verknüpft. Die mobile Modellprüfung bestand ebenfalls.

Die Bildkontrolle einzelner 3D-Szenen nutzte vereinfachtes Licht und Wasser. Eine durchgehende WebGL-Fahrt im Testbrowser war nicht möglich. Die Bildrate auf dem iPhone ist noch offen.

```sh
node --test --test-concurrency=3 tests/*.test.mjs
node scripts/v59/check_mobile_models.mjs
python3 scripts/check-v59-glsl.py
```

[Vorherige Fassung V58](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v58/)
