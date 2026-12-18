# Squirrel Splash – Testversion 41 (19. Dezember 2026)

**Typ:** kleine technische Optimierungsrunde, keine neuen Spielmechaniken. V40 bleibt der bestätigte, unveränderte Meilenstein und Wiederherstellungspunkt. V41 ist der nächste Teststand, noch nicht von Boss abgenommen.

Testpfad: /v41/. Bestehender Meilenstein: /v40/.

## Kleine Änderungen
- HUD, Level-, Timer- und Sondermeldungen schreiben Text nur, wenn der Inhalt sich ändert. Layout und Anzeigeformat unverändert.
- Wasserspritzer markieren ihren Positionspuffer nur für einen GPU-Upload, wenn die Tropfenpositionen tatsächlich neu berechnet wurden.
- Strudel-Blasen aktualisieren ihren Instanzpuffer höchstens einmal pro geändertem Animationszeitpunkt (keine doppelten Simulations-/Render-Aktualisierungen, kein Update bei Pause).
- Red Turbo Loop, schwarze Deep-Dive-Schanze und Feuerquallen verwenden pro Typ eine gemeinsame statische Geometrievorlage. Jede Instanz hat unabhängige Position, Rotation und Kinder; keine Änderungen an Aussehen, Kollisionsgrenzen, Spawn-Zeiten oder Bewegungen.
- Rückkehrschutz: beim Phasenwechsel werden die zwischengespeicherten HUD-Klassen zurückgesetzt. So ist das bestehende visuelle Signal für Unverwundbarkeit nach einem Special korrekt sichtbar; Dauer und Mechanik bleiben unverändert.
- Auch Race und Zombie Run zeigen die aktuelle Versionsnummer 41. Ihre Spiellogik und Speicher-Schlüssel bleiben gleich.

## Erhalten und verifiziert
- V40-Quellstand `5c2c773c75e1dbf51f0cd9256024bd1c012c0bef`, Baum `e310c44de184750476334e13b5a860f1cf63d231` identisch mit beiden GitHub-Meilensteinen.
- Basis-Volltest: 257/257; V41-Volltest: 267/267, einschließlich 10 V41-Integrationstests (5 wiederholte Kernabläufe, 5 gezielte Optimierungs-/Regressionstests).
- Eigenständiger Loader-/Modellcheck `node scripts/v41/check_mobile_models.mjs`: alle 8 GLB-Modelle, Abmessungen, Farben, Pivots, Animationen, Lackierung und Fallback bestanden.
- Nur index.html, race.html und zombie.html unterscheiden sich unter dist/v41 vom V40-Verzeichnis. Alle 55 anderen Dateien sind identisch; Story-Ziele, Deep Dive (40 Sekunden / 15 Gold bei Erfolg), Looping-Bonus, Map-Zeiten, Fortschritt, Steuerung und GLBs unangetastet.
- GPU-freie Runtime-Tests belegen die Codepfade, nicht die tatsächliche Bildrate. Smartphone-WebGL-/FPS-/Gameplay-Abnahme und späteres Balancing bleiben offen. Keine gemessene FPS-Verbesserung behauptet.

## Veröffentlichung und Sicherung
- [V41 live testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v41/) – erfolgreich veröffentlicht am 19.12.2026 (Sites Revision 25, Quellcommit `d485399610cb1f7598dc1ed00bab146d238bee9a`).
- [V40-Meilenstein](MILESTONE_V40.md) bleibt bestätigt und unverändert. `dist/v41` entspricht dem Sites-Quellbaum `39257de576917f76836351c45a9c2780ef9bf770`; `dist/v40` bleibt `e310c44de184750476334e13b5a860f1cf63d231`.
- Lokaler Preview-Relay war nicht verfügbar; daher keine visuelle 3D-Abnahme in dieser Sitzung. Tests/Modellprüfung erfolgreich, keine FPS-Messung.
