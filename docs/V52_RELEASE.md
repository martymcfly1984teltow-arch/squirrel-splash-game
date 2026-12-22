# Squirrel Splash – Testversion 52

22. Dezember 2026

[V52 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/) · [Krabbe direkt testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=4) · [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=3) · [Krake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=2) · [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/?boss=1) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/)

## Auswahlmenü und Kartenwechsel

Im Auswahlmenü treibt eine einzelne goldene Eichel auf dem Wasser. Sie schaukelt mit den Wellen und wirft einen goldenen Schimmer auf die Oberfläche. Die Kacheln und die Küstenlandschaft bleiben an ihrem Platz. Beim Countdown übernimmt Sammy wieder auf dem Jetski.

Nach den ersten drei Bosskämpfen bleiben die zehn Sekunden freie Fahrt erhalten. Die Meldung „Neue Welt · freie Fahrt ohne Hindernisse“ entfällt. Oben links siehst du weiterhin, auf welcher Karte du fährst.

## Nach dem ersten Big Boss

Mit dem letzten Treffer auf die Perle von Käpt’n Knackschere beginnt die Siegesanimation. Nach drei Sekunden geht die Fahrt auf Gulf Coast Sunset weiter. Fünf Sekunden nach dem Treffer erscheint einmalig **„to be conti-Nut“** in der Bildschirmmitte. Der Schriftzug blendet innerhalb von drei Sekunden sanft ein und wieder aus. Du kannst die ganze Zeit weiterlenken. Bei einer Pause hält die Zeit für den Schriftzug an.

## Zum Ausprobieren

Wähle im Direktlink „Krabbe testen“. Der Test beginnt mit drei Herzen und lässt gespeicherte Rekorde und Fortschritte unverändert. Die vier Schnellstarts und das normale Spiel nutzen denselben Kampfablauf.

## Prüfungen

Alle 902 automatisierten Tests bestanden. Zusätzlich wurden die acht mobilen Modelle geprüft und die vier Shader-Programme für Wasser, Himmel, Strudel und Unterwasseransicht mit GLES 3 kompiliert und verknüpft.

Die Tests decken den Wechsel zwischen Menü und Spiel, die Position des 3D-Modells in sieben Bildschirmformaten, alle drei Überfahrten und den Zeitpunkt der Einblendung einschließlich Pause ab. Die Prüfung der Bildaufteilung beruht auf der Projektion der 3D-Geometrie. Die Browservorschau war nicht verfügbar. Ein Test auf einem echten iPhone steht aus.

## Nachvollziehbare Tests

- `node --test tests/*.test.mjs` führt die Tests aller enthaltenen Versionen aus.
- `node scripts/v52/check_mobile_models.mjs` prüft die acht mobilen Modelle.
- `python3 scripts/check-v52-glsl.py` prüft die Shader mit GLES 3.
- Der Laufzeittest spielt die vier Kämpfe mit simulierten Eingaben. Nach dem letzten Treffer auf die Krabbe ist der Schriftzug bei 4,95 Sekunden verborgen, bei 5,00 und 7,95 Sekunden vorhanden und bei 8,00 Sekunden wieder verschwunden. Neun Sekunden Pause während der Anzeige ändern die Restdauer nicht.
- Die Projektion nutzt sieben Formate von 320 × 568 bis 768 × 1024 einschließlich zweier Querformate. Der Test prüft die Position zu je sieben Zeitpunkten. Die Kacheln und die Bestleistungsanzeige stimmen im HTML mit V51 überein.

## Veröffentlichung

Die Spielseite nutzt Revision 37. Alle 78 Dateien der neuen Version, des App-Ordners und der Startseite im Veröffentlichungspaket stimmen mit dem geprüften Stand überein. [V51](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v51/) bleibt separat spielbar.
