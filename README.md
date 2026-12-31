# Sammy Waldlauf V01

Eigenständiges Waldabenteuer im Hochformat, Stand 31. Dezember 2026. **Level 0 · Wilde Pfade** ist das einzige Spiel in dieser Version. Alle künftigen Waldlauf-Fassungen gehören in den Zweig `sammy-waldlauf`.

## Spielen

Öffne die Startadresse des Waldlaufs und wähle **In den Wald**. Auf dem Handy kannst du die Seite über das Teilen- oder das Browsermenü zum Home-Bildschirm hinzufügen. Das neue Symbol zeigt Sammy und die rote Aufschrift **V01**. Ein bereits gespeichertes Symbol für das frühere Gesamtspiel behält seine eigene Adresse.

Finde die zehn verschiedenen Waldschätze und kehre zur alten Eiche zurück. Das geht über mehrere Runden. Eicheln füllen Sammys Wintervorrat. Der kleine Hammer bleibt ein besonderer Fund im Rucksack.

| Aktion | Auf dem Handy | Mit Tastatur |
| --- | --- | --- |
| Gehen, laufen, rennen | Links kurz bis weit ziehen | Pfeiltasten oder WASD, Umschalt zum Rennen |
| Umschauen | Rechts wischen | Mit der Maus rechts ziehen |
| Suchen, graben, klettern | Objekt antippen oder Aktion rechts wählen | E |
| Springen | Tippen oder für mehr Weite halten | Leertaste |
| Zielast wählen | Goldene Höhe halten, verschieben und loslassen | 1, 2 oder 3 |
| Nächste Asthöhe, hinunter | Angezeigte Aktion wählen | J oder F |
| Kratzen, ducken | Sammy antippen, Stickmitte doppelt antippen | K oder C |
| Karte, Kobel, Pause | Karte, Kristall oder Pause antippen | M, H oder P |

Auf der Startseite öffnet **Sammy drehen** im 3D-Modus ein frei drehbares Modell. Die Ansicht ändert weder Standort noch Fortschritt.

## Spielstand mitnehmen

Der Browser speichert den Weg, die Sammlung und den Abschluss auf diesem Gerät. Die neue Spieladresse hat einen eigenen Speicher. Die frühere Fassung und deren lokaler Spielstand bleiben erhalten. Einen persönlichen Spielstand aus einer anderen Webadresse kann der Waldlauf nicht selbst auslesen.

- Wähle **Pause → Spielstand → Sicherung speichern**, um den aktuellen Waldlauf als kleine JSON-Datei zu sichern. Die Sicherung enthält nur Spielwerte.
- Öffne auf dem Zielgerät **Pause → Spielstand → Datei auswählen**. Vergleiche Tag und Anzahl der Schätze. Erst **Spielstand ersetzen** übernimmt die Daten. Eine laufende Sprung- oder Grabbewegung startet beim letzten sicheren Stand.
- Sichere bei Bedarf zuerst den Stand des Zielgeräts. Die Daten bleiben lokal. Ton- und Anzeigeeinstellungen gehören zum jeweiligen Gerät.

## Änderungen in V01

- Eigener Start, eigene Navigation, eigene Speicherkennungen und Installationssymbole. Alle Pfade sind relativ zum Waldlauf.
- Weicheres Abfangen von Landungen, Gewichtsverlagerung beim Beschleunigen und Bremsen, angepasste Pfotenschritte auf schmaleren Stämmen und eine ruhigere Kamera beim Umrunden.
- Überarbeitetes Felllicht, Fensterlicht im Kobel und ein drehbares Echtzeitporträt mit Platz für den Schwanz.
- „Suchen“ berücksichtigt die Stege zwischen den Waldwegen. Eine von Hand gewählte Spur behält Vorrang.
- Die acht ursprünglichen Waldtexturen für WebGL bleiben in voller Auflösung. Der kompakte Kamera-Code ist lokal. Statische Geometrie benötigt 28 statt 48 Byte pro Eckpunkt. Bei 421.548 Eckpunkten spart dies 8.430.960 Byte in den GPU-Puffern für diese Geometrie.
- Das komplette Verzeichnis für die Auslieferung umfasst rund 22,8 MB. Der WebGL-Pfad einschließlich aller Kacheln und Audiodateien umfasst rund 7,6 MB. Die restlichen Bildserien werden nur im Canvas-Modus geladen. Die Zahlen sind unkomprimierte Dateisummen, keine Messung des Gesamtspeichers oder des tatsächlichen Netzwerkverkehrs.

## Entwickeln und prüfen

`dist/` ist die vollständige Spielwurzel für statisches HTTPS-Hosting. Ein Build oder eine externe JavaScript-Bibliothek ist zum Spielen nicht erforderlich. Zum lokalen Test einen HTTP-Server mit diesem Verzeichnis als Wurzel verwenden. Mit Node.js 24 laufen die Prüfungen ohne Installation von Paketen.

```sh
npm run check
npm test
```

| Bereich | Dateien |
| --- | --- |
| Start, Installation und Eingabe | `dist/index.html`, `dist/manifest.webmanifest`, `dist/icons/`, `dist/game.js`, `dist/controls.js` |
| Simulation, Funde und Spielstand | `dist/trail.js`, `dist/seasons.js`, `dist/progress.js`, `dist/backup.js` |
| Bewegung und Kamera | `dist/animal.js`, `dist/follow.js`, `dist/camera-math.js` |
| Wald, Licht und Geometrie | `dist/forest.js`, `dist/forest3d.js`, `dist/light.js`, `dist/renderer.js`, `dist/static-mesh.js` |
| Darstellung ohne WebGL 2 | `dist/scene.js` und die gemeinsam genutzten Animationsseiten |
| Auslieferungsprüfung und Spieltests | `tests/` |

Für eine neue Kachelnummer gibt es das Originalmotiv in `design/sammy.webp` und den Generator `design/kachel.cjs`. Der Generator benutzt `@napi-rs/canvas` 0.1.100 nur für die Erstellung der Symbole. Mit `node design/kachel.cjs 01` entstehen die V01-Dateien. Bei einer neuen Version Dateinamen, Anzeigen, Manifest, Sicherungsnamen und Prüfungen gemeinsam anpassen. Die Kennung der installierten App sowie die Spielstandschlüssel bleiben versionsübergreifend gleich.

Die Herkunft des Quellstands und Hinweise zur späteren Integration stehen in [TRENNUNG.md](TRENNUNG.md).
