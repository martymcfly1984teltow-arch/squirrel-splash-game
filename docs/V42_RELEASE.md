> Die Touch-Steuerung wurde nach dem Spieltest freigegeben. [V42 ist als Meilenstein gesichert](MILESTONE_V42.md). [Aktueller Teststand V43](V43_RELEASE.md).

# Squirrel Splash – Testversion 42 (19. Dezember 2026)

**Ausgangsbasis:** V41, von Boss positiv bewertet und ausdrücklich als Basis für die weitere Entwicklung bestätigt. V40 bleibt der bestätigte Meilenstein. V42 ist eine separate Testversion für die neue Bedienung.

## Nutzerwunsch und Umsetzung
- Im freien Spiel und Story keine Links-/Rechts-Tasten mehr. Eine beliebige freie Stelle des Spielfelds beim Aufsetzen eines Fingers als neutralen Bezugspunkt nutzen, gedrückt halten und seitlich bewegen. Nicht wischen; Bewegung setzt sich fort, solange der Finger seitlich ausgelenkt bleibt. Beim Loslassen, Zurückführen in die Neutralzone oder Abbruch endet die Lenkung.
- Im aktiven Deep Dive keine vier einzelnen Richtungstasten: dieselbe frei platzierbare Geste steuert zusätzlich hoch/runter, auch diagonal. Die Bewegungsstärke ist proportional zur Fingerauslenkung. 6 CSS-Pixel Neutralzone, vollständige Lenkstärke ab 42 CSS-Pixeln, verschieblicher Bezugspunkt bei langen Bewegungen; feine Empfindlichkeit als erster Testwert, nicht endgültig abgestimmt. Ein dezenter Ring erscheint ausschließlich während aktiver Berührung.
- Die bisherigen maximalen Geschwindigkeiten, Bewegungsgrenzen, Kollisionsregeln, Timer und Story-Ziele bleiben unverändert. Automatische Sondersequenzen sind weiterhin nicht steuerbar. Der objektfreie Map-Übergang bleibt seitlich steuerbar.
- Boost bleibt eine eigenständige Hold-Taste links unten; fließender Verlauf Grün–Türkis–Hellblau, auch im aktiven Zustand. Der Energieindikator bleibt erhalten. Zweiter Finger kann gleichzeitig unabhängig von der Lenkung den Boost halten. Im Deep Dive bleibt Boost wie bisher deaktiviert.
- Pause als gut erreichbare 48-Pixel-Taste (44 auf schmalen/querformatigen Displays) oben rechts; Ton darunter. HUD lässt Platz für die rechten Bedienelemente, sichere Bildschirmränder berücksichtigt. Pause, Resume, Pointer-Up/Cancel, verlorener Pointer-Capture, Fokus- und Zustandswechsel lassen keine veralteten Eingaben bestehen.
- Tastatursteuerung (Pfeile, WASD, Leertaste, Escape) bleibt erhalten. Race und Zombie Run sind funktional unverändert (nur Versionsbeschriftung aktualisiert). Keine Änderungen an GLB-Modellen, Balancing oder Speicher-Schlüsseln.

## Prüfung
- Ausgangsbaum V41: `39257de576917f76836351c45a9c2780ef9bf770`. Die unveränderte V41 bleibt unter /v41/ erreichbar.
- Vollständige Tests: 285/285 bestanden (18 neue Prüfungen, einschließlich der wiederholten V41-Laufzeitintegration, Touch-Einzeltests und echter Einbindung in Freispiel, Story und Deep Dive).
- Separater Loader-/Modellcheck `node scripts/v42/check_mobile_models.mjs`: alle 8 Modelle erfolgreich.
- Browser-Vorschau lokal nicht verfügbar (Preview-Relay fehlt). Die Integrationstests verwenden echte Three.js-Geometrie und nachgebildete Pointer-Ereignisse ohne GPU-Rendering. Reale iPhone-/Android-Multitouch-Empfindlichkeit, Darstellung und FPS sind im Gerätetest zu prüfen. 

## Veröffentlichung und Synchronisation
- [V42 spielen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v42/) – erfolgreich veröffentlicht am 19.12.2026 (Sites Revision 26, Quellcommit `ec565aee0744310b47870d78fd2231c7443eb06b`).
- Identischer V42-Baum in Sites und beiden GitHub-Repositories: `02999629ac341fe3671c702db055bd81b45dc565`. V41- und V40-Spielpfade bleiben unverändert. [Meilenstein V40](MILESTONE_V40.md).
