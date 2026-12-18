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

## Abnahmekriterien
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
