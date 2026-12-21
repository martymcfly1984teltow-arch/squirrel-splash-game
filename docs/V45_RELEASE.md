# Squirrel Splash – Testversion 45

[V45 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v45/) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

## Spieltest

- Im freien Spiel erscheint die schwarze Schanze nach 40 Sekunden Fahrzeit. Halte den Finger schon bei der Anfahrt auf dem Bildschirm. Lenke beim Absprung und ziehe ihn beim Eintauchen diagonal weiter. Du kannst direkt sammeln. Die vier Sekunden Wartezeit entfallen. Die 40 Sekunden im Strudel bleiben vollständig erhalten.
- Die Eicheln folgen einander auf einer gemeinsamen, nach innen laufenden Spirale. Gefahren haben darin einen eigenen Platz mit größerem Abstand. Die erste Eichel kommt Sammy beim Eintauchen entgegen. Danach musst du in die Reihe lenken, bevor die Eicheln in die Tiefe sinken.
- Das Extra-Leben erkennst du an zwei roten Eicheln mit einer gemeinsamen Herzspitze. Es füllt ein Leben bis zum bisherigen Maximum von drei auf. Die schwimmende Babyschildkröte trägt einen gelben Blitz auf dem Panzer und lädt den Boost um 40 Prozentpunkte bis maximal 100 Prozent auf.
- Die Everglades sind die dritte Welt. An der Oberfläche und im Strudel gibt es dort als Tiergefahren nur Alligatoren und grüne Wasserschlangen. Die Schlangen schwimmen in einer S-Bewegung. TNT bleibt erhalten. In den übrigen Welten bleibt die Tierauswahl unverändert.

## Umsetzung und Prüfung

Die Steuerung behält beim Wechsel die laufende Fingerbewegung bei. Das Spiel trennt den Boost von der Lenkung und gibt die Eingabe bei Pause, Abbruch oder Neustart frei. Die Bonusobjekte nutzen weiter die bisherigen Regeln. Ihre neuen 3D-Modelle und die Wasserschlange entstehen im Spiel aus eigener Geometrie. Die Körperwelle der Schlange bewegt sich vom Kopf zum Schwanz.

Im vollständigen Projekt bestanden 387 von 387 automatisierten Tests, darunter 38 V45-Tests und vier Web-App-Prüfungen. Geprüft wurden unter anderem die durchgängige Geste, das sofortige Sammeln, die Reihenfolge aller Objekte über 40 Sekunden in vier Schwierigkeitsstufen, die Bonuswerte und die Tierauswahl. Auch die acht bestehenden Mobilmodelle und vier Shaderprüfungen mit GLES 3 bestanden.

Die Laufzeittests verwenden reale Three.js-Geometrie und einen simulierten Renderer. Die neuen Modelle wurden zusätzlich aus zwei Kamerawinkeln separat betrachtet. Die lokale Browservorschau war nicht verfügbar. Die visuelle Beurteilung der Fahrt und der Steuerung auf dem iPhone steht aus.

Der V45-Spielbaum ist `55ce28b1571354519e1b10fdd3e5f7fdaafa6db2`. Der Einstieg und die Web-App verweisen auf V45. Die bisherigen Versionen und das Speicherformat bleiben erhalten.

## Veröffentlichung am 21. Dezember 2026

Die Spielseite meldete HTTP 200 und zeigte „TESTVERSION 45“. Auf der App-Seite führt „Jetzt spielen“ zur selben Version. Der Testbrowser meldete deaktiviertes WebGL. Die Darstellung während der Fahrt und die Bedienung auf einem echten iPhone sind daher noch offen.

Der [App-Link](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) enthält auch die Anleitung für den Home-Bildschirm. Ein bereits gespeichertes Symbol kann noch die vorige Version starten. In diesem Fall die App-Seite erneut hinzufügen. Die [Testversion 44](V44_RELEASE.md) bleibt zum Vergleich erhalten.
