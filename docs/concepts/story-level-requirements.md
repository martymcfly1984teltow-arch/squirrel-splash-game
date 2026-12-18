# Squirrel Splash – Story-Modus: Levelanforderungen auf der Kartenansicht

## Freigabe vom 19. Dezember 2026 – verbindlich

- 40 Sekunden aktive Bewegung und Sammeln im Deep Dive, ohne Abtauch- und Auftauchsequenz und ohne die 4 Sekunden geschützte Einführung. Der reguläre Haupttimer bleibt während des gesamten Specials angehalten.
- Erfolg: bis zum Ablauf der aktiven 40 Sekunden mindestens ein temporäres Leben behalten (auch bei Eintritt mit nur 1 oder 2 Leben). Bei Verlust aller temporären Leben endet der Strudel sofort erfolglos. Rückkehr in beiden Fällen mit exakt dem beim Eintritt vorhandenen Haupt-Lebensstand.
- Genau 15 goldene Bonuseicheln bei Erfolg, einschließlich Anrechnung auf das Gold-Story-Sammelziel und regulärer Punktwertung; bei Misserfolg kein Abschlussbonus. Gesammelte Eicheln bleiben erhalten. Versuch und Erfolg werden bei Abschluss bzw. Abbruch getrennt verbucht.
- Alle übrigen Punkte der gemeinsamen Übersicht sind zur Optimierung, Implementierung und Dokumentation freigegeben. Technische Startwerte bleiben Spieltestwerte.


Status: Verbesserungswunsch / Konzept, noch nicht implementiert.

## Kartenansicht Level 1–10
- Beim Antippen eines Level-Symbols wird eine kompakte Anzeige der Anforderungen zum erfolgreichen Abschluss des jeweiligen Levels links oder rechts neben dem Symbol bzw. im verfügbaren Bildschirmbereich eingeblendet.
- Erneutes Antippen desselben Levels blendet die Anzeige wieder aus (Toggle). Beim Wechsel zu einem anderen Level werden dessen Anforderungen angezeigt; als vorläufige UI-Regel bleibt nur eine Anzeige gleichzeitig geöffnet.
- Smartphone-gerechte, gut lesbare Darstellung ohne Überdeckung wichtiger Kartenelemente. Die genaue Position richtet sich nach dem verfügbaren Platz.
- Die Anforderungsanzeige ist von der eigentlichen Level-Startaktion zu unterscheiden; konkrete Einbindung in die bestehende Navigation später prüfen.

## Erweiterbares Anforderungsset
- Pro Level die tatsächlich geltenden Abschlussanforderungen anzeigen, insbesondere normale, goldene und silberne Eicheln sowie Schanzen-Nutzung bzw. Sprungziele.
- Die verbindlichen Mengen für Florida Keys stehen in der Zielmatrix unten.
- Die Anzeige soll aus demselben levelspezifischen Regelset gespeist werden wie die spätere Prüfung der Levelerreichung, damit Anzeige und Spiellogik übereinstimmen.
- Das Regelset muss für neue Zieltypen und individuelle Anforderungen je Level erweiterbar sein. Konkrete neue Regeln, Mengen, Zählweise und Kombinationen werden später definiert.

## Florida Keys – Map 1, Levelziele 1–10 (verbindlich)

| Level | Normale Eicheln | Silberne Eicheln | Goldene Eicheln | Schanzen | Deep Dive |
|---|---:|---:|---:|---:|---|
| 1 | 25 | 10 | 5 | 2 | 0 |
| 2 | 50 | 20 | 10 | 5 | 0 |
| 3 | 72 | 29 | 14 | 5 | 1 Versuch |
| 4 | 101 | 40 | 19 | 5 | 1 Versuch |
| 5 | 113 | 45 | 22 | 7 | 1 Erfolg |
| 6 | 113 | 45 | 22 | 8 | 0 |
| 7 | 123 | 49 | 23 | 9 | 0 |
| 8 | 132 | 53 | 25 | 10 | 1 Erfolg |
| 9 | 139 | 55 | 26 | 10 | 1 Erfolg |
| 10 | 144 | 58 | 28 | 10 | 1 Erfolg |

