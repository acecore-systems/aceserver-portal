---
title: 'Minecraft-Skin-Maker nutzen | Text, Bilder, 3D-Bearbeitung und PNG-Export'
description: 'Neue Minecraft-Skins aus Text und optionalem Bild erstellen, Classic oder Slim wählen, in 3D prüfen und als 64×64-PNG speichern. Du kannst auch eine eigene 64×64-PNG laden und ohne KI von Hand bearbeiten.'
date: 2026-09-30T21:15:00+09:00
author: Gui
tags: [Minecraft, Aceserver, Skin Maker]
image: /uploads/stories/minecraft-skin-maker-cover-v2.webp
imageAlt: 'Illustration weißer Blockfiguren und einer Farbpalette als Symbol für die Skin-Erstellung. Kein generiertes Skin-Beispiel.'
relatedStories: [aceserver-beginners-guide]
translationOf: minecraft-skin-maker-guide
sourceHash: sha256:e85aede870eacb70779291fb8c2942c97d91702086c03f20a439331a2cd6c26a
lastUpdated: 2026-12-21T09:45:00+09:00
---

Der [Skin Maker](/de/skin-maker/) erstellt neue Minecraft-Skins aus Text und optionalem Referenzbild. Prüfen Sie das Ergebnis in 3D und speichern Sie ein 64×64-PNG. Du kannst auch eine eigene 64×64-PNG laden und ohne KI von Hand bearbeiten.

