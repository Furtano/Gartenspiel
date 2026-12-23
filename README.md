# Garten in Arles

[Jetzt im Browser spielen](https://furtano.github.io/Gartenspiel/)

Ein Gartenspiel mit Phaser 4.3.0 und JavaScript. Auf 15 Feldern ziehst du Pflanzen auf,
entdeckst Kreuzungen und erfüllst Aufträge aus dem Dorf. Die Jahreszeiten wechseln,
der Regen gießt deine Pflanzen und nachts leuchten Glühwürmchen. Spielbar auf Deutsch
und Englisch mit Maus, Touch oder Tastatur.

![Der Garten im Frühling](screenshots/garten.jpg)

## Die erste Ernte

1. Wähle eine Sorte mit den Tasten 1 bis 7 oder über die Leiste. Säe auf einem Plus.
2. Gieße mit der Taste 8 oder der Kanne, sobald du einen blauen Tropfen siehst.
   Wasser reicht für 12 Sekunden Wachstum. Regen und Schnee füllen es nach.
3. Ernte mit der Taste 9 oder dem Korb. Ein Stern bedeutet Bestäubung und ein
   zusätzliches Erntestück. Ziehe über mehrere Felder, um sie zusammen zu bearbeiten.
4. Verkaufe im Markt, beliefere das Dorf oder stelle Marmelade, Tee und Sträuße her.

Unter **Pflege** findest du Hacke, Kompost, Glashaus, Marienkäfer und freigeschaltete
Kreuzungen. Jäten liefert Kompost für die nächste Ernte. Marienkäfer vertreiben
Raupen. Im Glashaus gilt der Saisonbonus ganzjährig und einmal Gießen genügt.
Seltene Farben und goldene Früchte erhöhen den Ertrag.

Mit + und − zoomst du. Am Rand schwenkt die Kamera. Der gebogene Pfeil nimmt die
letzte Feldaktion zurück. Im Menü findest du die Anleitung, die automatische
Werkzeugwahl und getrennte Lautstärkeregler.

## Das Dorf und die Galerie

Ein Spieltag dauert 96 Sekunden. Nach zwei Tagen beginnt die nächste Jahreszeit.
Saisonpflanzen brauchen 25 % weniger Wachstumszeit. Preise ändern sich durch Nachfrage
und Verkäufe. Im Tagebuch stehen deine Tagesziele, Erfolge und Hinweise auf zwei
Kreuzungen. Ab Stufe 10 kannst du Prestige wählen und für die nächste Runde einen
dauerhaften Preisbonus erhalten.

Bei jedem Saisonfest gibt es eine Medaille zu gewinnen. Erfolge schalten fünf Gemälde
frei. Wähle ein Bild als Hintergrund oder lade es als PNG herunter.

| Dorfplatz | Galerie |
| --- | --- |
| ![Auftrag und Werkstatt](screenshots/dorf.jpg) | ![Morgenlicht in der Galerie](screenshots/galerie.jpg) |

## Speichern und Offline-Spiel

Das Spiel speichert drei Gärten im lokalen Browserspeicher. Uhrzeit und Tagesziele
pausieren bei geschlossenem Spiel. Gegossene Pflanzen wachsen bis zum nächsten
Wasserbedarf weiter. Mit Export und Import im Menü kannst du deinen Garten auf ein
anderes Gerät übertragen. Verschiedene Browserprofile, Hostnamen und Ports verwenden
getrennte Speicher. Vor dem Löschen der Websitedaten solltest du deine Gärten exportieren.

Nach dem ersten vollständigen Laden über HTTPS oder localhost kann der Produktionsbuild
offline genutzt werden. Unterstützte Browser bieten die Installation als Web-App an.

## Entwicklung

Benötigt Node.js ab 22.12 und npm.

```sh
npm ci
npm run dev
```

- `npm test` prüft Spiellogik, Speicherformate und Sync-Dienst.
- `npm run build` erzeugt die Anwendung in `dist/`.
- `npm start` liefert diesen Build mit dem optionalen Sync-Dienst auf Port 4180 aus.
- `npm run pages` erzeugt die statische Version in `docs/`. GitHub Pages veröffentlicht
  diesen Ordner vom Branch `main`. Bei Änderungen an öffentlichen Assets die Cache-Version
  in `public/sw.js` erhöhen und den statischen Build erneuern.

## Optionaler Geräteabgleich beim Selbsthosting

Die GitHub-Pages-Ausgabe speichert ausschließlich lokal. Der Entwicklungsserver und
der eigene Node-Server unterstützen zusätzlich einen gemeinsamen Satz aus drei Gärten.
Beim ersten Start wird in `.arles-data/access.txt` ein privater Schlüssel angelegt.
Dieser Ordner gehört weder ins Repository noch in das öffentliche Webverzeichnis.

Öffne **Menü → Geräteabgleich** und gib auf jedem Gerät denselben Schlüssel ein.
Der aktive Garten wird im Spiel alle 12 Sekunden abgeglichen. Wenn auf dem Server
eine andere Version vorliegt, wähle bewusst zwischen **Serverstand laden** und
**Lokal behalten**. Ein Export vor dem Ersetzen schützt die bisherige Version.
Über **Trennen** entfernst du den Schlüssel aus dem aktuellen Browserspeicher.

Der Server bindet standardmäßig an die lokale Adresse 127.0.0.1. Für eigenes Hosting
können HOST, PORT und ARLES_DATA gesetzt werden. Nutze eine einzelne Serverinstanz,
ein persistentes privates Datenverzeichnis und einen HTTPS-Reverse-Proxy.
Wer den Schlüssel besitzt, kann alle drei Server-Spielstände lesen und ersetzen.