- Diese vollständige Zielmatrix ersetzt die bisherigen Konzeptwerte für Florida Keys, einschließlich Level 3 und 4. Alle angegebenen Ziele eines Levels sind zu erfüllen.
- Deep Dive 0 bedeutet keine Pflicht, nicht ein Verbot der Teilnahme. Ein Versuch erfordert tatsächlichen Eintritt und Durchlauf; vorzeitiges Ausscheiden zählt. Ein Erfolg erfordert erfolgreichen Abschluss; genaue Erfolgsbedingung bleibt offen.
- Bei erfolgreichem Deep Dive zusätzlich 15 goldene Eicheln als Bonus gemäß bestehendem Konzept. Ob diese auf das goldene Eichelziel angerechnet werden, bleibt zu klären.
- Kartenanzeige unterscheidet Versuch, Erfolg und keine Pflicht eindeutig. Bestehender Spielcode bleibt unverändert.

## Erweiterung auf Maps 2–4 – erster Balancing-Vorschlag

Florida Keys bleibt unverändert. Die folgenden Zielwerte sind ein erster abgestufter Vorschlag zur späteren Spieltest-Abstimmung. Lokale Levelnummern 1–10; globale Nummern 11–40. Alle Ziele eines Levels sind kumulativ über beliebig viele Versuche erfüllbar.

### Map 2 – Miami Beach

| Level | Normal | Silber | Gold | Schanzen | Deep Dive | Red Turbo Loop |
|---|---:|---:|---:|---:|---|---:|
| 1 | 31 | 13 | 6 | 3 | 0 | 0 |
| 2 | 60 | 24 | 11 | 6 | 0 | 0 |
| 3 | 85 | 34 | 16 | 6 | 1 Versuch | 0 |
| 4 | 104 | 41 | 20 | 6 | 1 Versuch | 0 |
| 5 | 117 | 46 | 22 | 8 | 1 Erfolg | 0 |
| 6 | 132 | 53 | 25 | 9 | 1 Versuch | 0 |
| 7 | 144 | 58 | 28 | 10 | 1 Versuch | 0 |
| 8 | 151 | 60 | 29 | 11 | 1 Erfolg | 0 |
| 9 | 157 | 63 | 30 | 11 | 1 Erfolg | 0 |
| 10 | 167 | 66 | 32 | 12 | 2 Erfolge | 0 |

### Map 3 – Everglades

| Level | Normal | Silber | Gold | Schanzen | Deep Dive | Red Turbo Loop |
|---|---:|---:|---:|---:|---|---:|
| 1 | 38 | 15 | 7 | 4 | 0 | 0 |
| 2 | 72 | 29 | 14 | 7 | 1 Versuch | 0 |
| 3 | 101 | 40 | 19 | 7 | 1 Versuch | 0 |
| 4 | 119 | 48 | 23 | 7 | 1 Erfolg | 0 |
| 5 | 132 | 53 | 25 | 9 | 1 Erfolg | 0 |
| 6 | 151 | 60 | 29 | 10 | 1 Versuch | 0 |
| 7 | 164 | 65 | 31 | 11 | 1 Erfolg | 0 |
| 8 | 173 | 69 | 33 | 12 | 2 Erfolge | 0 |
| 9 | 182 | 73 | 35 | 13 | 2 Erfolge | 0 |
| 10 | 192 | 76 | 37 | 14 | 2 Erfolge | 1 |

### Map 4 – Gulf Coast Sunset

