# Squirrel Splash – Raketenflug V58

23. Dezember 2026

[Raketenflug testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v58/?flug=1) · [Testflug mit FPS](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v58/?flug=1&debug=1) · [V58 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v58/) · [V58 fürs iPhone](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v58/)

## So fliegst du die Strecke

Im freien Spiel erscheint der Raketentunnel auf den Florida Keys nach 30 Sekunden. Im Testflug geht es direkt zum Tunnel. Lenke mit einem Finger in alle Richtungen. Die 40 Sekunden starten oben über den Wolken. Start, Pause und Landung zählen separat. Auf dem Wasser läuft die Karte an der bisherigen Stelle weiter.

- **Goldringe** – Der erste kommt nach 3,4 Sekunden, der letzte nach 35,18 Sekunden. Die Abstände sinken von 2,7 auf 1,7 Sekunden. Eine dünne goldene Kontur kündigt den nächsten Ring an.
- **Turbo** – Jeder Ring füllt zwei der sechs Tempofelder und gibt 1,15 Sekunden Schub. Triffst du die inneren 55 Prozent des Öffnungsradius, bekommst du 1,65 Sekunden stärkeren Schub. Die nächsten zwei Serientreffer erhöhen die Stärke noch etwas. Auch bei voller Anzeige bleibt der Schub spürbar.
- **Gewitter** – Zwei kurze Blitze bleiben an der Wolke. Wer sie berührt, verliert ein Tempofeld und wird für 0,65 Sekunden gebremst. Sammy behält alle Herzen. Ein verfehlter Ring unterbricht die Serie.
- **Ziel** – Jede braune Eichel füllt ein Tempofeld. Ab Sekunde 36 kannst du die goldene Eichel bei vollem Tempo einmal für 50 zusätzliche Eicheln einfangen. Zum Schluss zeigt der Testflug die Treffer, die beste Serie und die gesammelten Eicheln.

## Grafik und Steuerung

Das Panorama der Florida Keys, Sammy 2.0 und seine Schwanzbewegung bleiben erhalten. Die Steuerung reagiert sofort. Der Jetski neigt sich weich in die Kurven. Die beiden Düsen hinterlassen beim Beschleunigen türkise Spuren. An den Seiten markieren 14 Leuchtpylonen und zwei geschwungene Lichtbänder die Strecke. Bei reduzierter Bewegung bleiben die Seiten ruhig und die Blitze entfallen.

Beide Lichtbänder teilen sich einen Zeichenaufruf. Alle Pylonen zusammen brauchen einen weiteren. Die seitlichen Wolken bestehen aus 23.040 statt 51.840 Dreiecken. Ihre einzelnen Formen und Drehungen werden vorab berechnet. Die Berechnung der Ringtreffer berücksichtigt den Moment des Durchflugs auch zwischen zwei angezeigten Bildern.

## Messung auf dem iPhone

Der [Testflug mit Anzeige](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v58/?flug=1&debug=1) speichert keinen Fortschritt. Der [Messmodus im ganzen Spiel](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v58/?debug=1) verwendet den gewohnten lokalen Spielstand. Die normalen Links laden die Messfunktion nicht.

Tippe unten rechts auf die FPS-Anzeige. Das Spiel pausiert, wenn gerade ein Lauf aktiv ist. Du kannst den Bericht kopieren, schließen und über „Weiterfahren“ fortsetzen. Die Messwerte bleiben lokal. Sie werden weder versendet noch dauerhaft gespeichert.

Die Anzeige aktualisiert sich etwa zweimal pro Sekunde. Der Bericht trennt den gesamten aktiven Lauf von der reinen Flugzeit. Er nennt die durchschnittliche Bildrate, das längste Bild und die Zahl der Bilder über 34 Millisekunden. Hinzu kommen die Renderauflösung, die Zeichenaufrufe und Dreiecke des letzten Spielbilds sowie eventuelle Fehler. Das sind Messwerte der Bildausgabe im Browser. Die tatsächliche GPU-Auslastung wird nicht erfasst.

## Prüfung

Alle 1.487 automatisierten Tests bestanden. Die Tests decken unter anderem 10, 30, 60, 90 und 120 simulierte Bilder pro Sekunde, Wechsel der Ausrichtung, Start, Pause, Rückkehr zur Karte und den Schutz des Spielstands im Testflug ab. Eine durchgehende simulierte Touch-Geste erreichte alle 16 Ringmitten und die goldene Eichel in drei Bildschirmformaten.

Alle 14 Grafikprogramme wurden mit OpenGL ES 3 kompiliert und verknüpft. Die Modellprüfung für Sammy und die Tiere bestand ebenfalls. Für die Bildkontrolle wurden einzelne 3D-Szenen mit vereinfachter Beleuchtung im Hoch- und Querformat gerendert. Ein vollständiger Browser-Durchlauf und echte Messungen auf dem iPhone stehen noch aus.

```sh
node --test --test-concurrency=4 tests/*.test.mjs
node scripts/v58/check_mobile_models.mjs
python3 scripts/check-v58-glsl.py
```

[Vorherige Fassung V57](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v57/)
