# Squirrel Splash – Testversion 54

22. Dezember 2026

[V54 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v54/) · [Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) · [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v54/?boss=1) · [Riesenkrake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v54/?boss=2) · [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v54/?boss=3) · [Käpt’n Knackschere](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v54/?boss=4)

## Sammy 2.0

Sammy fährt mit kupferfarbenem Fell, einer blauen Schwimmweste und seinem neuen Jetski durch alle vier Welten. Beim Countdown trägt er die Brille auf der Stirn, bei Fahrt vor den Augen. In der Kurve lehnt er sich mit dem Jetski zur Seite. Beim Sprung hebt er die Pfote und dreht den Kopf. Die Bewegung seines Schwanzes folgt Kurve, Boost und Sprung.

In der Garage zeigt „Sunny Splash“ die blau-weiße Originallackierung. Wer schon eine andere Lackierung ausgewählt hat, behält sie. Die Steuerung, die Trefferflächen und die goldene Menünuss bleiben erhalten.

## Nach dem letzten Herz

Im freien Spiel beginnt der nächste Versuch nach einem Countdown mit drei Herzen und voller Boost-Anzeige.

| Niederlage | Wiedereinstieg |
| --- | --- |
| Auf der Strecke | Anfang der aktuellen Karte |
| Gegen Hai, Riesenkrake oder Sumpfkönig | Beginn desselben Kampfs mit fünf Boss-Lebenspunkten |
| Gegen Käpt’n Knackschere | Beginn des Krabbenkampfs mit zehn Boss-Lebenspunkten |
| Nach dem Sieg über die Krabbe | Beginn der Endlosfahrt ohne neuen Krabbenkampf |

Die Punkte, Eicheln, Sprünge und Fahrzeit vor dem Abschnitt bleiben erhalten. Was im fehlgeschlagenen Abschnitt hinzugekommen ist, zählt beim Wiederholen nicht erneut zum Lauf. Der Multiplikator startet bei eins. Rekorde, insgesamt gesammelte Eicheln und freigeschaltete Lackierungen bleiben gespeichert. Wiederholungen zählen nicht als zusätzliche Runden.

„Neue Runde“ beginnt wieder bei den Florida Keys. Der Wiedereinstieg gilt für den laufenden Versuch bis zum Verlassen oder Neuladen des Spiels. Die Story behält ihre eigene Fortschrittsregel. Der Deep Dive behält seine eigenen Herzen. Die Boss-Direktlinks ändern keine gespeicherten Rekorde.

## Technische Umsetzung

Die mobile Fassung nutzt die Geometrie der freigegebenen 3D-Vorschau mit reduzierter Detaildichte, vorab berechneten Schatten und Animationen über 14 Gelenkmatrizen. Die Geometrie umfasst 64.339 Dreiecke und belegt komprimiert 927.524 Byte. Das Modell hängt als separates Objekt am bisherigen Jetski. Kann die komprimierte Datei nicht geladen werden, bleibt das bisherige prozedurale Ersatzmodell aktiv.

Die Prüfroutinen simulieren den Spielablauf und Eingaben mit echter Three.js-Geometrie. Sie prüfen alle vier Karten und Kämpfe, mehrere Niederlagen, den Übergang nach einem wiederholten Bosskampf und die Endlosfahrt. Die drei sichtbaren Spielphasen Vorbereitung, Fahrt und Kampf verwenden dieselbe Figur. Die Grafikprogramme wurden separat mit OpenGL ES 3 geprüft. Der Test auf einem realen iPhone steht aus.

Insgesamt bestanden 1.125 automatisierte Tests, die Prüfungen der acht mobilen Modelle und die fünf Shader-Prüfungen.
