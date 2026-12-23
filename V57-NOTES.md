# Squirrel Splash – Testversion 57

23. Dezember 2026

[Alle acht Szenen testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v57/?tiere=1) · [V57 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v57/) · [V57 fürs iPhone](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v57/)

Im freien Spiel und in der Story reagieren Sammy und sein Jetski jetzt auf vier Tiere. Bei einem Treffer verliert Sammy ein Herz. Du kannst sofort weiterlenken, boosten und Eicheln sammeln. Der Schutz nach dem Treffer hält wie bisher zwei Sekunden. Verliert Sammy sein letztes Herz, hält der Lauf an. Nach der Szene erscheint „Game Over“, dann kannst du die Karte mit drei Herzen neu starten oder zur Auswahl zurückkehren.

Der Testlink öffnet für jedes Tier die beiden Varianten „Treffer“ und „Game Over“. Nach jeder Szene kehrst du zur Tierauswahl zurück. Der Test speichert keine Punkte oder Fortschritte. Der feste iPhone-Link führt zum ganzen Spiel mit der Kennzeichnung „v57“ unten rechts im Sammy-Symbol.

## Die vier Begegnungen

| Tier | Treffer mit verbleibenden Herzen | Letztes Herz |
| --- | --- | --- |
| Hai | Der Hai streift Sammy und taucht seitlich ab. Der Jetski schwankt kurz. | Ein Schatten zieht auf. Der Hai schnappt nach Sammy und taucht ab. Der leere Jetski schaukelt im Schaumring. |
| Alligator | Der Alligator schnappt zu. Sterne und Gischt spritzen auf, als Sammy zurückweicht. | Sammy und der Jetski tauchen unter. Der Alligator bleibt an der Oberfläche. |
| Wasserschlange | Die Schlange legt sich um den Lenker. Sammy kurvt ein und schleudert sie seitlich ins Wasser. | Die Schlange umwickelt Sammy und den Jetski und zieht beide unter Wasser. |
| Adler | Der Adler streift Sammys Kopf. Sammy duckt sich und der Adler zieht ab. | Der Adler packt Sammy und trägt ihn davon. Der Jetski kippt ins Wasser. |

## Umsetzung

Die Szenen laufen mit den 3D-Modellen auf der aktuellen Karte. Das Spiel lädt keine Videodateien. Die beiden Bewegungen der Wasserschlange nutzen eine gemeinsame, verformbare Geometrie. Der Jetski und Sammy lassen sich für die Schlussszenen getrennt bewegen. Im normalen Fahrbetrieb bleiben die bisherigen Gelenke, die Schwanzbewegung und das gewählte Design des Jetskis erhalten.

Die regulären Treffer dauern 1,02 bis 1,72 Sekunden. Das Spielende dauert einschließlich Einblendung 3,12 bis 4,12 Sekunden. Bei reduzierter Bewegung verkürzen sich die Szenen, der Kamerazoom und die Sterne entfallen. Die Steuerung und die Zeitfenster zum Ausweichen bleiben gleich. Die Kollisionen im Raketenflug, beim Deep Dive und in den Bosskämpfen sind unabhängig davon.

## Prüfung

Alle 1.397 automatisierten Tests bestanden. Dazu gehören die acht Einzelstarts, Steuerung und Sammeln während eines Treffers, Pausen, Neustart, Schutz vor doppeltem Schaden sowie die Abläufe bei 10, 30, 60 und 120 simulierten Bildern pro Sekunde. Alle neun Grafikprogramme ließen sich mit OpenGL ES 3 kompilieren und verknüpfen. Die Prüfung der mobilen Modelle bestand ebenfalls.

Die Bildkontrolle erfolgte anhand ausgewählter Szenen im Hochformat mit vereinfachter Umgebung und Materialbeleuchtung. Ein vollständiger Browser-Durchlauf und der Test auf einem echten iPhone stehen aus.

```sh
node --test --test-concurrency=4 tests/*.test.mjs
node scripts/v57/check_mobile_models.mjs
python3 scripts/check-v57-glsl.py
```

[Vorherige Fassung V56](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/)
