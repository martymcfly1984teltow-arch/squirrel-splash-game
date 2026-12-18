# Squirrel Splash – Meilenstein V40

**Datum:** 19. Dezember 2026 (Europe/Berlin)  
**Status:** Von Boss als Zwischenstand bestätigt; verbindliche Ausgangsbasis für die weitere Entwicklung.

## Freigabe
Boss bewertet die veröffentlichte V40 nach seinem Spieltest ausdrücklich positiv und beauftragt, sie als Zwischenstand und Meilenstein dauerhaft in der Dokumentation und den betroffenen GitHub-Repositories zu speichern. Dies ist keine pauschale Abnahme sämtlicher Geräte, Missionen oder endgültiger Balancing-Werte.

## Wiederherstellbarer Stand
- [Spielbare Testversion V40](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v40/) – unveränderter Testlink.
- [Meilenstein-Zweig milestone-v40](https://github.com/martymcfly1984teltow-arch/squirrel-splash-game/tree/milestone-v40) – als eingefrorene Referenz behandeln, nicht für laufende Änderungen nutzen.
- Vor der reinen Dokumentationssicherung geprüfter Repository-Commit: [`e06e3467bc44c7e10741e7ee7f21e470f987e9c7`](https://github.com/martymcfly1984teltow-arch/squirrel-splash-game/commit/e06e3467bc44c7e10741e7ee7f21e470f987e9c7).
- Git-Baum `dist`: `73ad0744e5a06127d289a3cae5a24e1fd3fbe829` – in beiden GitHub-Repositories identisch, einschließlich gemeinsam genutzter Laufzeitabhängigkeiten.
- Git-Baum `dist/v40`: `e310c44de184750476334e13b5a860f1cf63d231` – 58 Dateien einschließlich Unterordnern und optimierter Modelle.
- Sites: veröffentlichte Revision 24, Quellcommit `5c2c773c75e1dbf51f0cd9256024bd1c012c0bef`.
- Vollständige Funktions-, Konfigurations- und Synchronisationsdetails: [V40_RELEASE.md](V40_RELEASE.md). Der öffentliche Laufzeitspiegel enthält die zum Spielen erforderlichen Dateien.

## Bestand, der erhalten bleibt
- Alle 40 Story-Level, typgetrennte und persistente Ziele, 180 aktive Sekunden je Versuch.
- Red Turbo Loop: automatische Fahrt, sichere Landung, 3 Gold-, 2 Silber- und 1 normale Eichel; Haupttimer angehalten.
- Deep Dive: 4 Sekunden geschützte Einführung und 40 Sekunden aktive Spielzeit unabhängig von Ein-/Auftauchen. Mindestens ein temporäres Leben am Ende = Erfolg und 15 Gold-Eicheln inklusive Story-Goldziel. Rückkehr stets mit dem Eintritts-Lebensstand.
- Freies Spiel: längere Welten, 10 Sekunden objektfreie Übergänge; Gulf Coast endlos. Everglades 80/20 Alligatoren/Haie innerhalb dieser Gegnergruppe.
- Optimierte V39-Modelle, bisherige Steuerung, Fortschritt, Race-Training, Zombie-Karte und Alien/UFO-Easter-Egg bleiben als V40-Referenz erhalten.

## Weiterentwicklung und offene Prüfungen
- Neue Arbeit auf einem separaten Entwicklungsstand (ab V41) auf Basis dieses Meilensteins; keine rückwirkenden Änderungen am V40-Spielpfad oder Referenz-Zweig.
- Vor Änderungen bestehende Mechaniken gegen V40 abgleichen. Historische Konzept- und Versionsdokumente beibehalten; neueste beschlossene Anforderungen gehen älteren Planungen vor.
- 257/257 automatisierte Tests waren bei Veröffentlichung V40 bestanden; für die Sicherung wurden keine neuen Spieltests ausgeführt. Der identische `dist`-Baum ist anhand der GitHub-Tree-SHAs beider Repositories geprüft.
- Geräte-/WebGL-/FPS-Prüfungen, tatsächliche Balance der späteren Story-Level, Race-Cups und spielbare Zombie-Missionen bleiben gesonderte Folgeaufgaben. Vollständiger historischer V38/V39-Workshop-Abgleich auf GitHub weiterhin separat.
- Diese Aktion ändert ausschließlich Dokumentation und Versionsreferenzen; kein Spielcode, keine Assets, keine neue Veröffentlichung.
