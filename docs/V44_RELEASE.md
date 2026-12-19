# Squirrel Splash – Testversion 44

[V44 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v44/) · [Vorversion V43](V43_RELEASE.md) · [Meilenstein V42](MILESTONE_V42.md)

Am 19. Dezember 2026 um 16:11 Uhr MEZ als Revision 28 auf der bestehenden Spielseite veröffentlicht. Der Direktlink lieferte HTTP 200 und zeigte „TESTVERSION 44“. Im Testbrowser waren Grafiktreiber und WebGL deaktiviert. Deshalb war dort keine 3D-Fahrt möglich.

## So testest du die Änderungen

Im freien Spiel erscheint der Red Turbo Loop nach 20 Sekunden Fahrzeit, der Deep Dive nach 40 Sekunden. Während der Spezialfahrten pausiert die Hauptuhr. In der Story liegt der erste Zeitpunkt zwischen 20 und 65 Sekunden, der zweite 20 Sekunden später. Die Meldung nennt die aktuelle Spur. Beide Einfahrten können links, in der Mitte oder rechts liegen. Innerhalb derselben Sitzung wechselt die Spur je Spezialfahrt bei jedem Versuch.

- Fahre einmal vorbei und einmal hinein. Eicheln, Bojen, Tiere, Kisten und normale Rampen bleiben Teil der Strecke. Einzelne Hindernisse direkt auf dem neuen Fahrweg gleiten zur Seite. Auch eine verpasste Schanze zieht aus dem Bild.
- Beim Looping fährt Sammy in 2,8 statt 5,6 Sekunden über die Bahn. Am tiefsten Punkt beginnt der Schub für den höheren Sprung. Nach der Landung hält der automatische Boost 1,5 Sekunden lang an. Er verbraucht keine Ladung. Die sechs Eicheln zählen wie bisher.
- Auf der schwarzen Schanze beschleunigt der Jetski automatisch. Nach dem hohen Sprung kippt der Bug nach unten. Die Kamera folgt Sammy durch Gischt und Blasen unter die Oberfläche. Der Strudel dreht sich beim Eintauchen besonders schnell und geht dann in eine gleichmäßige Bewegung über. Die Systemeinstellung für reduzierte Bewegung dämpft den Effekt.
- Während der automatischen Fahrt und unter Wasser verursachen Objekte an der Oberfläche keine Treffer. Im Strudel gelten weiter die eigenen Tauchleben, 4 Sekunden Einführung, 40 Sekunden Spielzeit und 15 goldene Eicheln bei Erfolg. Nach der Rückkehr schützt das Spiel Sammy für 2,5 Sekunden.

## Technische Prüfung

Im vollständigen Projekt bestanden 345 von 345 Node-Tests, davon 33 für V44. Die Tests führen das Spielmodul mit echten Three.js-Modellen und simulierten Eingaben aus. Ein Test verfolgt die Sichtlinie zum Fahrer bei 60 Zeitschritten pro Sekunde auf drei Spurpositionen und drei Bildschirmformaten. Der Renderer ist dabei simuliert. Alle acht mobilen Modelle bestanden die separate Prüfung. Die Shader für Wasser, Himmel, Strudel und die Unterseite der Wasseroberfläche kompilierten und verknüpften sich mit GLES 3.

Die lokale Browservorschau war nicht verfügbar. Auf dem iPhone bleiben der visuelle Eindruck, die Bildrate und das Spielgefühl zu prüfen. Das V43-Spielverzeichnis bleibt unverändert. Der frühere Test der Startumleitung prüft jetzt den V43-Seitentitel. Die Umleitung zur aktuellen Fassung prüft die V44-Testsammlung.

Die V44-Dateien in `dist/v44/` ergeben den Git-Baum `a1df23c65e4846b24504a0a2f938b2519edb3303`. Der Einstieg unter `/` verweist auf `/v44/`. V42 und V43 bleiben unter ihren bisherigen Adressen erreichbar.

## Dateien und Testbefehle

- `dist/v44/index.html` führt Streckenobjekte und Sichtprüfung weiter, wertet Treffer passend zur Phase aus und steuert Kamera, Energie und Ton. Bei einer rechten Einfahrt wird die Bahn gespiegelt. Die Ausfahrt bleibt dadurch in den Lenkgrenzen.
- `dist/v44/special-rules.js` verwaltet Zeit und Zufallsauswahl. `dist/v44/special-visuals.js` enthält die Flugbahnen, den Oberflächenstrudel und den Blick aus dem Wasser. Das Spiel verwendet vorhandene Modelle und eigene prozedurale Effekte ohne zusätzliche Medien oder Abhängigkeiten.
- Die Startdateien, die Versionsanzeigen in `race.html` und `zombie.html` sowie die Dokumentation sind aktualisiert. Steuerung, Speicherformate und die gesperrte Kachel „? / In Arbeit“ bleiben erhalten.

Im vollständigen Projekt lassen sich die Prüfungen so wiederholen.

```sh
node --test tests/*.test.mjs
node --test tests/v44-*.test.mjs
node scripts/v44/check_mobile_models.mjs
python3 scripts/check-v44-glsl.py
```

Der letzte Befehl benötigt EGL und GLES 3. Im Kameratest prüfen die Sichtstrahlen die Schanzengeometrie und die Position des Fahrers. Die endgültige Beurteilung von Sprunghöhe, Kameratempo, Gischt, Sicht unter Wasser und Bildrate erfolgt auf dem iPhone.
