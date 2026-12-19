# Squirrel Splash – Testversion 43

Die freigegebene V42 bleibt unter /v42/ erhalten. Die Testversion unter /v43/ ersetzt Race durch eine deaktivierte Kachel mit Fragezeichen und „In Arbeit“. Auch /v43/race.html führt zurück zum Hauptmenü. Die Rennmodule, Cups und das Training werden in V43 nicht ausgeliefert. Zombie Run öffnet weiterhin die Waldkarte. Der Startpfad / führt zu V43. Der bisherige Prototyp liegt unverändert unter /v21.html.

Die freie Touch-Steuerung, Boost, Pause, Speicherformate, Spielregeln und Modelle bleiben gleich. Die Wellen brechen das Sonnenlicht etwas stärker auf und die Jetskispur variiert zwischen Türkis und Weiß. Die Spiegelung nutzt Hilfsobjekte erneut. Außerhalb von Weltübergängen reicht eine Lichtberechnung pro Bild. Die Effektpartikel aktualisieren die Puffer für Farbe und Größe nur bei neuen Partikeln. In der Pause bleiben auch die Geschwindigkeiten der Tropfen erhalten.

## Prüfung vor der Auslieferung

- 312 von 312 Node-Tests bestanden. Darin sind 27 V43-Tests enthalten, unter anderem für die Menüzustände, die Laufzeit mit simulierten Eingaben, die V42-Kompatibilität und die Partikelbewegung.
- Acht von acht Modellen im separaten Ladetest bestanden. Wasser und Himmel wurden mit GLES 3 kompiliert und verknüpft.
- Bei 60 pausierten Bildern mit sichtbaren Effekten wurden in V42 insgesamt 240 Pufferänderungen signalisiert, in V43 keine. Über 15 aktive Bilder ohne neue Partikel sank der Wert von 60 auf 30. Das sind Zähler von Three.js, keine FPS-Messung.
- Die lokale Browser-Vorschau war nicht erreichbar. Den Veröffentlichungsnachweis und den aktuellen Geräteteststatus enthält docs/V43_RELEASE.md im GitHub-Projekt. Auf dem iPhone besonders die inaktive Kachel, Lenken und gleichzeitigen Boost, Pause und Fortsetzen, Schaum beim Sprung und die Rückkehr aus Deep Dive prüfen.

Die V42- und V43-Spielverzeichnisse haben die Git-Baum-IDs 02999629ac341fe3671c702db055bd81b45dc565 und 3988ce55f93dd8f1fa6fd2754eb520e3fc19765d.
