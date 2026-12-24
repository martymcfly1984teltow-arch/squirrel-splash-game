# Squirrel Splash V60 – Regenbogen-Eichel und Gewitterflug

24. Dezember 2026

[V60 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v60/) · [Regenbogen-Eichel testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v60/?regenbogen=1) · [Raketenflug testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v60/?flug=1) · [V60 fürs iPhone](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v60/)

## Auf dem Wasser

Die neue Eichel trägt ein Regenbogenmuster, einen goldenen Rand und vier kleine Glanzsterne. Sie ist 34 Prozent größer als die gewöhnlichen Eicheln. Die Farbe sitzt auf dem 3D-Modell und dreht sich beim Schaukeln mit.

Jede vollständige Karte bekommt genau zwei Chancen. Die erste kommt früh, die zweite nach den Sonderfahrten. Zeitpunkt und Spur werden neu ausgelost. Belegte Spuren bekommen dabei einen Nachteil. Auch eine verpasste Eichel zählt als eine der zwei Chancen. Im Endlosabschnitt nach dem Krabbenkampf kommt kein drittes Paar hinzu. Ein Neustart ab Kartenanfang lost die beiden Chancen neu aus. Wer direkt beim Boss neu startet, bekommt die Wasserstrecke erst wieder auf der nächsten Karte.

| Situation | Verhalten |
| --- | --- |
| Einsammeln | Sammy berührt die Eichel oder kommt mit aktiviertem Magneten in Reichweite. |
| Tempo | Der normale Boost erreicht rund 101 km/h. Die Regenbogen-Eichel verdoppelt diesen Wert auf rund 202 km/h, ohne die Boost-Energie zu verbrauchen. |
| Schutz | Auf dem Wasser kosten Tiere, Adler und TNT während des Bonus kein Herz. |
| Anzeige | Die Boost-Taste zeigt die restlichen Sekunden und eine farbige Leiste. Hinter dem Jetski entsteht eine Regenbogenspur. |
| Spielpause oder Sonderfahrt | Die Restzeit bleibt stehen. Looping, Raketenflug und Deep Dive behalten ihre eigenen Bewegungen und Regeln. |
| Nach 20 Fahrsekunden | Der Bonus endet und die Herzen werden einmalig auf drei aufgefüllt. Der normale Boost lässt sich wieder verwenden. |

Die erste Reihe der regulären Wasserobjekte erscheint bei normalem Tempo sechs Sekunden vor Sammy. Die Berechnung verwendet 84 Einheiten Entfernung bei 14 Einheiten pro Sekunde. Die restlichen Reihen werden erst nach dem Überqueren dieser Grenze sichtbar. Red Turbo Loop und Deep Dive behalten rund 7,4 Sekunden Vorlauf. Die Vorschaudauer sinkt bei höherem Tempo.

## Raketenflug

Die ersten beiden Ringe haben jeweils eine Gewitterwolke. An zehn der weiteren Ringe gibt es auf der anderen Seite eine kleinere zweite Wolke mit zeitversetztem Blitz. Dadurch steigt die Gesamtzahl von 16 auf 26. Ein Treffer bremst Sammy kurz und kostet höchstens eine Tempoeinheit. Er verliert kein Herz. Mit reduzierter Bewegung bleiben die Warnzeichen sichtbar und die Blitze ruhen. Die 16 Ringe, die 40 Sekunden Flugzeit und die Jagd nach der goldenen Eichel bleiben erhalten.

## Grafik und Bildrate

- Die Wasserringe unter normalen Eicheln teilen sich einen Zeichenaufruf. Bewegliche Objekte jenseits der Sichtgrenze werden für die Darstellung übersprungen.
- Wenn die Bildrate einbricht, reduziert das Spiel die interne Auflösung. Nach rund sechs ruhigen Sekunden kann sie schrittweise wieder steigen. Berührungsflächen und Kollisionsregeln bleiben gleich.
- Die aufwendige Spiegelung läuft auf schnellen Bildschirmen mit maximal zwölf Aktualisierungen pro Sekunde. Die Bewegung von Sammy läuft davon unabhängig. Die feinen Wasserreflexe werden bei hohem Tempo geglättet und die Gischt greift die Lichtfarbe der jeweiligen Karte auf.
- Während der Pause ruht die 3D-Ausgabe nach dem ersten Bild. Bei einer Drehung des Geräts wird die Ansicht neu berechnet. Sammy 2.0, Schwanzbewegung und Steuerung bleiben erhalten.

## Selbst testen

1. Im [Regenbogen-Test mit FPS](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v60/?regenbogen=1&debug=1) auf „Regenbogen testen“ tippen und in der Mitte bleiben. Die erste Eichel kommt nach etwa sechs Fahrsekunden. In einem normalen Lauf variiert auch die erste Spur.
2. Auf das Tempo und die Sekundenanzeige achten. Kurz pausieren und prüfen, dass der Countdown erst bei der Weiterfahrt fortgesetzt wird.
3. Im [Testflug mit FPS](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v60/?flug=1&debug=1) bis zum dritten Ring fliegen. Dort erscheint das erste Wolkenpaar. Auch im Querformat durch den Ring steuern.
4. Ein Tipp auf die FPS-Anzeige pausiert das Spiel und öffnet die lokalen Messwerte für Lauf, Regenbogen-Boost und Flug. Beide Testlinks lassen den gespeicherten Fortschritt unverändert.

Das [iPhone-Symbol für V60](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v60/) trägt die Versionsnummer unten rechts. Frühere versionierte Links bleiben erhalten.

## Prüfstand

Der Gesamtlauf mit 1.670 Tests und drei weitere Prüfungen der lokalen FPS-Anzeige waren erfolgreich.

Vier simulierte Fahrten bis zum jeweiligen Boss erreichten je zwei Regenbogen-Eicheln mit jeweils 20 aktiven Fahrsekunden. Die Simulation lenkte Sammy gezielt auf die Eicheln und Sonderfahrten und schützte ihn außerhalb der Messung vor vorzeitigem Ausscheiden. Weitere Prüfungen decken Treffer, Neustart, Pausen, verpasste Eicheln, unterschiedliche Bildschirmformate und die Erholung der Renderauflösung ab.

16 Shaderpaare wurden mit GLES 3 kompiliert und verknüpft. Die Geometrie, die Gelenke von Sammy und die Tiermodelle wurden geprüft. Separate 3D-Proben zeigen die Regenbogen-Eichel und das erste Wolkenpaar. Die Browser-Vorschau war nicht verfügbar. Bildrate und Darstellung auf einem echten iPhone stehen noch aus.