| Level | Normal | Silber | Gold | Schanzen | Deep Dive | Red Turbo Loop |
|---|---:|---:|---:|---:|---|---:|
| 1 | 44 | 18 | 8 | 5 | 1 Versuch | 0 |
| 2 | 81 | 33 | 16 | 8 | 1 Versuch | 0 |
| 3 | 104 | 41 | 20 | 8 | 1 Erfolg | 0 |
| 4 | 135 | 54 | 26 | 9 | 1 Erfolg | 0 |
| 5 | 155 | 61 | 29 | 10 | 2 Erfolge | 0 |
| 6 | 170 | 68 | 32 | 12 | 1 Erfolg | 1 |
| 7 | 189 | 75 | 36 | 13 | 1 Erfolg | 1 |
| 8 | 198 | 79 | 38 | 14 | 2 Erfolge | 1 |
| 9 | 211 | 84 | 40 | 15 | 2 Erfolge | 1 |
| 10 | 220 | 88 | 42 | 16 | 3 Erfolge | 1 |

### Gemeinsame Regeln und Balancing
- Alle vier Maps: 180 Sekunden aktive reguläre Spielzeit je Versuch, persistenter Zielfortschritt je Level, Freischaltung erst nach Erfüllung aller Ziele. Mehrere Deep-Dive-Erfolge können über mehrere Versuche desselben Levels gesammelt werden; keine Erhöhung der Auftrittshäufigkeit pro Versuch vorausgesetzt.
- Red Turbo Loop mindestens einmal zufällig pro Story-Levelversuch; Pflichtziel zählt erst nach vollständiger Durchfahrt und Landung. 0 bedeutet keine Pflicht. Florida Keys erhält keine neue Looping-Pflicht. Einheitliche Zielanzeige um Red Turbo Loop ergänzen, auch wenn keine Pflicht besteht.
- Deep Dive: Versuch zählt auch bei vorzeitigem Ausscheiden, Erfolg nur bei erfolgreichem Abschluss. 15 goldene Bonus-Eicheln je Erfolg gemäß bestehender Regel; Anrechnung auf Sammelziel weiterhin offen.
- Map 4 Level 6–10 verlangen jeweils mindestens einen vollständigen Looping und mindestens einen erfolgreichen Deep Dive. Map 3 Level 10 führt die Looping-Pflicht als Vorbereitung ein.
- Mapspezifische Gestaltung und Gegnerregeln bleiben unverändert, insbesondere Everglades 80 % Alligatoren / 20 % Haie innerhalb dieser Gegnergruppe. Keine neuen Gegner- oder Spawnquoten festgelegt.
- Die vergleichbaren Levelpositionen steigen mapübergreifend moderat an; der Einstieg jeder neuen Map ist bewusst leichter als das Finale der vorherigen Map. Die Anzahl nötiger Wiederholungsversuche, Spawnraten und Erfolgsbedingungen sind im Spieltest zu prüfen. Keine Implementierung.

