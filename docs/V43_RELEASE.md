# Squirrel Splash – Testversion 43

[V43 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v43/) · [Testauftrag](V43_PLAN.md) · [Freigegebene Basis V42](MILESTONE_V42.md)

Veröffentlicht am 19.12.2026 um 15:28 Uhr MEZ (Europe/Berlin). Die iPhone-Abnahme steht aus.

## Was sich beim Spielen ändert

- Im Hauptmenü steht unten links ein großes Fragezeichen mit „In Arbeit“. Die Kachel ist deaktiviert. Training und Cups sind in diesem Stand nicht erreichbar. Ein direkter Aufruf von `/v43/race.html` führt zum V43-Hauptmenü.
- Auf der Wasseroberfläche unterbrechen kleine Lichtreflexe die Sonnenspur. Die Schaumspur hinter dem Jetski variiert zwischen Türkis und Weiß. Beide Effekte verwenden die vorhandenen Wellenwerte.
- Freies Spiel, Story, Deep Dive, die Zombie-Run-Karte und die Garage nutzen weiterhin die Regeln und Speicherformate der V42. Fortschritt wird lokal im jeweiligen Browser gespeichert. Für den Vergleich auf demselben Gerät und im selben Browserkontext bleiben.
- Im Hauptspiel bleibt der Berührungspunkt die neutrale Position. Horizontal lenken, den Finger zum Anhalten der Lenkbewegung loslassen und mit dem zweiten Finger links unten boosten. Im aktiven Deep Dive ist auch vertikale und diagonale Bewegung möglich. Der Boost ist dort deaktiviert.

## Technische Änderungen

`index.html` enthält keinen Race-Handler mehr. Der Browser erhält unter `dist/v43/` weder Rennlogik noch Rennoberfläche. Unter `dist/v42/` bleibt der alte Modus erhalten. Die Startseiten zeigen auf V43. Die vorherige Startdatei mit dem Prototyp V21 liegt bytegleich unter `dist/v21.html`.

`environment.js` nutzt gemeinsame Wellen- und Kontaktwerte und berechnet die Beleuchtung außerhalb von Übergängen nur für die aktuelle Welt. `water-reflection.js` verwendet dieselbe Schnittebene und Objektliste für mehrere Spiegelungen. Die Liste wird nach jedem Durchlauf geleert. `effects.js` überspringt ruhende Partikel und aktualisiert Farbe und Größe nur beim Erzeugen neuer Teilchen. Eine Pause verändert die Geschwindigkeit der Tropfen an der Wasserlinie nicht mehr.

## Prüfprotokoll

| Prüfung | Ergebnis |
| --- | --- |
| Gesamtlauf im vollständigen Sites-Quellstand | 312 von 312 bestanden, davon 27 für V43 |
| Menü und Abzweigungen | Kachel deaktiviert, kein Race-Ziel, Zombie-Karte mit zehn Punkten und gesperrtem Start |
| Freies Spiel, Story und Spezialsequenzen | Simulierte Eingaben mit echter Three.js-Geometrie. Lenken, Loslassen, Boost, Pause, Schleife, Deep Dive, Weltwechsel und Fortschritt bestanden |
| Vergleich mit V42 | Spielskript bis auf den entfernten Race-Handler identisch. Steuerung, Speicherlogik, Modelle, Musik und Karten bytegleich |
| Mobile Modelle | 8 von 8 bestanden, inklusive Laden, Gelenken, Abmessungen, Farben und Animationen |
| Wasser und Himmel | Vertex- und Fragmentshader mit GLES 3 kompiliert und verknüpft |
| Live-Prüfung | HTTP 200 für den Testlink, TESTVERSION 43 und deaktivierter Menüeintrag bestätigt. Race-Direktaufruf landet unter /v43/. Die Zombie-Karte öffnet sich |
| Grenzen | Lokale Vorschauverbindung fehlte. WebGL im Cloud-Browser deaktiviert. Keine visuelle Abnahme der 3D-Fahrt, keine echten iPhone-Multitouch- oder FPS-Werte |

Der Vergleich zählt die Änderungssignale der vier Three.js-Attribute für die Fahrtpartikel. Bei 60 pausierten Bildern mit sichtbaren Partikeln sank die Anzahl von 240 auf 0. Bei 15 aktiven Bildern ohne neue Partikel sank sie von 60 auf 30. Das misst keine übertragenen Bytes oder Bildraten.

### Prüfungen wiederholen

Im Projektstamm mit Node.js 24 ausführen. Für den letzten Befehl sind außerdem Python 3, EGL und GLES 3 erforderlich. Das GitHub-Projekt enthält die V43-Prüfungen. Der historische Gesamtlauf setzt den vollständigen Sites-Quellstand mit älteren Werkstattdateien voraus.

```sh
node --test tests/v43-*.test.mjs
node scripts/v43/check_mobile_models.mjs
python3 scripts/check-v43-glsl.py
```

### Abnahme auf dem iPhone

1. TESTVERSION 43 im Hauptmenü prüfen. Fragezeichen antippen. Das Menü soll offen bleiben.
2. Im freien Spiel fein lenken, gleichzeitig boosten, pausieren und fortsetzen. Nach dem Loslassen darf keine Eingabe hängen bleiben.
3. Schaum bei normaler Fahrt, Boost und Landung vergleichen. Bleiben Hindernisse klar sichtbar und wirkt die Bewegung flüssig?
4. Story und Deep Dive prüfen. Nach dem Auftauchen müssen Lenkung und Schutzanzeige wieder stimmen. In der Garage und auf den Karten darf kein Fortschritt fehlen.

## Auslieferung

- Sites-Revision 27, Quellcommit `df7e81200601f354d8a855f0b00ac50e1bbfdc2a`
- Spielverzeichnis `dist/v43` mit Git-Baum `3988ce55f93dd8f1fa6fd2754eb520e3fc19765d`
- Unverändertes Spielverzeichnis `dist/v42` mit Git-Baum `02999629ac341fe3671c702db055bd81b45dc565`
- Keine neuen externen Abhängigkeiten oder fremden Assets. Die Three.js-Lizenz bleibt unter [dist/LICENSE.txt](../dist/LICENSE.txt) erhalten.
