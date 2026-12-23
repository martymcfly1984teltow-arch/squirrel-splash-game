# Squirrel Splash – Testversion 56

23. Dezember 2026

[Raketenflug testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/?flug=1) · [V56 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/) · [V56 fürs iPhone](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v56/)

Im freien Spiel erscheint der Tunnel wie bisher nach 30 Sekunden auf den Florida Keys. Über den Wolken hat Sammy jetzt volle 30 Sekunden. Aufstieg, Pause und Rückflug zählen extra. Mit dem Finger in alle Richtungen steuern. Neun goldene Ringe kommen in dichterer Folge auf Sammy zu. Jeder durchflogene Ring erhöht das Tempo um zwei Stufen bis zum Maximum von sechs. Eine braune Eichel zählt eine Stufe. Die Gewitterwolke kostet eine Stufe und bremst kurz. Herzen bleiben erhalten. Bei vollem Tempo kann Sammy in den letzten vier Sekunden die goldene Eichel fangen und einmalig 50 Eicheln gewinnen.

Der direkte Testflug beginnt nach dem Countdown mit dem Start im Tunnel. Nach der Landung lässt er sich wiederholen. Er speichert keine Punkte oder Fortschritte. Der feste iPhone-Link installiert das vollständige Spiel mit dem Sammy-Symbol „v56“. V55 bleibt unter seinem bisherigen Link verfügbar.

## Grafik und Leistung

Die Ringe haben eine dreidimensionale Form mit bewegten Goldreflexen. Das Loch hat denselben Radius wie die Trefferfläche. Beim Durchflug wachsen sie im Blickfeld und goldene Funken fliegen nach außen. Bei reduzierter Bewegung bleiben Treffer und Wertung erhalten, der Effekt fällt dezenter aus.

Das Panorama der Florida Keys ist eine 150.316 Byte große WebP-Datei. Der Abruf beginnt beim Auftauchen des Tunnels oder beim Start des Testflugs. Davor ziehen räumliche Wolkenbänke in unterschiedlichen Abständen vorbei. Der Himmel bleibt bei einem Ladefehler als Farbverlauf sichtbar.

Während des aktiven Flugs setzt die Darstellung von Wasser und Küste aus. Die sieben braunen Eicheln brauchen zusammen fünf statt 35 Zeichenaufrufe. Das Modell von Sammy 2.0, die Gelenke für den Schwanz, die Bewegungen und die Touch-Steuerung sind gegenüber V55 unverändert.

## Prüfungen

Alle 1.319 automatisierten Tests im vollständigen Projekt bestanden. Dazu gehören die simulierte Wischsteuerung, Pause und Rückkehr ins Wasser, der Direktstart sowie die Ringwertung bei 10, 30, 60, 90 und 120 simulierten Bildern pro Sekunde. Alle neun Grafikprogramme ließen sich mit OpenGL ES 3 kompilieren und verknüpfen. Die Flugansicht wurde separat in Hoch- und Querformat mit vereinfachter Materialbeleuchtung geprüft. Die Prüfung der Bildrate auf dem iPhone steht aus.

```sh
node --test tests/v56-flight.test.mjs tests/v56-runtime.test.mjs tests/app-launch.test.mjs
node scripts/v56/check_mobile_models.mjs
python3 scripts/check-v56-glsl.py
```
