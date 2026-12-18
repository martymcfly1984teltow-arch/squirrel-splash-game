# Squirrel Splash – Übergabe an den Entwicklungschat

## Aktueller Meilenstein V40 (19.12.2026)

Die Integration ist umgesetzt und V40 wurde von Boss als Zwischenstand bestätigt. Maßgeblich für die weitere Entwicklung sind [Meilenstein V40](../MILESTONE_V40.md) und [V40-Release](../V40_RELEASE.md); die folgende Konzeptübergabe bleibt als Ursprung der Anforderungen erhalten.

## Freigabe vom 19. Dezember 2026 – verbindlich

- 40 Sekunden aktive Bewegung und Sammeln im Deep Dive, ohne Abtauch- und Auftauchsequenz und ohne die 4 Sekunden geschützte Einführung. Der reguläre Haupttimer bleibt während des gesamten Specials angehalten.
- Erfolg: bis zum Ablauf der aktiven 40 Sekunden mindestens ein temporäres Leben behalten (auch bei Eintritt mit nur 1 oder 2 Leben). Bei Verlust aller temporären Leben endet der Strudel sofort erfolglos. Rückkehr in beiden Fällen mit exakt dem beim Eintritt vorhandenen Haupt-Lebensstand.
- Genau 15 goldene Bonuseicheln bei Erfolg, einschließlich Anrechnung auf das Gold-Story-Sammelziel und regulärer Punktwertung; bei Misserfolg kein Abschlussbonus. Gesammelte Eicheln bleiben erhalten. Versuch und Erfolg werden bei Abschluss bzw. Abbruch getrennt verbucht.
- Alle übrigen Punkte der gemeinsamen Übersicht sind zur Optimierung, Implementierung und Dokumentation freigegeben. Technische Startwerte bleiben Spieltestwerte.


Historischer Status der ursprünglichen Übergabe: Konzeptplanung. Die spätere Freigabe und V40-Integration sind oben dokumentiert. Vorhandene Aufgaben und aktuellen Entwicklungsstand zuerst abgleichen; nichts ungeprüft überschreiben.

## Neue Anforderungen aus dem Konzeptchat

- [Red Turbo Loop](red-turbo-loop.md): roter 360°-Looping, automatische Fahrt und sichere Landung, Timer-Pause, Sprechblase, Eicheln 3 Gold/2 Silber/1 Normal. Freies Spiel einmal bei 20 Sekunden aktiver Map-Zeit; Story mindestens einmal zufällig je Versuch.
- [Deep Dive](deep-dive.md): schwarze Schanze, Sturzflug in Wasserstrudel, Sprechblase exakt „Luft“ ca. eine Sekunde beim Eintauchen, vier Sekunden Einleitung, Rückansicht und bestehendes Modell, Vier-Richtungs-Steuerung, radiale Objektfolgen, Feuerquallen, temporäre Leben und Wiederherstellung des Eintritts-Lebensstands, sichere Rückkehr und Timer-Pause. Everglades modusübergreifend 80 % Alligatoren/20 % Haie innerhalb dieser Gegnergruppe.
- [Story-Level und Balancing](story-level-requirements.md): alle 40 Level mit revidierten Sammelzielen, Schanzen und Specials; 180 Sekunden aktive Spielzeit je Versuch, kumulativer persistenter Zielfortschritt, Freischaltung nach allen Zielen, antippbare Level-Zielanzeige. Map 4 Level 6–10 verpflichtender Looping und erfolgreicher Deep Dive. 15 Gold als Deep-Dive-Erfolgsbonus. Vorgeschlagene reguläre Story-Spawn-Verteilung 65/25/10 (Normal/Silber/Gold). Neueste Balancing-Matrix verwenden, nicht frühere Chat-Tabellen.
- [Freies Spiel und Map-Übergänge](free-play-map-transitions.md): je Map 30 Sekunden zusätzliche reguläre Spielzeit; mindestens zehn Sekunden fließender Übergang ohne Gameplay-Objekte.
- [Alien und UFO](alien-ufo-easter-egg.md): kleines Alien am äußeren Rand jeder Welt, UFO am Horizont des Hauptbildschirms, wiederverwendbares 3D-Objekt für später.

## Offene Punkte und Abgleich

- Balancing ist rechnerischer Entwurf, nicht durch Spieltests bestätigt. Spawnraten, tatsächliche Sammelleistung, Sprunggelegenheiten, Wiederholungsbedarf und Fairness testen.
- Deep-Dive-Dauer, genaue Erfolgsbedingung und Anrechnung der 15 Gold auf Sammelziele sind mit Freigabe vom 19.12.2026 geklärt (oben). Technische Speicherzeitpunkte und Special-Zufallsfenster werden als V40-Testwerte geprüft.
- Die verlinkten Detaildokumente sind maßgeblich; bei widersprüchlichen älteren Formulierungen die neueste ausdrücklich festgelegte Regel beachten und Unklarheiten vor Implementierung klären.
- Bestehende Aufgaben, Versionen und funktionierende Mechaniken im Entwicklungschat berücksichtigen. Diese Übergabe ist ausschließlich Dokumentation; kein Spielcode wurde im Konzeptchat geändert.
