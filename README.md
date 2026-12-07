# CD Cover Creator

Kleines Programm zum Gestalten von Covern für CD-/DVD-Hüllen – Vorderseite, Rückseite und Rücken –
mit eigenen Bildern und Texten. Läuft komplett lokal im Browser, ohne Installation und ohne Internet.

## Starten

- `start.bat` doppelklicken **oder**
- `index.html` im Browser öffnen (Edge, Chrome oder Firefox).

## Funktionen

- **Format:** Standard ist eine Hülle mit 13,5 × 19 cm und 1,4 cm Rücken (hochkant). Querformat (19 × 13,5 cm), eine Slim-Hülle oder eigene Maße lassen sich einstellen.
- **Seiten:** Vorderseite, Rückseite, Rücken und „Gesamt“ (ein Bild bzw. Text über das ganze Cover).
- **Hintergrund:** Farbe und/oder Bild (füllen, einpassen, strecken, zoomen, verschieben, Deckkraft).
- **Elemente:** beliebig viele Texte (mehrzeilig, Schriftart, Größe in pt, Farbe, Kontur, Schatten, Drehung) und Bilder (z. B. ein Logo).
  Elemente lassen sich in der Vorschau mit der Maus verschieben.
- **Bedienung:** Bilder aus dem Explorer direkt auf eine Seite ziehen (wird Hintergrund), Elemente an den Ecken skalieren
  und am runden Griff drehen, Rückgängig/Wiederholen (Strg+Z / Strg+Y), Zoom (Strg + Mausrad), Ebenen ein-/ausblenden.
  Alle Tastenkürzel stehen im Hilfe-Dialog (?-Knopf oben rechts).
- **Beschnitt** (Standard 2 mm): Hintergründe laufen über die Schnittkante hinaus, damit beim Ausschneiden keine weißen Ränder bleiben.

## Export (alles mit 300 dpi)

| Knopf             | Ergebnis                                                                       |
|-------------------|--------------------------------------------------------------------------------|
| Cover (PNG)       | Ganzes Cover (Rückseite + Rücken + Vorderseite) als Bild, auf Endformat beschnitten |
| Vorderseite (PNG) | Nur die Vorderseite, z. B. als Album-Cover                                     |
| A4 (PNG / PDF)    | A4-Seite in Originalgröße mit Schnitt- und Falzmarken, bereit zum Drucken      |

Passt das Cover nicht am Stück auf A4 (z. B. im Querformat mit 39,4 cm Gesamtbreite), wird es
automatisch in zwei Teile geteilt: Rückseite + Rücken und Vorderseite.

**Drucken:** Beim Drucken der PDF „Tatsächliche Größe“ bzw. „100 %“ wählen, nicht „An Seite anpassen“.

## Projekte

Die Arbeit wird automatisch im Browser zwischengespeichert. Mit „Projekt speichern“ wird eine
`.cdcover.json`-Datei (inklusive Bilder) erzeugt, die später mit „Projekt öffnen…“ wieder geladen werden kann.
