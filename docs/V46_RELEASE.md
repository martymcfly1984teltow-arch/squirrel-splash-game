# Squirrel Splash – Testversion 46

[V46 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v46/) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

## Spieltest am 21. Dezember 2026

1. Starte „Freies Spiel“ in den Florida Keys. Nach 30 Sekunden Fahrzeit erscheint einmal ein kurzer Tunnel mit leuchtenden Ringen und einem Raketensymbol. Die Meldung nennt die Spur. Fährst du daran vorbei, geht die Wasserfahrt normal weiter.
2. Fahre in die Öffnung. Zwei Triebwerke bringen Sammy mit seinem Jetski über die Wolken. Der Countdown beginnt oben bei 15 Sekunden. Ziehe den Finger nach links, rechts, oben, unten oder diagonal. Jede eingesammelte braune Eichel zählt für den normalen Spielstand und die Flugausbeute. Neue Eicheln erscheinen in freien Bereichen.
3. Nach dem Countdown fliegt Sammy zurück, setzt auf dem Wasser auf und hat kurz Kollisionsschutz. Die Uhr der Karte läuft an der vorherigen Stelle weiter. Die Flugzeit und die beiden Animationen verbrauchen keine Fahrzeit. Story und spätere Karten haben keinen Raketentunnel.
4. Fahre bei 40 Sekunden Fahrzeit in den Deep Dive. Die Objekte kommen einzeln aus der Tiefe in der Mitte und ziehen auf einer Spirale zum Rand. Lenke schon während des Sprungs weiter. Die erste Eichel bleibt direkt erreichbar.
5. Achte auf die abgerundete Unterseite des roten Eichelherzens und die Babyschildkröte an der Wasseroberfläche. Ihr Kopf und die vier Flossen bewegen sich. Auf dem Panzer sitzt der gelbe Blitz. Leben und Boost funktionieren wie zuvor. Die grüne Wasserschlange in den Everglades bleibt unverändert.

## Prüfung

Im vollständigen Projekt bestanden alle 428 automatisierten Tests, einschließlich 41 Prüfungen für V46 und vier Prüfungen der Web-App. Die Tests simulieren unter anderem das Verpassen des Tunnels, den 15-Sekunden-Countdown mit Pause, das Sammeln per Touch, die Landung und einen Orientierungswechsel. Die Kameraprüfungen decken drei Einfahrtsspuren ab. Für den Deep Dive wurde die Reihenfolge der Objekte über 40 Sekunden in vier Schwierigkeitsstufen geprüft.

Auch die Prüfungen der acht Mobilmodelle und der vier Shader mit GLES 3 waren erfolgreich. Die Laufzeittests verwenden reale Three.js-Geometrie und einen simulierten Renderer. Die Formen der neuen Modelle und die Kameraperspektive wurden zusätzlich an separaten Projektionen kontrolliert. Die lokale Browservorschau war nicht verfügbar. Eine echte 3D-Fahrt auf dem iPhone und die Installation auf dem Home-Bildschirm stehen noch aus.

Die Spielversion liegt unter `dist/v46/`. Die Startseiten und das Manifest verweisen darauf. V45 und das bisherige Speicherformat bleiben erhalten.

## Veröffentlichung

Der öffentliche Link meldete HTTP 200 und zeigte „TESTVERSION 46“. Die [App-Seite](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) führt über „Jetzt spielen“ zu V46 und bietet „Spiel teilen“ sowie „Link kopieren“. Der Testbrowser meldete deaktiviertes WebGL. Der Abgleich des Pakets bestätigte die Inhalte aller 63 Dateien aus V46, App und Startseite. Der Git-Spielbaum von V46 ist `8d77d40aa4a764bc0d2339259d2569a31f067071`.

[Anleitung fürs iPhone](WEB_APP.md) · [Spiel und Steuerung](GAME_PROTOTYPE.md) · [Vorgänger V45](V45_RELEASE.md)