Wählen Sie für den ersten Versuch das Armmodell und beschreiben Sie Kleidung und Farben kurz, um einen Skin zu erstellen. Prüfen Sie vor der Verwendung des PNG im [offiziellen Skin-Leitfaden](https://www.minecraft.net/en-us/article/what-is-minecraft-skin), ob Ihre Edition und Ihr Gerät Bilder importieren können. Das PNG lässt sich auch ohne Veröffentlichung im Store speichern und verwenden.

## 1. Armtyp und Aussehen wählen

Classic hat 4px-Arme, Slim 3px-Arme. Beschreiben Sie Farben oder Kleidung. Optionale Bilder: PNG, JPEG oder WebP bis 5 MB. Nach der Generierung können Sie unter „Skin bearbeiten“ Körperteil, Fläche und Ebene wählen und Pixel zeichnen oder füllen. Für KI-Änderungen wählen Sie ein Rechteck, die sichtbare Fläche oder einen Körperteil und stimmen dem Senden des aktuellen Skins und der Anweisungen zu. Pixel außerhalb bleiben erhalten. Manuelle und KI-Änderungen lassen sich rückgängig machen und wiederholen. Zeichnen sendet keine Daten an die KI. Die Bearbeitung teilt die Generierungslimits.

<figure class="article-diagram article-diagram--skin-arms" data-layout="choices" data-tone="amber" data-count="2" aria-labelledby="diagram-skin-arms"><figcaption><strong id="diagram-skin-arms">Unterschied zwischen Classic- und Slim-Armen</strong><span>Die Skizzen zeigen die Armbreite, keine generierten Skins. Wählen Sie im Spiel dasselbe Modell wie bei der Erstellung.</span></figcaption><ol class="article-diagram__nodes"><li><strong>Classic</strong><img src="/uploads/stories/skin-arm-classic-diagram.svg" alt="Arme sind 4px breit" width="240" height="300" loading="lazy" decoding="async"/><span>Arme sind 4px breit</span></li><li><strong>Slim</strong><img src="/uploads/stories/skin-arm-slim-diagram.svg" alt="Arme sind 3px breit" width="240" height="300" loading="lazy" decoding="async"/><span>Arme sind 3px breit</span></li></ol></figure>

Male mit dem Stift direkt auf dem 3D-Modell. Ziehe mit der rechten Maustaste oder den Hintergrund zum Drehen und nutze das Mausrad zum Zoomen. Auf Touchscreens wähle „Drehen / zoomen“. Mit „Nur das ausgewählte Körperteil anzeigen“ erreichst du die Innenseiten der Arme. Beim Bearbeiten der Basis wird die äußere Ebene ausgeblendet. Die ausgewählte 2D-Seite eignet sich für feine Anpassungen.

### Mit einer eigenen PNG beginnen

Wähle im linken Eingabebereich die Bearbeitung deines eigenen Skins, stelle die gemeinsame Auswahl Classic oder Slim passend zum Skin ein und lade eine 64×64-PNG mit höchstens 1 MB. Beim Wechsel zwischen diesem Modus und der KI-Erstellung bleiben Eingaben und aktuelle Bearbeitungen erhalten. Die Basisebene muss undurchsichtig sein; das alte Format 64×32 wird nicht unterstützt. Graustufen-PNGs und teilweise transparente äußere Ebenen werden unterstützt.

Das erfolgreiche Laden einer neuen Datei ersetzt den aktuellen Skin und den Rückgängig-Verlauf. Speichere Arbeiten, die du behalten möchtest, vorher als PNG. Ein fehlgeschlagener Import erhält Skin und Verlauf. Laden und manuelles Bearbeiten finden im Browser statt, ohne den Skin an die KI zu senden. Teilweise KI-Bearbeitungen erfordern eine gesonderte Zustimmung und Ausführung. Die folgenden Generierungsschritte gelten für die KI-Erstellung.

## 2. Zustimmen und warten

Bestätigen Sie Bildrechte und Verarbeitung vor dem Senden. Text und Bilder gehen an den konfigurierten Anbieter Meta API oder Cloudflare Workers AI. Keine persönlichen oder geheimen Daten eingeben. Erzeugung kann Minuten dauern oder durch Grenzen/Auslastung scheitern; beachten Sie die Anzeige.

## 3. In 3D prüfen

Prüfen Sie Vorderseite, Rücken und Seiten. Ziehen zum Drehen; automatische Drehung und äußere Schicht lassen sich umschalten. KI-Ergebnisse können abweichen; prüfen Sie Arme und Kleidungsübergänge vor dem Speichern.

Schalte das Raster ein, um Pixelgrenzen auf dem 3D-Modell zu sehen. Es folgt der Drehung, den Ebenen und der Slim-Form. Das Raster dient nur als Bearbeitungshilfe und erscheint nicht in der gespeicherten PNG.

<figure class="article-diagram" data-layout="flow" data-tone="violet" data-count="3" aria-labelledby="diagram-skin-check-save"><figcaption><strong id="diagram-skin-check-save">Vom gewählten Einstieg bis zum Speichern</strong><span>KI-Generierung und das Laden einer eigenen PNG sind zwei Einstiege. Prüfe in beiden Fällen die Bearbeitungen vor dem Speichern.</span></figcaption><ol class="article-diagram__nodes"><li><span class="article-diagram__symbol"><span aria-hidden="true">1</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 17 9-12 5 4-10 11H4Z"/><path d="m12 8 5 4M4 20l1-3"/></svg></span><strong>Mit KI erzeugen oder eigene PNG laden</strong><span>Die Generierung erfordert Nutzungsrechte und KI-Zustimmung. Deine PNG wird im Browser geladen.</span></li><li><span class="article-diagram__symbol"><span aria-hidden="true">2</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m12 2 10 5v10l-10 5-10-5V7Zm0 10v10M2 7l10 5 10-5"/></svg></span><strong>Alle Seiten in 3D prüfen</strong><span>Prüfen Sie Vorderseite, Rückseite, Seiten, Arme und Kleidungskanten.</span></li><li><span class="article-diagram__symbol"><span aria-hidden="true">3</span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="M4 2h13l5 5v15H2V2Zm2 0v7h12V3M6 22V13h12v9"/></svg></span><strong>64×64-PNG speichern</strong><span>Speichern Sie vor dem Schließen der Seite und importieren Sie mit demselben Spielmodell.</span></li></ol></figure>

## 4. Speichern und im Spiel importieren

Laden Sie über „64×64-PNG speichern“ herunter und nutzen Sie den eigenen Skin-Import im Spiel. Wählen Sie dort dasselbe Classic-/Slim-Modell. Import und Unterstützung hängen von Edition und Gerät ab; universelle Kompatibilität ist nicht zugesichert. Die Website speichert weder Ihren Eingabetext noch das Referenzbild. Unveröffentlichte Skins gehen beim Schließen der Seite verloren; speichern Sie daher zuerst das PNG.

## 5. Ausgewählte Skins im Store veröffentlichen

Geben Sie dem Skin nach der Erstellung einen Namen und stimmen Sie dem kostenlosen Download und der Nutzung durch alle zu, um ihn im [Skin-Store](/de/skin-maker/store/) zu veröffentlichen. Die Veröffentlichung ist freiwillig; gespeichert werden nur der Name und der generierte Skin. Sie können die Veröffentlichung innerhalb von 24 Stunden nach der Erstellung zurücknehmen, solange diese Erstellungsseite geöffnet bleibt.

Das Laden einer eigenen PNG ermöglicht keine Veröffentlichung im Store. Ersetzt du einen generierten Skin oder eine Store-Kopie durch eine neue PNG, stehen auch die bisherigen Veröffentlichungs- und Rücknahmefunktionen nicht mehr zur Verfügung.

## 6. Einen Store-Skin kopieren und bearbeiten

Wähle „Kopieren und bearbeiten“ auf einer Karte oder in der 3D-Ansicht, um eine Kopie im Skin Maker zu öffnen. Armtyp und Pixel bleiben erhalten. Zeichne in 3D oder stimme einer partiellen KI-Bearbeitung zu. Das Original wird nie überschrieben. Speichere das PNG oder gib einen Namen ein und stimme der Veröffentlichung als separaten Skin zu. Kopieren veröffentlicht nichts automatisch. Weitere Änderungen nach Veröffentlichung werden zu einem neuen Werk. Die Rücknahme der Kopie betrifft das Original nicht.

Veröffentliche innerhalb von 24 Stunden nach dem Kopieren, solange das Original öffentlich ist. Die Schlüssel zur Veröffentlichung und Rücknahme bleiben nur auf dieser Seite. Kopieren und manuelles Bearbeiten verbrauchen kein KI-Kontingent. KI-Änderungen teilen die Generierungslimits. Kopien sind auf fünf Veröffentlichungen pro Tag und eine pro Minute begrenzt; zusätzlich gilt ein Seitenlimit.

## Einen Skin für dich ausprobieren

Dupliziere einen Skin aus dem Store, ändere nur die Farbe der Ärmel und prüfe die Rückansicht. Speichere die PNG-Datei. Du musst deine Änderung nicht im Store veröffentlichen. Benenne die Datei nach dem geänderten Teil, damit du sie später leichter mit dem Original vergleichen kannst.
