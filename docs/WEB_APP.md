# Squirrel Splash auf dem Home-Bildschirm

[V56 teilen oder als Web-App einrichten](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v56/)

Öffne den Link auf dem iPhone in Safari. Tippe in der Safari-Leiste auf das Teilen-Symbol (Quadrat mit Pfeil nach oben) oder über die drei Punkte auf „Teilen“. Wähle im unteren Teil des Menüs „Zu Home-Bildschirm hinzufügen“. Falls vorhanden, aktiviere „Als Web-App öffnen“. Bestätige mit „Hinzufügen“. Über das Sammy-Symbol öffnet sich V56 ohne Safari-Leiste.

Falls der Menüpunkt fehlt, lässt er sich über „Aktionen bearbeiten“ am Ende der Liste ergänzen. [Apple-Anleitung für Safari](https://support.apple.com/de-de/guide/iphone/iphea86e5236/ios)

„Spiel teilen“ und „Link kopieren“ auf der Seite geben den Einrichtungslink weiter. „Jetzt spielen“ öffnet V56 direkt. Das Symbol zeigt Sammy auf dem blauen Jetski mit der Versionsnummer „v56“ unten rechts. Wenn du noch die alte Grafik oder Spielversion siehst, füge die Einrichtungsseite erneut zum Home-Bildschirm hinzu. Prüfe deinen Spielstand, bevor du ein bisheriges Symbol entfernst. Die Web-App benötigt Internet und WebGL. Lokale Spielstände aus Safari werden bei der Einrichtung möglicherweise nicht übernommen. Die Installation auf dem Gerät muss der Nutzer bestätigen.

Für kurze Tests gibt es vier eigene Links, [Käpt’n Knackschere](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/?boss=4), [Sumpfkönig](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/?boss=3), [Riesenkrake](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/?boss=2) und [Hai](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/?boss=1). Alle starten mit drei Herzen und speichern keinen Fortschritt. Das Sammy-Symbol öffnet weiterhin das Hauptspiel.

## Sammy-Symbol mit Versionsnummer

Seit dem 23. Dezember 2026 trägt das Sammy-Symbol unten rechts die Versionsnummer. [V56 fürs iPhone](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v56/) bleibt an V56 gebunden. Auch die Schaltflächen zum Teilen und Kopieren auf dieser Seite geben den festen Link weiter. [Die allgemeine Einrichtungsseite](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/) folgt der jeweils aktuellen Fassung.

Für jede neue Testversion zuerst die Spielseiten bereitstellen und `start_url` in `dist/app/manifest.webmanifest` aktualisieren. Dann `node scripts/icon/release.mjs` mit ImageMagick 7 und DejaVu Sans Bold Oblique ausführen. Das Skript erstellt aus dem unveränderten Sammy-Motiv drei nummerierte Symbole, die feste Einrichtungsseite und ihr Manifest. Es aktualisiert die Verweise auf den Spielseiten und der allgemeinen Einrichtungsseite. Frühere Versionsordner bleiben erhalten. Mit `node --test tests/app-launch.test.mjs` die Links vor der Veröffentlichung prüfen.

[Direkt zum Raketenflug](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v56/?flug=1) startet einen einzelnen Flug ohne Speicherung. Über das App-Symbol erreichst du das ganze Spiel. [V55 mit dem bisherigen Symbol](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/app/v55/) bleibt erreichbar.

## Technische Einzelheiten

- Die drei PNG-Dateien unter `dist/app/v56/` haben 180, 192 und 512 Pixel Kantenlänge. Die Einrichtungsseite und das Spiel verweisen auf das 180-Pixel-Symbol für iOS. Die anderen beiden Größen stehen im App-Manifest. Die Vorschau beim Teilen nutzt die 512-Pixel-Datei.
- Das Manifest unter `dist/app/v56/manifest.webmanifest` öffnet `../../v56/` im Modus `standalone`. Bei einem Start über die Einrichtungsseite im App-Modus übernimmt diese die Weiterleitung.
- Im vollständigen Projekt bestanden 1.319 Tests. Zehn Prüfungen in `tests/app-launch.test.mjs` betreffen die Startadressen, die App-Symbole, den simulierten Startmodus sowie das Teilen und Kopieren. Die Installation auf einem echten iPhone steht aus.
