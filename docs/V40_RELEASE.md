# Squirrel Splash – Testversion 40 (19. Dezember 2026)

**Zwischenstand am 19.12.2026 von Boss bestätigt.** V40 bleibt als unveränderter Referenzstand für die Weiterentwicklung erhalten: [Meilenstein](MILESTONE_V40.md). Die nachfolgenden offenen technischen Prüfungen bleiben bestehen.

**Spielbarer Integrationsstand:** V37-Laufzeit + genehmigte V39-Modelle + zusammengeführte V39-Aufgabenplanung und Boss-Freigabe vom 19.12.2026.
Testpfad: /v40/; historische Versionen /v37/, /v38/ und /v39/ bleiben erhalten.

## Freigabe und verbindliche Änderungen
- Alle 40 Story-Level mit sieben getrennten Zielen (braun, silber, gold, sichere Schanzen, Deep-Dive-Versuche, Deep-Dive-Erfolge, Loopings) gemäß neuester Matrix. 180 aktive Sekunden je Versuch; Teilziele bleiben lokal über Versuche hinweg gespeichert. Freischaltung erst nach allen Zielen; abgeschlossene Level wiederholbar mit Bestpunkten. Frühere freigeschaltete Level werden übernommen, nicht durch erfundene Einzelzähler ersetzt.
- Eichelverteilung freies Spiel 75/20/5 %, Story 65/25/10 %. Freies Spiel 90 aktive Sekunden je Welt, dazwischen 10 Sekunden schadensfreie Fahrt. Gulf Coast bleibt endlos. Red Turbo Loop ab aktiver Sekunde 20, Deep Dive ab 40; Story-Loop zufällig 20–65, Dive 20 aktive Sekunden danach. Aufsicht über die aktuelle Welle und sichere Einfahrt; verpasste Schanzen werden nicht automatisch wiederholt.
- Looping: rote Bahn, automatischer 360°-Loop mit sechs Eicheln (3 Gold, 2 Silber, 1 Braun), Sprung, Sprechblase und sichere Landung. Haupttimer während aller Sonderphasen angehalten.
- Deep Dive: separate schwarze Schanze und Abtauchsequenz, 4 Sekunden geschützter Intro, anschließend **genau 40 aktive Sekunden** Bewegung/Sammeln mit vier Richtungen. Rückkehrsequenz außerhalb der 40 Sekunden. Eintritt mit 1–3 Leben; temporäre Strudelleben entsprechen den Eintrittsleben. Erfolg bedeutet 40 Sekunden mit mindestens einem temporären Leben überstehen; alle temporären Leben zu verlieren beendet das Special erfolglos. Rückkehr immer mit exakt den ursprünglichen Hauptleben. 15 goldene Bonuseicheln nur bei erfolgreichem Abschluss, einmalig als Punkte und Gold-Story-Ziel. Während des Specials aufgesammelte Eicheln bleiben auch bei Misserfolg erhalten. Versuch wird bei Ende gewertet, Erfolg nur bei Überleben.
- Everglades: innerhalb der Hai/Alligator-Gruppe 80 % Alligator und 20 % Hai. Neue Feuerqualle und Strudel; Aliens abseits der Strecke, UFO ausschließlich im Hauptmenü. Race und Zombie Run aus V37 funktional unverändert; keine nicht vereinbarten Missionen.
- Acht echte Blender-optimierte GLB-Modelle (Sammy, vier Haie, drei Alligatoren), benannte Pivots, ursprüngliche Maße und Grundfarben erhalten; alter animierter V37-Ersatz, falls ein Modell nicht lädt. Krake unverändert. Reproduzierbar mit scripts/v40/optimize_game_models.py und scripts/v40/check_mobile_models.mjs; genaue Kennzahlen in dist/v40/models/optimization-report.json.

## Prüfung und offene Praxisabnahme
- 257/257 automatisierte Tests einschließlich Original-Regressionen bestanden; echter Modell-Loader separat geprüft. Die Runtime-Integrationstests nutzen Three.js ohne GPU-Rendering.
- Deep-Dive-Survival einschließlich Verlust eines Teillebens, Bonus, Misserfolg und Wiederherstellung; Looping und Übergänge mit pausiertem Haupttimer.
- Geräteabnahme bleibt offen: iPhone-/Android-WebGL, optischer Feinschliff, tatsächliche FPS und Spielgefühl, erreichbare Balance bei hohen Story-Zielen. 2,2 s Einstieg, 2 s Ausstieg, 5,6 s Looping, 2,5 s Rückkehrschutz und Radialbewegungsparameter sind erste technische Testwerte, keine zusätzlich freigegebenen endgültigen Balancing-Werte.
- V39-Workshop und V37-Runtime unverändert erhalten. GitHub- und Veröffentlichungsstatus sind getrennt zu bestätigen.

## Veröffentlichung und Synchronisation
- [V40 live testen](https://squirrel-splash-21.enthusiastichelix.chatgpt.site/v40/), erfolgreich veröffentlicht am 19.12.2026 (Sites Revision 24, Quellcommit 5c2c773c75e1dbf51f0cd9256024bd1c012c0bef).
- Die öffentliche URL antwortete mit HTTP 200 und dem korrekten V40-Titel. Cloud-Browser besitzt keinen WebGL-Kontext (GL_VENDOR und GL_RENDERER deaktiviert); realer Gerätetest deshalb noch offen.
- GitHub-Laufzeitspiegel inkl. 8 optimierter Binärmodelle und notwendigem V39-Loader vollständig erstellt: private Hauptquelle f3c01551bbc13b028d64f8e6dc39c1f721899d5f (64 Dateien inkl. Tests/Blender-Skripte), öffentlicher Spiegel a6791bb636e3c4a64c729a28af2893fb851442d3 (59 Runtime-Dateien). Uploads gegen lokale Blob-SHAs geprüft; 14 Stichproben auf main inkl. V40-Index, Story, Loader, Modell und historischem V37-Index bestanden. V38-/V39-Designwerkstatt bleibt in der Site separat erhalten; vollständiger historischer Workshop-GitHub-Abgleich ist nicht Teil dieses V40-Runtime-Spiegels.