## Balancing-Prüfung – revidierte Sammelziele (vorläufig)
- Codebasis v37: reguläre Eicheln 75 % normal, 20 % silber, 5 % gold (gameplay-variety.js); Streckenabschnitte 42 Einheiten, Grundtempo 14, Boosttempo 28 (index.html, route-variations.js). Damit rund 60 Abschnittsauslösungen je 180 Sekunden ohne Boost, nicht gleichbedeutend mit erreichbaren Eicheln. Specials und persistente typgetrennte Ziele noch nicht implementiert.
- Alle 40 Sammelziele wurden als neuer Balancing-Entwurf reduziert und auf ungefähr 63/25/12 Prozent verteilt. Sprung- und Special-Ziele bleiben unverändert. Frühere Zielwerte bleiben in Git-Historie nachvollziehbar.
- Vorgeschlagene reguläre Story-Spawn-Verteilung 65 % normal, 25 % silber, 10 % gold (freies Spiel unverändert). Looping-Belohnung 3 Gold/2 Silber/1 Normal je sechs, Deep-Dive-Erfolgsbonus 15 Gold unverändert; für Modellrechnung konservativ nicht auf Zielwerte angerechnet, endgültige Anrechnung offen.
- Testhypothese: 100–150 regulär eingesammelte Eicheln je vollständigem Versuch, nicht gemessen. Bei 120 ergeben sich im Mittel 78/30/12; Zielwerte durch Quotienten je Typ abschätzen, keine Garantie. Einsteiger möglichst 1 Versuch, mittlere Level 1–3, Finale etwa 3–4 bei durchschnittlichem Spiel; mehrere Deep-Dive-Erfolge können zusätzliche Versuche erfordern. Früher Lebensverlust verlängert dies.
- Für spätere Tests pro Map und Spielstärke tatsächliche erreichbare und gesammelte Eicheln je Typ, sichere Sprünge, Special-Teilnahmen und Abschlussversuche messen. Zufallsschwankungen und fehlende Typen durch faire Spawn-Fenster begrenzen. Keine echte Erreichbarkeitsbestätigung ohne implementierte Specials und Spieltests. Keine Codeänderung.

## Einheitliche Zielanzeige (verbindlich)
- In jedem Level-Informationsfenster, einschließlich Level 3, die Zeilen für normale, silberne und goldene Eicheln, Schanzen und Deep Dive grundsätzlich gemeinsam anzeigen.
- Deep Dive auch dann sichtbar lassen, wenn kein Ziel dafür neu festgelegt ist; in der Konzeptansicht mit Gedankenstrich kennzeichnen. Die verbindliche Zielmatrix bestimmt die jeweilige Pflicht; Level 3 verlangt nun einen Versuch. Im späteren Spiel nicht erforderliche Ziele eindeutig als solche kennzeichnen.
- Deep-Dive-Versuch und erfolgreicher Abschluss bei Bedarf eindeutig unterscheiden.

## Story-Modus – Zeitlimit und dauerhafter Zielfortschritt (verbindlich)
- Jeder Levelversuch hat 180 Sekunden aktive reguläre Spielzeit. Automatische Special-Sequenzen und Deep Dive behalten ihre bisherigen Timer-Pausenregeln.
- Der Red Turbo Loop erscheint in jedem Story-Level mindestens einmal pro Versuch zu einem zufälligen Zeitpunkt innerhalb der verfügbaren Spielzeit; die bisherige feste 20-Sekunden-Regel gilt hierfür nicht. Weitere Auftritte, Zufallsfenster und Balancing bleiben offen. Faire Gelegenheit zur Nutzung sicherstellen.
- Werden nicht alle Levelziele innerhalb eines Versuchs erreicht, bleibt der bereits erzielte Zielfortschritt dauerhaft gespeichert und wird beim erneuten Versuch desselben Levels fortgesetzt. Jeder erneute Versuch erhält wieder 180 Sekunden aktive Spielzeit. Bereits erreichte Teilziele bleiben erfüllt; fehlende Mengen können über mehrere Versuche ergänzt werden.
- Erst wenn alle Ziele des Levels erfüllt sind, wird das nächste Level freigeschaltet. Fortschritt je Level getrennt speichern, auch über Spielneustarts hinweg. Keine Änderung der festgelegten Florida-Keys-Zielmatrix.
- Balancing (Spawnmengen, Zeitfenster, Schwierigkeit und genaue Zähl-/Speicherzeitpunkte) bleibt zur späteren Abstimmung offen.

## Abnahmekriterien
- Jedes Level 1–10 kann seine eigenen Anforderungen anzeigen.
- Zweites Antippen desselben Levels schließt die Anzeige.
- Angezeigte Ziele entsprechen den tatsächlich konfigurierten Abschlussanforderungen; spätere Regeländerungen werden berücksichtigt.

Nur Konzeptdokumentation; keine Änderungen am Spielcode oder bestehenden Levelwerten.
