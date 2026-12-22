# Squirrel Splash – Testversion 53

22. Dezember 2026

[V53 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/) · [Teilen und als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) · [Krabbe](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=4) · [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=3) · [Krake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=2) · [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v53/?boss=1)

## Küste und Adlerjagd

Die Aliens an den Ufern sind auf allen vier Karten entfernt. Die goldene Eichel und das kleine UFO im Auswahlmenü bleiben erhalten.

Der Adler und sein Schatten sind jetzt schon **2,65 Sekunden vor dem roten Ausrufezeichen** zu sehen. Das gibt dir eine zusätzliche Sekunde, um dich auf den Sturzflug vorzubereiten. Beim Ausrufezeichen legt der Adler die Angriffsspur fest. Du hast wie bisher eine Sekunde, um nach links oder rechts auszuweichen oder kurz den Boost zu drücken.

## Sammy auf dem Home-Bildschirm

Das Symbol zeigt das hochgeladene „Squirrel Splash“-Motiv mit Sammy auf dem blauen Jetski. Die Einrichtungsseite, das Spiel und die Linkvorschau verwenden dasselbe Bild. Öffne [die Einrichtungsseite](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) in Safari und wähle „Teilen“ und „Zu Home-Bildschirm hinzufügen“. Falls dein altes Symbol noch das vorige Bild zeigt, füge die Seite erneut hinzu. Prüfe deinen Spielstand im neuen Startfenster, bevor du ein altes Symbol entfernst.

## Prüfungen

Alle 1.009 automatisierten Tests bestanden. Zusätzlich wurden acht mobile Modelle geprüft und die vier Shader-Programme für Wasser, Himmel, Strudel und Unterwasseransicht mit GLES 3 kompiliert und verknüpft.

Die Tests vergleichen den Adler in V52 und V53 mit denselben Zufallswerten und Eingaben. Sie prüfen außerdem die Sichtbarkeit im Hoch- und Querformat, Pause und reduzierte Bewegung, das Fehlen der Aliens sowie die Startseite, Symbole und Teilen-Funktion. Die Tests simulieren Eingaben und verwenden die 3D-Geometrie. Die Browservorschau war nicht verfügbar. Ein Test auf einem echten iPhone steht aus.

## Nachvollziehbare Prüfungen

- `node --test tests/*.test.mjs` führt die Tests aller enthaltenen Versionen aus.
- `node scripts/v53/check_mobile_models.mjs` prüft die acht mobilen Modelle.
- `python3 scripts/check-v53-glsl.py` prüft die Shader mit GLES 3.
- Der Vergleich beider Angriffe in V52 und V53 nutzt freie Fahrt und Story, mit und ohne reduzierte Bewegung. Auf freier Strecke erscheint der Adler eine Sekunde früher. Ab dem bisherigen Anflug stimmen die Positionen von Adler und Schatten, das Fixieren des Ziels und die Zeitpunkte für Warnung und Treffer überein. Lenken und Boost verhindern den Treffer wie zuvor.
- Das Menü behält seine goldene Eichel. Die 3D-Szene enthält keine Aliens mehr. Die Tests prüfen, dass das UFO beim Start verschwindet.
- Das 1024 × 1024 Pixel große Originalmotiv wurde ohne Beschneiden und ohne EXIF- und XMP-Daten eingebunden. Der Pixelvergleich zwischen der Vorlage und der JPEG-Datei für die Vorschau ergab null abweichende Pixel. Die drei PNG-Dateien sind 180, 192 und 512 Pixel breit. Der Test vergleicht den Standardpfad für das Apple-Symbol mit dem 180-Pixel-Export und prüft die Verweise auf allen Einstiegsseiten.

## Veröffentlichung

Die Spielseite nutzt Revision 38. Alle 80 Dateien der neuen Version, des App-Ordners, des Apple-Symbols und der Startseite im Veröffentlichungspaket stimmen mit dem geprüften Stand überein. [V52](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v52/) bleibt separat spielbar.
