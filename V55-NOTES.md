# Squirrel Splash – Testversion 55

23. Dezember 2026

[V55 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v55/) · [Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v55/) · [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v55/?boss=1) · [Riesenkrake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v55/?boss=2) · [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v55/?boss=3) · [Käpt’n Knackschere](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v55/?boss=4)

## Sammy-Symbol mit Versionsnummer

Seit dem 23. Dezember 2026 trägt das Sammy-Symbol unten rechts die Versionsnummer. [V55 fürs iPhone](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v55/) bleibt an V55 gebunden. Auch die Schaltflächen zum Teilen und Kopieren auf dieser Seite geben den festen Link weiter. [Die allgemeine Einrichtungsseite](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) folgt der jeweils aktuellen Fassung.

Für jede neue Testversion zuerst die Spielseiten bereitstellen und `start_url` in `dist/app/manifest.webmanifest` aktualisieren. Dann `node scripts/icon/release.mjs` mit ImageMagick 7 und DejaVu Sans Bold Oblique ausführen. Das Skript erstellt aus dem unveränderten Sammy-Motiv drei nummerierte Symbole, die feste Einrichtungsseite und ihr Manifest. Es aktualisiert die Verweise auf den Spielseiten und der allgemeinen Einrichtungsseite. Frühere Versionsordner bleiben erhalten. Mit `node --test tests/app-launch.test.mjs` die Links vor der Veröffentlichung prüfen.

## Drei Kacheln im Hauptmenü

„Freies Spiel“ nimmt die ganze obere Reihe ein. Story und Zombie Run teilen sich die zweite Reihe. Die goldene Nuss, die Bestleistung und „Fortschritt & Jetskis“ bleiben an ihrem Platz.

In V54 war „? In Arbeit“ eine deaktivierte Schaltfläche. Die Datei für die frühere Race-Adresse leitete nur noch zum Hauptmenü weiter. V55 enthält weder diese Route noch reservierten Platz, Rennlogik, Training oder Cups. Der Race-Modus ist aus der weiteren Planung gestrichen. Die Rennstrecken früherer Testversionen bleiben im Archiv. Beim Start von V55 werden sie nicht abgerufen. „Lagoon Racer“ bleibt eine freischaltbare Jetski-Lackierung.

## Was das freie Spiel jetzt spart

| Vergleich unter gleichen Bedingungen | V54 | V55 |
| --- | ---: | ---: |
| Komprimierte 3D-Modelldateien beim Öffnen des Menüs ohne Cache | 2.759.426 Byte | 927.524 Byte |
| Komprimierte Modelldateien bis einschließlich Florida Keys | 2.759.426 Byte | 1.459.351 Byte |
| Komprimierte Modelldateien für alle vier Karten zusammen | 2.759.426 Byte | 2.536.724 Byte |
| Geometriepuffer für die Küsten aller vier Karten | 89.770.752 Byte | 28.547.952 Byte |
| Zeichenaufrufe für sieben braune Eicheln pro Durchgang ohne Wasserringe | 35 | 5 |

Die Dateigrößen gelten für die Modelle allein. Das Menü lädt nur Sammy 2.0 als komprimiertes Modell. Die Tiere folgen beim Countdown und beim Kartenwechsel. Die Everglades brauchen keinen Hai. Ein bereits geladenes Tier wird bei einem neuen Versuch wiederverwendet.

Die Küsten speichern gemeinsam genutzte Eckpunkte einmal. Alle 935.112 Dreiecke der geprüften Küstengeometrien stimmen nach dem Auflösen der Indizes einschließlich Positionen, Normalen und Texturkoordinaten mit V54 überein. Außerhalb der Überblendung muss die Grafik nur die aktive Küste aktualisieren. Eicheln gleicher Sorte teilen sich Zeichenaufrufe. Positionen, Glanzpunkte, Bewegung, Wert und Sammelprüfung bleiben pro Eichel getrennt.

Die neue Fassung verwendet die vorhandenen Modelle, Tondateien und Kartenbilder aus dem unveränderten V54-Verzeichnis. Für V55 kommen im Spielordner 442.534 Byte an HTML, CSS und JavaScript hinzu. Das ist der zusätzliche Platz auf dem Server. Die historischen Spielversionen werden nicht als Paket an das Gerät übertragen.

## Prüfung

Alle 1.247 automatisierten Tests der Versionsreihe bestanden. Die Spielsimulation nutzt die echte Three.js-Geometrie und einen simulierten Renderer. Sie prüft unter anderem die Ladereihenfolge, die drei Kacheln, Übergänge, Magnet, Spezialmanöver und Neustarts mit drei Herzen. Sammy 2.0, die sechs benötigten Tiermodelle und fünf Grafikprogramme wurden separat geprüft. Der Vergleich misst Puffergrößen und Zeichenaufwand. Die tatsächliche Bildrate auf dem iPhone ist noch offen.

Zur Wiederholung der Messungen und Tests im Projektordner

```sh
node scripts/v55/measure.mjs
node scripts/v55/check_mobile_models.mjs
python3 scripts/check-v55-glsl.py
node --test --test-concurrency=4 tests/*.test.mjs
```
