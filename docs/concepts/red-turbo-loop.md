# Squirrel Splash – Special 01: Red Turbo Loop

Status: Konzeptentwurf, noch nicht implementiert.

## Design
- Knallrot (#FF2020), glänzender Kunststoff, passend zur bestehenden 3D-Cartoon-Optik.
- Gleichmäßiger, möglichst kreisförmiger 360°-Looping nach dem Vorbild einer Minigolf- oder Hot-Wheels-Bahn.
- Breite Fahrfläche, abgerundete leicht erhöhte Seitenränder, weiße Richtungspfeile.
- Einfahrt auf Wasserhöhe; durchgehende Fahrbahn mit räumlich versetzter Ein- und Ausfahrt, damit sich die Fahrwege nicht überschneiden.
- Ausfahrt sanft nach oben gebogen (15–25° als vorläufiger Richtwert), sodass ein kleiner Sprung möglich ist.

## Spielablauf
Das Eichhörnchen fährt mit seinem Jet-Ski in den Looping, vollzieht eine vollständige vertikale Drehung und verlässt die Bahn über die kleine Sprungausfahrt. Anschließend landet es mit Wasserspritzern wieder auf der Wasseroberfläche.

## Belohnung pro Looping-Durchgang
- Eicheln im Verhältnis 3:2:1 anbieten: drei goldene, zwei silberne und eine normale Eichel je sechs Eicheln (50 %, 33⅓ %, 16⅔ %).
- Beispiel für einen vollständigen Durchgang: 3 goldene, 2 silberne und 1 normale Eichel. Die absolute Anzahl kann später angepasst werden, das Verhältnis bleibt erhalten.

## Verbindliche Anforderungen: Animation, Steuerung und Fairness
- Sobald Sammy den Looping antritt, übernimmt das Spiel automatisch die vollständige Bewegung entlang der Fahrbahn einschließlich Ausfahrt, Sprung und Landung. Der Spieler muss weder lenken noch boosten oder andere Eingaben machen.
- Während der eigentlichen Looping-Animation erscheint bei Sammy eine gut lesbare Sprechblase mit dem exakten Text: „jippieayeah du Schweinebacke“. Sie erscheint nicht erst nach der Landung. Position und Anzeigedauer so wählen, dass der Text auf dem Smartphone lesbar bleibt. Vorerst keine Sprachausgabe erforderlich.
- Die normale Spielersteuerung wird erst nach abgeschlossener Landung im regulären Spielfeld wieder freigegeben. Eingaben während der automatischen Sequenz dürfen keine ungewollte Aktion bei der Rückgabe auslösen.
- Fairness-Regel: Ausfahrt, Sprungbahn, Landepunkt und anschließender Reaktionsbereich müssen frei von gefährlichen Hindernissen sein. Auch bereits vorhandene oder bewegliche Hindernisse dürfen dort keinen unmittelbaren Treffer verursachen.
- Während der automatischen Sequenz darf Sammy keinen Schaden durch Hindernisse erleiden. Nach der Landung muss ausreichend Zeit zum Reagieren und Ausweichen bestehen, bevor eine Kollision wieder möglich ist. Als vorläufige Umsetzung einen konfigurierbaren Sicherheitsbereich bzw. eine kurze Schutzzeit vorsehen; genaue Dauer und Distanz später im Spieltest bestimmen.
- Die vorgesehenen Eichel-Belohnungen bleiben während der automatischen Durchfahrt einsammelbar; die Fairness-Regel darf deren Erhalt nicht verhindern.

## Spielzeit während des Loopings (verbindlich)
- Die Spielzeit pausiert exakt beim Eintritt in den automatischen Looping-Modus: sobald Sammy in Fahrtrichtung in den Looping-Eingang eingefahren ist und die aktive Spielersteuerung deaktiviert wird. Die bloße Annäherung an den Eingang pausiert die Zeit nicht.
- Während der gesamten automatischen Sequenz (Looping mit Sprechblase „jippieayeah du Schweinebacke“, Ausfahrt, Sprung und Landung) bleibt der Spielzeit-Timer unverändert. Animation, Bewegung und Eichel-Sammeln laufen weiter; keine globale Spielpause.
- Erst nach abgeschlossener Wasserlandung im regulären Spielfeld werden Spielersteuerung und Spielzeit gleichzeitig wieder freigegeben. Der Timer läuft vom zuvor eingefrorenen Wert weiter, ohne Zeitsprung oder Abzug der Animationsdauer.
- Die bestehende Fairness-Regel für den sicheren Landebereich und die anschließende Reaktionszeit bleibt erhalten.

## Auftreten pro Level (verbindlich)
- Der Red Turbo Loop erscheint zunächst genau einmal pro Level bzw. Map in der regulären Spielroutine.
- Zeitpunkt: exakt 20 Sekunden aktive Spielzeit nach Beginn des jeweiligen Levels, nicht 20 Sekunden nach Beginn des gesamten Spiels.
- Für jede neue Map beginnt die Zeitmessung und die einmalige Looping-Auslösung erneut. Pausierte Spielzeit und Map-Zwischensequenzen zählen nicht zu den 20 Sekunden.
- Kein erneutes Auftreten innerhalb desselben Level-Durchgangs. Die Häufigkeit und der Zeitpunkt sollen später anpassbar sein.
- Das Erscheinen des Loopings löst noch keine automatische Fahrt oder Timer-Pause aus; diese beginnen wie bisher erst bei tatsächlicher Einfahrt.

## Abweichende Auftretensregel im Story-Modus (verbindlich)
- In jedem Story-Level mindestens ein Red Turbo Loop pro Levelversuch, zu einem zufälligen Zeitpunkt innerhalb der 180 Sekunden aktiver regulärer Spielzeit. Die feste 20-Sekunden-Regel und Beschränkung auf genau einen Auftritt gelten im Story-Modus nicht; weitere Auftritte und Zufallsfenster bleiben offen.
- Eine faire Gelegenheit zur Einfahrt sicherstellen. Timer-Pause beginnt weiterhin erst bei tatsächlicher Einfahrt. Für freies Spiel bleibt die bisherige Auftretensregel unverändert.

## Abnahmekriterien
- Genau ein Looping pro Level bei 20 Sekunden aktiver Level-Spielzeit; keine doppelte Auslösung.
- Spielzeit bleibt ab Steuerungsentzug bis zur Landung unverändert und läuft bei Rückgabe der Steuerung ohne Verlust der Animationszeit weiter.
- Vollständiger Looping samt Landung ohne Spielereingabe möglich.
- Sprechblase mit exaktem Text während der Looping-Animation sichtbar.
- Steuerung erst nach Landung zurückgegeben.
- Kein unvermeidbarer Treffer während der Sequenz oder unmittelbar nach der Landung, auch bei ungünstigem Objekt-Spawning.

## Spätere Umsetzung
- 3D-Konzeptansichten von oben, beiden Seiten, vorne, hinten und perspektivisch erstellen.
- Fahrbahn und Bewegungsbahn aufeinander abstimmen; gleichmäßige Bewegung und Orientierung entlang der Bahn testen.
- Übergänge zwischen normaler Steuerung, Looping und Sprung prototypisch prüfen.
- Abmessungen, Geschwindigkeit, Boost-Verhalten und Kameraführung anhand des bestehenden Spiels festlegen.

Dieses Dokument hält die Designidee fest. Es enthält keine Implementierung und verändert keine Spiellogik.
