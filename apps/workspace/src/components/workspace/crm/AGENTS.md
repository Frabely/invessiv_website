# AGENTS.md — Workspace CRM (UI)

Gilt für `apps/workspace/src/components/workspace/crm/**`. Ergänzt die Repo-Root-`AGENTS.md` und
`apps/workspace/src/app/[locale]/(app)/crm/AGENTS.md`.

## Sprachregel

Inhalte von `AGENTS.md`-Dateien werden auf Deutsch gepflegt.

## Struktur

- Gruppierte Subfolder nach Verantwortung: `shell/`, `list/`, `form/`, ab Task 05 `detail/`, ab Task 06 `contacts/`,
  ab Task 40 `services/` (Leistungstemplatekatalog), ab Task 41 `projects/` (Projektleistungen im Projekt-Canvas).
  Ab Task 50 zusätzlich `shared/section-collapse-toggle/`, `shared/mock-section-card/`,
  `projects/project-switcher-tabs/`, ab Task 53 `files/` (Dateien & Links). Projektkopf (Status, Titel, Owner) liegt in
  `projects/project-overview/`; Prozessleiste und Chat-Dock kommen aus `@invessiv/ui`. Ab Task 57 liegt der
  Projekt-Editor in `projects/project-editor-dialog/`, die Schrittliste in `projects/process-step-editor/`.
- Pro Komponente ein Ordner `<gruppe>/<name>/<name>.tsx` mit co-located `<name>.module.css` und Test.
- App-neutrale Grundbausteine (Dialog, Formularfeld, Button, Badge, Empty-State) kommen aus `@invessiv/ui`, nicht aus
  Kopien. Domänenneutrale Workspace-Bausteine erst bei tatsächlicher Wiederverwendung nach `workspace/shared/`.

## Verbindlich

- **Keine Fachlogik im Client.** Eindeutigkeit, Owner, Status und Primärkontakt-Invariante entscheidet der Server.
  Der Dialog validiert nur Format und Pflichtfelder, damit Fehler früh sichtbar sind.
- **Mutationen nur über `src/client/crm/**`** und damit über die API-Routen; danach `router.refresh()`.
- **Versionierte Writes über `useVersionedMutation`:** Ein Konflikt übernimmt den aktuellen Stand und behält die
  Eingaben; nichts wird still verworfen. Der Hook gehört zu **Dialogen**: Er schließt nach Erfolg und ruft
  `router.refresh()`. Flächen, die nach dem Schreiben offen bleiben (Listen mit Verschieben/Entfernen, Formulare
  auf der Seite, Sofort-Schalter) nutzen `useVersionedCommand` (`src/hooks/workspace/`): Er hält den Busy-Zustand und
  sortiert die Antwort in `Saved`, `Conflict` (mit `current`) und `Failure` (`VersionedMutationOutcome`); was jedes Ergebnis
  zeigt, entscheidet die Fläche. Ein Konflikt übernimmt `current` und nennt ihn, jeder andere Fehler erscheint als Text,
  Eingaben bleiben.
- **Schreibaktionen erscheinen nur, wenn die Page ein Ziel übergibt.** Kein deaktivierter Platzhalter.
- **Texte ausschließlich aus `src/i18n/dictionaries/workspace/crm/**`**, DE und EN parallel. Statuswerte werden über
  den Enum-Wert im Dictionary aufgelöst. **Ausnahme:** Systemrollen-Labels (`SystemRoleKey` → übersetzter Name) kommen
  aus `SettingsPermissionsDictionary.systemRoles` über `resolveRoleLabel` (`src/lib/workspace/access/role-label.ts`) —
  auch in Portal-Access-Komponenten (`portal-access/**`). Systemrollen sind ein auth-weites Konzept, keine
  CRM-spezifische Übersetzung; eine zweite, separat gepflegte Übersetzung derselben Rolle ist die Fehlerquelle, die
  diese Ausnahme vermeidet.
- **Kundennummern** nur im View über `formatCustomerNumber` formatieren.
- **Keine PII in URLs, Logs oder Activity-Metadaten.** Query-Parameter tragen ausschließlich IDs und Modi.
- Farben nur über Theme-Tokens, Zustände über `data-*`; Dark und Light gleichwertig, mobil zuerst.

## Projektleistungen (ab Task 41)

- Der Leistungsbereich im Projekt-Canvas ersetzt den bisherigen „Coming soon"-Slot. Er wird **nur** gerendert, wenn die
  Page das Projekt in `readableProjectIds` übergibt; ohne Leserecht gibt es keinen Platzhalter und keinen Hinweis
  darauf, dass es den Bereich gibt.
- Zuweisen und Bearbeiten erscheinen nur für Projekte in `writableProjectIds`. Die Rechte kommen pro Projekt aus der
  Page (`canOn`), nie aus einer Auswertung im Client.
- Die Zuweisung geht ausschließlich über ein **aktives** Template. Der Dialog belegt die Angebotsfelder (`LineItemFields`) aus dem
  Template vor; was danach geändert wird, gilt nur für dieses Projekt. Der Client synchronisiert nie zurück zum
  Katalog.
- Preise werden im View über `formatEuroCents` formatiert, rechtsbündig und mit `tabular-nums`. Der Ledger zeigt keine
  Summe — Projektwerte entstehen in Task 42.
- Leerer Zustand erklärt den Zweck des Bereichs und unterscheidet Schreib- von Leserecht. Ist der Katalog ohne aktives
  Template, führt der Weg sichtbar dorthin statt in einen leeren Dialog.

## Prozessleiste und Feedbackrunden (ab Task 57)

Plan: `apps/workspace/plans/crm/16-feedbackrunden/57-feedbackblock-und-kontingent.md`.

- Die Leiste besteht aus Freitext-Schritten und **einzelnen Rundenschritten** (`feedbackRoundPositions`). Jede Runde
  wird im Editor über „+ Runde“ einzeln hinter einer Zeile eingefügt; es gibt keinen Block und kein Zahlenfeld. Die
  Rundennummer folgt aus der Reihenfolge, das Kontingent aus der Anzahl (serverseitig abgeleitet).
- Editor-Operationen laufen ausschließlich über `common/patterns/crm/project-process-plan.ts`, die Anzeige in CRM und
  Portal ausschließlich über `buildProjectProcessTrack` + `toProcessTrackSteps` aus `@invessiv/common`. Kein zweiter
  Weg, Positionen oder Rundennummern in einer Komponente zu berechnen.
- **Darstellung wie im Onboarding-Bogen:** `ProcessTrack` läuft kompakt (`density="compact"`), und
  `toProcessTrackSteps(items, currentIndex, statusLabels)` liefert je Schritt Füllung, Farbe, Haken und den
  ausgeschriebenen Status: beendet grün mit Haken, laufend blau auf getönter Fläche, offen neutral. Rundenschritte
  bleiben warm (Akzent-Variante); nur die laufende Runde trägt die Sprechblasen-Marke (`flagged`). Die Statuswörter
  kommen aus `projects.phaseStatus` (CRM) bzw. `widgets.project.stepStatus` (Portal). Keine Komponente setzt Farbe
  oder Marke selbst.
- Es gibt keine Label-Erkennung: Ein Freitext-Schritt „Feedback“ ist ein normaler Schritt.
- Rundenschritte sind im Select „Aktueller Prozessschritt“ nicht wählbar; ein Klick auf eine Runde in der Leiste öffnet
  den Editor ohne Vorauswahl.
- Speichern läuft über `useVersionedMutation`; ein Konflikt übernimmt den aktuellen Stand und behält die Eingaben.
- Nummern in der Positionsspalte zählen nur Freitext-Schritte. Der sichtbare Button-Text („Runde“) steht am Anfang des
  zugänglichen Namens (WCAG 2.5.3).

## Feedbackrunden intern (ab Task 60)

Plan: `apps/workspace/plans/crm/16-feedbackrunden/60-ui-uebergabe-und-kundenbogen.md`.

- Komponenten liegen unter `feedback-rounds/`; Orchestrator ist `project-feedback-section`. Die Sektion existiert nur,
  wenn die Page ein `FeedbackRoundsViewModel` für das offene Projekt baut (`lib/workspace/crm/feedback-rounds-view-model.ts`).
- **Keine Fachlogik im Client.** Ob übergeben werden darf und warum nicht, kommt als `canHandOver` bzw.
  `handOverBlocker` vom Server; die UI zeigt nur Button oder Grundtext. Künftige Statusbuttons (Task 61) entstehen
  ausschließlich aus `canTransition` (`@invessiv/common/patterns/crm/feedback-round-state`), nie aus eigenen Abfragen.
- Ohne `projects.write` fehlt „Runde übergeben“ vollständig, ebenso der Sperrgrund. Anhänge und ZIP nur mit
  `files.read`; Punkte selbst sind ohne Dateirecht lesbar.
- Projektwahl und Runden-Detail sind URL-State (`project`, `feedbackRound`) über `useCockpitSelection`; Links entstehen
  nur über `buildCustomerCockpitHref` mit `CockpitSelection`. Eine fremde Runden-ID öffnet nichts. Der Bereich (`area`)
  gehört zur selben Selektion; ein Link mit Runde öffnet immer den Bereich Feedback.
- Kundentext erscheint nur als Text (`FeedbackItemText`/`LinkedText`), Links in neuem Tab mit
  `rel="noopener noreferrer"`. Portal und CRM teilen `components/shared/feedback/**`.
- Solange eine Runde läuft, ist „Aktueller Prozessschritt“ im Projekt-Editor gesperrt und nennt die Runde.
- **Bearbeitung (ab Task 61):** `feedback-round-status-actions` zeigt genau die internen Ziele, die `canTransition`
  vom aktuellen Status erlaubt; ohne `projects.write` fehlt die Gruppe. Das Gespräch läuft über den
  generischen `feedback-text-dialog` (eine versionierte Schreibaktion mit Text, Konflikt behält den Text),
  „Umsetzung starten“ direkt, der Abschluss über `feedback-complete-dialog` (Prüfliste, danach Angebot „Runde n+1
  übergeben“ nur unterhalb des Kontingents, sonst Abnahme-Hinweis).
- Ergebnisse je Punkt über `feedback-item-result-select` in der Zeile (`StatusRow`, `alignStart`): „Umgesetzt“
  speichert sofort, die beiden anderen öffnen die Antwort mit Vorschau in Kundensicht (`FeedbackItemResult` aus
  `components/shared/feedback/`). Ab Task 78 ist „Noch offen“ immer auswählbar und setzt vorhandene Ergebnisse
  ohne Dialog zurück. Jede explizite Aktion trägt eine neue `commandId`; ein späterer automatischer Retry müsste
  dieselbe Kennung weiterreichen.
- `feedback-result-history` zeigt den internen Verlauf unter dem Ergebnis als zunächst eingeklappte Liste.
  Reihenfolge ist die Punktversion. Ein Mitglied ohne Namen erscheint als „Team“, ein Kontakt mit entfernter
  Portalmitgliedschaft als „Entfernter Kontakt“. Begründungen bleiben
  reiner Text; ohne Einträge fehlt der Bereich. Das Portal bekommt keine Historie.
- Fehlercodes beider Befehle werden nur über `feedbackProcessingError` (`common/patterns/crm/`) in Texte übersetzt.
- **Rückfragen (ab Task 80):** `feedback-clarification-actions` bietet an jedem bearbeitbaren Punkt ohne offene
  Rückfrage „Rückfrage stellen“ und an der offenen „Rückfrage schließen“ (Pflichthinweis), beide über den
  `feedback-text-dialog`. Der Dialog erzeugt die `commandId` selbst: Sie bleibt für einen Retry desselben Texts und
  wechselt mit jeder Textänderung und nach einem Konflikt. Bei vorhandenem Ergebnis nennt der Fragedialog dessen
  Rücknahme. Den Verlauf zeigt der geteilte `FeedbackClarificationThread` (`components/shared/feedback/`) mit
  aufgelösten Namen. Bei offener Rückfrage ist das Ergebnis-Select gesperrt, zeigt „Rückfrage“ und nennt den Grund.
  Aktionskomponente und Dialoge bleiben an einer festen Stelle der Punktzeile gemountet, auch wenn eine Frage
  beantwortet wird oder die Runde während eines offenen Dialogs abgeschlossen wird. Nach Stellen oder Schließen
  liegt der Fokus auf der Aktion am Punkt (`useFocusAfterVersion`, `src/hooks/shared/`: wartet auf die gespeicherte
  Version). Fachliche Konflikte mit aktuellem Punkt werden wie Versionskonflikte in die sichtbare Zeile übernommen;
  der Rücknahmehinweis verwendet denselben Stand wie der nächste Request. Während des Requests ist das Textfeld
  schreibgeschützt; eine gesperrte Runde erhält den Entwurf und sperrt das Absenden. Der Dialog hält die Frage fest, für die er geöffnet wurde; ein Refresh dahinter
  macht aus „Schließen“ nie „Stellen“, und zeigt der Konflikt die Frage erledigt, geht kein zweiter Request raus.
  Die offene Rückfrage eines Punkts liefert überall `findOpenFeedbackClarification` (`@invessiv/common`).
- **Zählen nur über `summarizeFeedbackProcessing`** (`common/patterns/crm/`, auf `getFeedbackItemProcessingState`):
  Fortschritt („{done} von {total} erledigt“ plus offene Rückfragen) und Abschlussdialog. Offene Rückfragen sperren den
  Abschluss mit eigenem Text (`clarificationsOpen`). „Zurück an den Kunden“ gibt es nicht mehr.
- **Eingang (ab Task 62):** `feedback-inbox` (Kopf, Filter, Liste, zwei unterscheidbare Empty-States),
  `feedback-inbox-card` und `feedback-inbox-toolbar`. Filter sind URL-State über
  `feedback-inbox-query` (`common/patterns/crm/`); Karten verlinken nur über `buildCustomerCockpitHref` mit
  Projekt und Runde. „Neu“ steht immer als Symbol **und** Text. Das Runden-Detail stempelt beim Anzeigen über
  `useMarkFeedbackRoundRead`; ein Fehler bleibt still, ein neuer Stempel löst `router.refresh()` für den
  Sidebar-Zähler aus.

## Aufgaben (ab Task 11-3)

- Komponenten liegen unter `tasks/`; die Projektsektion (`project-tasks-section`) und die globale Übersicht
  (`tasks/overview/**`) teilen sich Zeile, Statusauswahl, Handlungsseiten-Badge und Fälligkeitslabel.
- Die Sektion ersetzt den bisherigen „Coming soon“-Slot für Aufgaben und wird **nur** gerendert, wenn die Page das
  Projekt in `readableProjectIds` übergibt. Anlegen, Bearbeiten und Statuswechsel gibt es nur für Projekte in
  `writableProjectIds`; ohne Recht fehlen die Aktionen, sie sind nicht deaktiviert.
- Ein Statuswechsel läuft ausschließlich über `useTaskStatusChange` (Hook): sofort sichtbar, nach Bestätigung per
  Live-Region angekündigt, bei Fehler zurückgesetzt und mit Meldung versehen. Kein zweiter Weg in Komponenten.
- Überfällig und „bald fällig“ werden nie in der Komponente berechnet, sondern über `taskDueStateService`; der Text
  nennt die Dauer, das Symbol ist zusätzlich — nie Farbe allein.
- Mitgliedernamen kommen nur, wenn die Page sie übergibt (`members`, Recht `members.read`). Ohne Namen entfällt die
  Bearbeiter-Angabe bzw. die Bearbeiter-Auswahl.
- Server-Komponenten übergeben Client-Komponenten nur serialisierbare Daten (keine Funktionen); Links entstehen im
  Client aus Basispfaden über die Patterns in `common/patterns/crm/`.

## Cockpit-Layout (ab Task 50, neu geordnet in Ordner 33)

Plan: `apps/workspace/plans/crm/33-cockpit-ux/README.md` (Grundlage: `12c-cockpit-dashboard/50-cockpit-dashboard-redesign.md`).

- Das Cockpit ist ein Vollbild-Dashboard: Kopf (Meta-Zeile, Kennzahlen, „Portal ansehen“), links die Projektarbeit,
  rechts die Kundenspalte aus Karten, ganz rechts der Kundenchat-Dock. Bereiche öffnen nie einen eigenen Dialog;
  nur Aktionen öffnen ihre bestehenden Dialoge.
- **Projektarbeit in Bereichs-Reitern:** Unter der Projektübersicht liegt eine zweite `TabList` in der Reihenfolge von
  `COCKPIT_PROJECT_AREA_VALUES` (Aufgaben, Dateien, Feedback, Onboarding, Stunden, Leistungen). Es erscheinen nur
  Bereiche, die der Aufrufer lesen darf; ohne Bereich gibt es keine Reiterleiste.
- Der Bereich ist URL-State (`area`) und wird ausschließlich über `useUrlSearch` geschrieben. Welcher Bereich offen ist,
  entscheidet nur `resolveCockpitProjectArea`. Links entstehen über `buildCustomerCockpitHref`: Eine Runde setzt den
  Bereich Feedback, ein anderer Kunde und das Schließen entfernen ihn.
  Beim Bereichswechsel bleibt die Runde in der URL, damit die Rückkehr zu Feedback das Detail wieder öffnet.
  Dateifilter und die Anzeige abgeschlossener Aufgaben bleiben bis zum Projektwechsel erhalten.
  Der Portal-Link zum Upload öffnet über `customerFiles=1` die kundenweite Dateikarte.
- **Nur der aktive Bereich ist gemountet.** Was beim Anzeigen etwas auslöst (Lesestempel einer Feedbackrunde),
  passiert so nur sichtbar. Die Panels der übrigen Reiter bleiben leer und `hidden` im DOM.
- Bereichsabschnitte nutzen `CollapsibleSection` mit `variant="panel"`: kein Toggle, Titel nur für Screenreader,
  Anzahl und Aktion im Kopf. Der Buchungsdialog aus `ProjectHoursCanvas` liegt außerhalb der Bereiche.
- **Kundenspalte aus Karten** (`variant="card"`): eingeklappt, Kurzstatus im Kopf, Aktionen erst nach dem Aufklappen.
  „Zusammenarbeit“: Leistungsanfragen, Dateien & Links, Stundenkontingent; „Zugänge & Sicherheit“: Zugangsdaten,
  Portalzugang, Zugriff. Leistungsanfragen öffnen sich bei offenen oder angesteuerten Anfragen selbst.
- **Unterdialoge liegen außerhalb des einklappbaren Körpers**, damit sie sich auch bei eingeklappter Karte öffnen
  (auch über das Owner-Badge in der Meta-Zeile).
- **CTA-Regel:** Köpfe von Abschnitten, Bereichen und Karten tragen nie eine Primäraktion, sondern
  `SecondaryCtaButton`/`SecondaryCtaLink` mit `size={ButtonSize.Control}`; Anlegen mit `+` vor dem Text,
  Seitenwechsel mit `→` hinter dem Text. Primär bleiben Ablaufschritte im Inhalt (Statusaktionen einer
  Feedbackrunde), Dialog-Bestätigungen und „Projekt anlegen“ im leeren Zustand. Neben den Projekt-Reitern ist
  „Projekt anlegen“ ein Icon-Button (`variant="quiet"`, `size="icon"`, `aria-label` und `title`).
- **Kennzahlen zeigen nur echte Werte.** „Offenes Feedback“ zählt über `buildOpenFeedbackKpiViewModel` dieselben
  Runden wie der Feedback-Eingang und verlinkt die erste davon; ohne lesbares Projekt fehlt die Kennzahl.
- **Roadmap-Bereiche ohne Umsetzung** erscheinen nur über `shared/mock-section-card`: ohne Daten-Props, ohne
  Aktion, immer mit „Bald verfügbar“-Badge. Wird ein Bereich echt gebaut, ersetzt er seine Mock-Karte an derselben
  Stelle.
- Der Chat-Dock zeigt den echten Verlauf und als Badge nur die echte Ungelesen-Zahl; ohne `chat.read` am Kunden wird
  er gar nicht gerendert.
- Unter 768 px ist der Chat-Dock wie im Portal ein runder Button unten rechts (`chatSlot`, mindestens 1 rem plus
  `safe-area-inset-bottom` über dem Rand), das Panel öffnet sich darüber; der Inhalt lässt unten Platz dafür.
- Der zugängliche Name eines Projekt-Tabs ist exakt der Projekttitel; der Status hängt über `aria-describedby`.
- Offene und überfällige Aufgaben werden über `taskDueStateService.summarize` gezählt, nie in der Komponente – auch
  die Zahl am Reiter „Aufgaben“.

## Kundenchat (ab Task 25)

Plan: `apps/workspace/plans/crm/13a-kundenchat/25-chat-im-crm.md`.

- Komponenten liegen unter `messages/`. Der Verlauf selbst ist `MessageThread` aus `@invessiv/ui` (seit Task 26,
  gemeinsam mit dem Portal); er bekommt alle Texte als `MessageThreadLabels`. Lade-/Fehlerzustand vor dem ersten
  Laden über `MessageThreadStatus`.
- Laden, Senden, Lesestand und Ausblenden laufen ausschließlich über `useCustomerConversation`
  (`src/hooks/workspace/crm/`), der auf dem geteilten `useConversationThread` (`src/hooks/shared/`) aufsetzt und nur
  das Ausblenden ergänzt. Kein Polling: Laden beim Öffnen, nach dem Senden und bei `visibilitychange`.
- Nachrichten sind unveränderlich: kein Bearbeiten, kein Löschen. „Ausblenden“ erscheint nur, wenn der Server
  `canRedact` (Permission `chat.redact`) durchreicht, und immer mit Bestätigungsdialog.
- Ohne `chat.write` fehlt das Eingabefeld, ohne Recht zum Neuzuweisen die Verantwortlichen-Auswahl — nie deaktiviert.
- Nachrichtentext wird nur als Text gerendert; Links erkennt `splitMessageLinks` (nur http/https).
- Systemnachrichten werden über `describeSystemMessage` aus Dictionary-Key + Parametern formuliert.
- **Anhänge (ab Task 56):** 📎 erscheint nur mit `filesContent` und serverseitigem `attachmentAccess`. Datei-Zugriff
  läuft über `useCrmChatAttachmentApi`; die Auswahl listet nur teilbare Einträge (`shareable`), Chat-Uploads
  landen kundenweit und intern. Solange ein interner Eintrag
  angehängt ist, zeigt der Composer den Hinweis „Diese Datei wird für den Kunden freigegeben“; erst dann sendet der
  Client `releaseHiddenAttachments: true`. Ohne das Flag lehnt der Server mit `ATTACHMENT_RELEASE_REQUIRED` ab.

## Dateien & Links (ab Task 53)

Plan: `apps/workspace/plans/crm/14-dateien/53-drop-zone-und-interne-ui.md`.

- Komponenten liegen unter `files/`. Orchestrator ist `files/customer-files-section`; im Cockpit kundenweit, im
  Bereich „Dateien“ eines Projekts mit `projectId` fest auf das Projekt (ohne Projektfilter und Projektspalte).
- Der Bereich existiert nur, wenn die Page ein `FilesViewModel` übergibt (`buildFilesViewModel`, `canOn` je Scope).
  Schreib- und Löschaktionen erscheinen nur für Scopes in `write` bzw. `remove`; der Client schlägt über
  `filesScopeRights` nach und wertet nie selbst Rollen aus. Projektrechte öffnen nie kundenweite Einträge.
- Typ-Symbol, Upload-Zeile, Lightbox und Formular-Dialog kommen seit Task 55 aus `@invessiv/ui` (`FileKindIcon`,
  `UploadQueueRow`, `FileLightbox`, `FormDialog`), weil das Portal sie ebenfalls nutzt; Texte gehen als Labels hinein.
- Upload- und Link-Dialoge, Dateizeile, Listenrahmen und ZIP-Auswahlleiste verwenden die geteilten UI-Bausteine
  `FileUploadDialogFrame`, `FileLinkDialogFrame`, `FileEntryRow`, `FileListFrame` und `FileArchiveToolbar`.
  CRM-Komponenten ergänzen nur Rechte, Zielauswahl, Sichtbarkeit und ihre API-Aufrufe.
- Die Liste lädt über `useCustomerFiles` (auf dem geteilten `usePagedFiles`) aus der API, nicht über die Page.
  Die ZIP-Auswahl läuft über das geteilte `useFileSelection`. Nach jeder Änderung ruft der Abschnitt
  `onChangedAction` auf; das Cockpit erhöht `filesRevision`, damit alle Dateiabschnitte neu laden.
- Filter Projekt/Art/Herkunft leben in der URL (`CustomerFilesQueryParam`, geschrieben über `useUrlSearch`); die Freitextsuche
  bleibt außerhalb der URL.
- Uploads laufen ausschließlich über `useUploadQueue` (`src/hooks/shared/`) mit einem `UploadQueueTransport`; Datei-
  auswahl ausschließlich über `FileDropZone` aus `@invessiv/ui`. Signierte URLs landen nie in State, der persistiert,
  geloggt oder in die URL geschrieben wird.
- Vorschau nur für `filePresentation.previewKindOf(...) !== null`; SVG ausschließlich als `<img>`, Text nur als Text.

## Fragebogen-Baukasten (`questionnaire`, ab Task 64)

Plan: `apps/workspace/plans/crm/15-onboarding/64-baustein-katalog-und-vorlagen.md`.

- **Fachneutral benannt:** Der Baukasten heißt im Code `questionnaire`, weil er außer dem Onboarding weitere
  Einsatzorte bekommen soll. Unter `questionnaire/` steht keine Onboarding-Fachlichkeit (Bogenstatus, Prüfung,
  Projektbezug) und kein Bezeichner mit `onboarding`; die lebt in eigenen `onboarding`-Ordnern und bindet den
  Baukasten ein.
- Komponenten unter `questionnaire/`: `catalog/` (Seite, Listen, Anlege-Dialoge, Katalog-Hülle der Baustein-Seite),
  `editor/` (owner-neutraler Block-Editor), `block-list/` (geordnete Blockliste und Baustein-Auswahl: Vorlagen
  und Bögen nutzen beide, Texte kommen über Props), `templates/` (Vorlagen-Editor).
- **`editor/**` importiert nichts aus `catalog/` und nichts aus `src/client/`** (Test in
  `questionnaire-block-editor.test.tsx`). Schreibzugriffe kommen als `QuestionnaireDefinitionClientApi` über die Props;
  Task 65 injiziert die Bogen-Implementierung und nutzt den Editor unverändert.
- **Der Feld-Dialog schreibt selbst** (`useVersionedMutation` mit der `api` des Owners) und meldet den gespeicherten
  Block über `onSavedAction`, einen Konflikt über `onConflictAction`; der Block-Editor übernimmt nur noch den Block
  und kündigt an. Listenaktionen, Löschen, Kopf-Formular und Vorlagen-Editor bleiben auf der Seite offen und
  laufen über `useVersionedCommand` (`QuestionnaireSaveOutcome` ist nur die Zeile neben dem Speichern-Knopf).
- **Die Schreibzugriffe des Editors baut `questionnaireDefinitionApiService.forEndpoints(...)`** (`src/client/crm/`)
  aus den Pfaden des Owners. Katalog und Bogen übergeben nur ihre Pfade (`QuestionnaireDefinitionEndpoints`); Anfragen,
  Antwortprüfung und Konfliktbehandlung gibt es einmal. Ein Bogen schreibt keinen eigenen Client für dieselben Aufrufe.
- Feld-Dialog, Löschbestätigung und Seiten-Dialoge leben in der URL (`QuestionnaireEditorQueryParam`), die
  Baustein-Auswahl des Vorlagen-Editors als Teil des ungespeicherten Entwurfs in React-State.
- Formularwerte ↔ Request nur über `common/patterns/crm/questionnaire/questionnaire-field-form.ts`, Strukturfragen
  (Ebene, Bedingungskandidaten) nur über `@invessiv/common/patterns/crm/questionnaire/questionnaire-block-structure`.
- Sprachnamen über `languageName` bzw. `languageList` aus `@invessiv/common/patterns/i18n/language-name`
  (`Intl.DisplayNames`), nie aus dem Dictionary.

## Onboarding-Bogen intern (ab Task 65)

Plan: `apps/workspace/plans/crm/15-onboarding/65-bogen-anlegen-und-anpassen.md`.

- Komponenten unter `onboarding/`: `project/` (Abschnitt im Projekt-Canvas, Startdialog, Status-Badge) und `form/`
  (Seitenkopf mit Tabs, Aufbau, Dialoge). Der Abschnitt existiert nur, wenn die Page ein `OnboardingViewModel` für
  das offene Projekt baut (`lib/workspace/crm/onboarding-view-model.ts`); er ersetzt die frühere Mock-Karte.
- **Keine Fachlogik im Client.** Ob gestartet werden darf, kommt als `canStart` und `projectEligible` vom Server. Ob
  der Aufbau änderbar ist, entscheidet `isOnboardingStructureEditable` aus `@invessiv/common`; ohne Recht oder nach
  dem Absenden fehlen die Aktionen und ein Hinweis erklärt warum.
- **Befehle liegen in Hooks, die Komponente rendert.** Die Blocklisten-Befehle des Aufbaus stehen in
  `useOnboardingFormStructure`, die Listenbefehle des Block-Editors in `useQuestionnaireBlockCommands`
  (`src/hooks/workspace/crm/`). Wohin die Seite danach geht (Auswahl, Fokus), reicht die Komponente als Callback herein.
- **Der Baukasten wird eingebunden, nicht kopiert** (Test in `onboarding-form-structure.test.tsx`):
  `QuestionnaireBlockEditor`, `OrderedBlockListEditor`, `QuestionnaireBlockPickerDialog` und
  `QuestionnaireBlockIdentityFields`. Die Schreibzugriffe des Editors baut
  `onboardingFormApiService.definitionApi(formId)` über `questionnaireDefinitionApiService.forEndpoints`; eigene Codes
  des Bogens (`ONBOARDING_NOT_EDITABLE`) übersetzt der Client dort in Codes des Baukastens, der Editor verzweigt nicht.
- Die Blockliste meldet eine Änderung als neue Reihenfolge; `detectOnboardingBlockListChange` liest daraus den einen
  Serverbefehl. Verschieben zeigt die neue Reihenfolge sofort (Fokus folgt der Zeile) und stellt sie bei Ablehnung
  wieder her; Entfernen fragt vorher nach. Nach einem Schreibvorgang des Editors wird der Bogen neu gelesen, damit die
  Liste die aktuelle Bogenversion kennt.
- Der gewählte Baustein steht in der URL (`OnboardingFormQueryParam.Block`), eine unbekannte ID öffnet nichts. Die
  kurzlebigen Dialoge (Auswahl, eigener Baustein, Entfernen, Start) sind React-State wie die Übergabe der
  Feedbackrunde.
- Das Löschen eines Felds zeigt über `renderDeleteDialogAction` des Editors den `OnboardingFieldDeleteDialog` mit der
  Zahl betroffener Antworten und Dateien; gelöscht wird erst, wenn die Zahl geladen ist.
- Fehlertexte nur über `onboardingFormErrorText` (`common/patterns/crm/onboarding/`).

- **Tab „Antworten“ (ab Task 66):** Der Tab steht in der URL (`OnboardingFormQueryParam.Tab`, gelesen über
  `readOnboardingFormTab`; der Aufbau ist der Standard und hinterlässt keinen Parameter). `onboarding-form-answers-tab`
  löst die Blocktexte mit `resolveQuestionnaireBlock` in der Oberflächensprache auf und zeigt sie über den geteilten
  `OnboardingAnswerReadView` (`components/shared/onboarding/`) — derselbe Renderer wie die Portal-Leseansicht, nur
  lesend. Der Aufbau bleibt beim Tabwechsel gemountet.
- **Freigeben (ab Task 67):** Der Knopf steht im Seitenkopf, nur im Status `draft` und nur mit `canWrite`. Den Ablauf
  hält `onboarding-release-dialog`: Ein Bogen, der nichts abfragt, wird über `isOnboardingFormReleasable`
  (`@invessiv/common`) erklärt statt gesendet. Warnungen des Servers (`OnboardingReleaseWarningDto`) nennt der Dialog
  einzeln — welcher Baustein in welcher Sprache Texte vermisst, kein Portalzugang — und erst eine zweite, bewusste
  Bestätigung sendet `acknowledgeWarnings`. Ein Versionskonflikt lädt den aktuellen Bogen und verwirft die
  Bestätigung. Die Bausteinregeln baut der Client nie nach; welche Sprachen fehlen, weiß nur der Server.
- Nach der Freigabe übernimmt die Seite den Bogen der Antwort in Kopf **und** Aufbau (der Aufbau wird dafür neu
  gemountet, weil er eine eigene Kopie samt Version hält), zeigt im Kopf den Fortschritt aus
  `getQuestionnaireCompleteness` und im Aufbau den Hinweis, dass der Kunde Änderungen sofort sieht. Der Status `open`
  heißt intern „Beim Kunden“.
- Der Tab „Antworten“ zeigt die Dateien mit Download und Vorschau (`useFileDownloads`, `filesApiService`) und, wenn
  `servicesChangedSinceConfirmation` gesetzt ist, den Hinweis, dass die Projektleistungen nach der Bestätigung des
  Kunden geändert wurden.

- **Tab „Prüfung“ (ab Task 68):** Komponenten unter `onboarding/review/`: `onboarding-review-tab` (Orchestrator),
  `onboarding-review-block-card` (Antworten des Blocks über den geteilten `OnboardingAnswerReadView`, darunter das
  Ergebnis; die farbige Leiste links wiederholt nur, was als Text dasteht), `onboarding-review-controls`,
  `onboarding-call-agenda` und `onboarding-request-changes-dialog`. Ob geprüft werden darf, entscheidet
  `isOnboardingReviewOpen` (`@invessiv/common`) zusammen mit `canWrite`; sonst stehen die Ergebnisse lesend da und
  ein Hinweis erklärt warum. Vor dem ersten Absenden zeigt der Tab einen Empty-State, der seinen Zweck erklärt.
- „Offen“ und „Vollständig“ speichern mit dem Klick, eine Rückfrage erst über „Rückfrage speichern“ (Klärungsart und
  Notiz). Jede Antwort ist der ganze Bogen; die Seite übernimmt ihn. Ein Konflikt lädt den aktuellen Stand, eine
  getippte Rückfrage bleibt stehen und der nächste Versuch läuft gegen die neue Version.
- Zahlen kommen ausschließlich aus `summarizeOnboardingReview`, formuliert über
  `describeOnboardingReviewSummary` (`common/patterns/crm/onboarding/`) — im Tab, im Seitenkopf und im
  Projektbereich (dort aus `ProjectOnboardingDto.review`). Die Agenda baut `buildOnboardingCallAgenda`
  (nur Call-Rückfragen plus die beiden Leistungshinweise); „Agenda kopieren“ legt reinen Text aus
  `formatOnboardingCallAgenda` in die Zwischenablage.
- Download und Vorschau angehängter Dateien in den Tabs „Antworten“ und „Prüfung“ laufen über
  `useOnboardingFileDownloads` (`src/hooks/workspace/`).

- **Abschluss (ab Task 70):** „Onboarding abschließen“ steht im Seitenkopf, nur wenn `canTransitionOnboardingForm`
  den Schritt aus dem aktuellen Status erlaubt und nur mit `canWrite`. `onboarding-complete-dialog` kennt genau zwei
  harte Voraussetzungen: das Call-Datum (Pflichtfeld, `max` = `businessToday()`, geprüft über
  `isOnboardingCallDateAcceptable`) und fehlende Pflichtangaben aus `getQuestionnaireCompleteness` (Liste mit Link
  in den Tab „Antworten“, der Knopf bleibt gesperrt). Ungeprüfte Blöcke und Call-Punkte aus
  `summarizeOnboardingReview` stehen als Hinweis da und sperren nie. Der Phasenwechsel ist ein Haken (Standard an)
  und erscheint nur, wenn die Page `projectPhase = onboarding` übergibt.
- **Nach dem Abschluss** öffnet die Seite auf „Antworten“: `defaultOnboardingFormTab(status)` bestimmt den
  Standard-Tab, `readOnboardingFormTab` und `buildOnboardingFormTabHref` bekommen ihn übergeben (der Standard-Tab
  hinterlässt keinen Parameter). Der Kopf zeigt Call-Datum (`formatCalendarDay`) und Abschluss (`formatMomentDay`),
  der Projektbereich „Abgeschlossen am …“. Aufbau und Prüfung bleiben lesend mit ihren bestehenden Hinweisen.

- **Export (Ordner 32):** „Antworten exportieren“ steht im Seitenkopf in jedem Status und ohne `canWrite`
  (Lesen genügt). Der Knopf lädt das ZIP über `browserDownload.downloadUrl` mit
  `crmOnboardingFormExportEndpoint(formId, locale)`; den Dateinamen setzt der Server. Ein Fehler erscheint als
  `role="alert"` unter den Aktionen.

## Zugangsdaten (ab Task 18)

Plan: `apps/workspace/plans/crm/19-credentials/18-credentials-ui.md`.

- Komponenten liegen unter `credentials/`; Orchestrator ist `credentials/customer-credentials-section` im Cockpit
  als erste Karte der Gruppe „Zugänge & Sicherheit“. Der Bereich existiert nur, wenn die Page ein `CredentialsViewModel` übergibt
  (`buildCredentialsViewModel`, `canOn` je Scope).
- **Der Klartext kommt nie mit der Seite.** Die Liste lädt über `useCustomerCredentials` nur Metadaten aus der API.
  Passwort und Notiz fordert ausschließlich `CredentialSecretField` (`components/shared/credentials/`) an, je Klick ein
  Feld. Den Wert hält nur `useRevealedSecret` (`src/hooks/shared/`): 30 Sekunden, bis zum Tab-Wechsel oder bis zum
  Unmount. Kopieren fordert den Wert mit eigenem Intent neu an und legt ihn nie in den State.
- `components/shared/credentials/**` kennt weder Endpunkt noch Dictionary; Texte (`CredentialSecretFieldLabels`) und
  `onRevealAction` kommen als Props, damit das Portal (Task 71) die Bausteine unverändert nutzt.
- **Aktionen je Zeile aus `capabilities`:** ohne `canReveal` fehlen Anzeigen und Kopieren vollständig, ohne `canWrite`
  Bearbeiten und Löschen. „Zugang hinzufügen“ erscheint nur mit einem Schreibziel. Der Benutzername ist Klartext und
  bleibt immer kopierbar.
- **Ausnahme zu „kein deaktivierter Platzhalter“:** Ohne Schlüsselring (`configured === false`) bleiben Hinzufügen,
  Bearbeiten und Anzeigen sichtbar, aber gesperrt, und ein Hinweisblock nennt den Grund. Löschen bleibt möglich.
- Projektfilter ist URL-State unter `CustomerCredentialsQueryParam.Project` (`useCredentialProjectFilter`), getrennt
  vom Dateifilter. Ein Projektfilter zeigt das Projekt **und** die kundenweiten Einträge, getrennt gruppiert
  (`groupCredentials`); ein leeres Projekt bleibt als Gruppe mit Hinweis stehen.
- **Freigabe (ab Task 71):** Die Zeile zeigt „Im Portal sichtbar“ und bei Kundeneinträgen „Vom Kunden“ (`Badge`).
  „Für Portal freigeben“ bzw. „Freigabe zurücknehmen“ öffnet `credential-portal-visibility-dialog`
  (`useVersionedMutation`); er nennt ausdrücklich Benutzername, Passwort **und Notiz**. Bei Kundeneinträgen fehlt
  die Aktion, weil ihre Freigabe nicht zurücknehmbar ist. Die Richtung steht beim Öffnen fest und kippt bei einem
  Konflikt nicht.
- **Freigabe im Formular:** Anlegen- und Bearbeiten-Dialog bieten den Haken „Für das Kundenportal freigeben“
  (`release` und `releasedAction` am geteilten Formular; neu: Standard aus, beim Bearbeiten der gespeicherte
  Stand). Der Hinweis darunter nennt Benutzername, Passwort und Notiz. Bei Kundeneinträgen fehlt der Haken; das
  Portal-Formular bietet ihn nie. Das Augen-Symbol in der Zeile bleibt der schnelle Weg ohne Formular.
- **Formular-Dialog und Faktenliste sind geteilt:** `credential-form-dialog` hier ist nur die Bindung an
  CRM-Endpunkte, Texte und Projekt-Scopes; Formular und Faktenliste (`credential-facts`) liegen unter
  `components/shared/credentials/`, weil das Portal sie unverändert nutzt.
- Formularwerte ↔ Request nur über `common/patterns/crm/credentials/credential-form-request.ts`. Beim Bearbeiten wird
  das Geheimnis nie geladen (leer = unverändert); die Notiz bleibt zugeklappt, bis jemand „Aufdecken und bearbeiten“
  (zählt als Aufdeckung), „Ersetzen“ oder „Entfernen“ wählt.
- Das Geheimnisfeld im Formular läuft über `FormFieldKind.Password` mit `autocomplete="new-password"`, der
  Benutzername mit `autocomplete="off"`.
- Die Live-Region nennt den Zustand („… sichtbar, wird in 30 Sekunden verborgen“), nie den Wert.
- Adressen werden nur über `toCredentialLink` zum Link (http/https), immer mit `rel="noopener noreferrer"`.

## Stunden (ab Task 27)

Plan: `apps/workspace/plans/crm/20-stunden-und-history/27-kontingent-und-zuweisung.md`.

- Komponenten liegen unter `hours/`; Orchestrator ist `hours/customer-hours-section` im Cockpit als Karte
  „Stundenkontingent“ direkt nach den Dateien. Der Bereich existiert nur, wenn die Page ein `HoursViewModel` übergibt (`buildHoursViewModel`); er
  ersetzt die frühere Mock-Karte „Stunden & Verlauf“.
- **Keine Rechnung im Client.** Alle Zahlen kommen fertig aus dem View-Model (`CustomerHoursDto`). Angezeigt wird über
  `formatDuration`, gelesen über `readDurationInput` (`common/patterns/crm/hours/`); keine Komponente rundet oder
  addiert Minuten selbst.
- **Aktionen nur mit `canManage`:** ohne das Recht fehlen „Stunden gutschreiben“, „Zuweisen“ und „Freigeben“
  vollständig. „Zuweisen“ fehlt außerdem ohne freie Stunden und an abgebrochenen oder archivierten Projekten,
  „Freigeben“ ohne unverbrauchten Rest.
- Mit `balance: null` (nur Projektrechte) zeigt die Sektion die eigenen Projekte und einen Hinweis statt des
  Kundenstands; die Kennzahl „Stunden übrig“ im Kopf entfällt dann.
- **Jede Aussage steht als Text.** Der Streifen in `hours-balance-summary` ist dekorativ (`aria-hidden`), ein
  überzogenes Projekt heißt „überzogen um 1:00“, nie nur farbig. Breiten des Streifens sind SVG-Attribute, kein
  Inline-Style.
- **Dauer immer über `hours/duration-field`:** Der app-spezifische Adapter bindet das allgemeine `DurationInput`
  aus `packages/ui` an Labels, Hinweise, Buchungsschritt und technische Grenze. Stunden und Minuten werden getrennt
  bedient; es gibt keine 24-Stunden-Grenze. Ob die Dauer gilt, prüft der Dialog über `readDurationInput`.
- **Dialoge:** `hour-purchase-dialog` (Gutschrift oder Korrektur) und `hour-allocation-dialog` (Projekt und Richtung
  stehen beim Öffnen fest und kippen nie). Beide erzeugen ihren `idempotencyKey` einmal beim Öffnen, bauen den Request
  über `common/patterns/crm/hours/hours-form-request.ts` und rufen nach Erfolg `router.refresh()`. Eine Ablehnung
  übernimmt die Zahlen aus der Antwort, nennt den Grund und behält die Eingabe. Es gibt keine Version und deshalb kein
  `useVersionedMutation`.
- Die Notiz einer Gutschrift ist kundensichtbar und so gekennzeichnet; die Notiz einer Zuweisung ist intern.

Ab Task 72 (`apps/workspace/plans/crm/20-stunden-und-history/72-zeitbuchungen-und-aufgaben.md`):

- **Gemeinsamer Stundenbalken mit dem Portal:** Gesamtübersicht, Projektliste und Projekt-Canvas verwenden
  `HoursMeter` aus `@invessiv/ui`. Die Aufteilung kommt aus `hoursDistribution` (`@invessiv/common/patterns/time/`),
  ohne Portal-Importe. Offene Reststunden und Projektüberzüge werden vor dem Summieren getrennt; Kulanz fließt nicht
  in den Verbrauch ein. Die Gesamtübersicht zeigt beide Anteile auch als Text und bekommt alle Projekte nur bei
  kundenweitem Leserecht. Farben: Verbrauch warm, offen blau, frei grün, Überzug rot. Keine eigenen Balken oder CSS-Overrides.

- `hours/project-hours-section` steht im Bereich „Stunden“ des Projekts und **nur**, wenn das Projekt in
  `hours.hours.projects` vorkommt. „Zeit buchen“, „Ändern“ und „Löschen“ gibt es nur für Projekte in
  `writableProjectIds`; „Zeit buchen“ fehlt außerdem an abgebrochenen und archivierten Projekten.
- **Die Liste lädt über `useProjectTimeEntries`** (`src/hooks/workspace/crm/`) seitenweise aus der API, nicht über die
  Page. Nach jedem Schreiben erhöht der Canvas `timeEntriesRevision`; der Hook lädt dann die erste Seite neu, statt zu
  raten, wo eine geänderte Buchung jetzt einsortiert ist. Zahlen und Kennzahl folgen über `router.refresh()`.
- **Ein Buchungsdialog für den ganzen Canvas:** `hours/project-hours-canvas` bündelt Stunden-Sektion und
  `hours/time-entry-form-dialog`, den die Stunden-Sektion **und** die Aufgabenzeilen öffnen. Der Hook
  `useProjectHoursCanvas` hält Dialog und Listenrevision je aktivem Projekt; der Kontext und die Aktionsregeln
  liegen unter `common/patterns/crm/hours/`. Der Dialog bucht und ändert; Ändern läuft über
  `useVersionedMutation` (Konflikt übernimmt den aktuellen Stand und behält die Eingaben).
- **Kundensichtbar heißt gekennzeichnet:** Der Hinweis an der Beschreibung („Für den Kunden sichtbar“) ist Pflicht und
  bleibt auch beim Bearbeiten stehen.
- **Der Dialog rechnet nicht selbst.** „Rest danach“ bzw. „Überzieht das Projekt um …“ kommt aus
  `remainingAfterTimeEntry` (`common/patterns/crm/hours/time-entry-form-request.ts`); der Request entsteht über
  `toTimeEntryRequest`. Überziehung wird angezeigt und nie verhindert.
- **Aufgabe als Vorschlag:** Wird eine Aufgabe gewählt, füllt ihr Titel eine leere Beschreibung vor; getippter Text
  wird nie überschrieben. Ohne `tasks.read` am Projekt fehlt das Aufgabenfeld. Eine abgebrochene Aufgabe bleibt nur an
  der Buchung wählbar, die sie schon nennt.
- **Abkürzung an der Aufgabe:** `project-tasks-section` bekommt optional `hours`. Ohne die Prop sieht die Sektion aus
  wie vorher. Mit ihr zeigt die Zeile „1:30 gebucht“ und, wenn gebucht werden darf, „Zeit buchen“ an jeder nicht
  abgebrochenen Aufgabe (über den `trailing`-Slot von `StatusRow`, damit die Aktion nicht im Bearbeiten-Ziel der
  Zeile liegt). Nach einem Wechsel auf „Erledigt“ erscheint einmal ein Hinweis mit „Zeit buchen“ und „Nicht jetzt“;
  es öffnet sich nie von selbst ein Dialog. Die globale Aufgabenübersicht bekommt keine Stunden.
- Hat ein abgeschlossenes, abgebrochenes oder archiviertes Projekt noch unverbrauchte Stunden, nennt die Sektion sie
  und bietet mit `canManage` „Freigeben“ an. Freigegeben wird nie automatisch.
- Löschen fragt über `hours/time-entry-delete-dialog` nach und trägt die Version der Buchung mit.

## Leistungsarten (ab Task 74)

Plan: `apps/workspace/plans/crm/13c-portal-leistungsanfragen/74-leistungsarten-und-zuweisung.md`.

- **Katalog-Dialog:** „Art“ legt Preisart und Projektbezug fest, sobald sie es vorgibt
  (`applyLineItemKindToFormValues`); beide Felder sind dann gesperrt und erklären warum. „Im Kundenportal
  anfragbar“ macht „Beschreibung für Kunden“ zum Pflichtfeld (das Feld ist immer sichtbar, damit sich der Text
  vorbereiten lässt); der Hinweis nennt ausdrücklich, dass Kunden
  nie den Preis sehen.
- **Zuweisungs-Dialog:** Was eine Vorlage über die Leistung hinaus auslöst, steht in
  `projects/project-line-item-effect-fields`: Stunden fragen die Menge über `hours/duration-field` ab und
  nennen Gutschrift und Wert, eine Zusatzrunde nennt ihre Wirkung. Der Haken „Stunden diesem Projekt zuweisen“
  (Standard an) entscheidet, ob die Stunden am Projekt landen oder frei beim Kunden bleiben; der Satz darunter
  nennt genau diese Folge. Bei beiden Arten fehlt das Statusfeld, die
  Preisart ist gesperrt.
- **Keine Regel im Client.** Ob Stunden oder eine weitere Runde an diesem Projekt möglich sind, kommt als
  `assignmentBlockersByProjectId` aus dem View-Model (`LineItemAssignmentBlocker`). Der Dialog zeigt den Grund als
  Text und sendet dann nicht; entschieden wird trotzdem auf dem Server.
- **Zahlen nur über die geteilten Helfer:** Menge über `readDurationInput` / `formatDuration`, Betrag über
  `hoursLineItemAmountCents`. Die Leistungszeile zeigt bei Stunden „5:00 zu 110,00 € pro Stunde“ und rechts den
  Gesamtbetrag.
- Beim Bearbeiten einer Stunden- oder Zusatzrunden-Leistung steht die Wirkung als Text da; Menge und Status sind
  nicht änderbar.

## Leistungsanfragen intern (ab Task 75)

- Komponenten liegen unter `service-requests/`. Die Cockpit-Sektion steht in der Kundenspalte
  direkt vor den Dateien und existiert nur mit Lese-View-Model und mindestens einer Anfrage.
- Offene Anfragen stehen oben; erledigte sind zunächst eingeklappt. `serviceRequest` und
  `serviceRequestAction` sind URL-State. Nur IDs aus den bereits autorisierten Anfragen öffnen
  Zeilen oder Dialoge. Der Eingang verlinkt ins Cockpit und bietet keine Schreibaktionen.
- **Keine eigenen Karten.** Der Eingang ist eine Listenseite wie die Aufgabenübersicht:
  `shared/list-page-header` (derselbe Kopf wie Aufgabenübersicht und Feedback-Eingang), Filterleiste mit `FacetFilter` (`service-request-inbox-toolbar`) und
  `DataTableLayout` (`service-request-inbox-table` + `service-request-inbox-row`). Der Titel der
  Zeile ist der Link ins Cockpit; der Kundentext steht dort gekürzt. Geblättert wird über die
  `pagination` des `DataTableLayout`; Seite und Gesamtzahl kommen aus `ServiceRequestInboxDto`, die
  Seitenlinks behalten den Filter (`buildServiceRequestInboxQueryString`). Spaltennamen der
  Mobilkarte kommen über `mobileLabel` an `DataTableCell`, nicht über eigenes CSS.
- Im Cockpit ist jede Anfrage eine `StatusRow` (`alignStart`): Status-Badge im Statusfeld,
  `service-request-details` als Inhalt, Aktionen im `trailing`-Slot und nur an offenen Anfragen.
  Die per URL gewählte Anfrage trägt `selected`. `service-request-details` zeigt den Kundentext
  vollständig als Text, dazu Kontakt, Datum, Art und Projektwunsch; der Annahme-Dialog zitiert
  damit die Anfrage. Ergebnisprojekte verlinken über `buildCustomerCockpitHref`.
- Die Wahl „bestehend oder neu“ im Annahme-Dialog läuft über `FormFieldset` + `OptionTile` aus
  `@invessiv/ui` und erscheint nur, wenn es wirklich zwei Wege gibt
  (`canChooseServiceRequestProject` bzw. `…Template`, dieselben Helfer setzen den Startwert); Hinweise und Sperrgründe
  stehen als `hint` bzw. `errorMessage` am Feld.
- **Angebot zuerst:** Der Kunde sieht im Portal keinen Preis. An einer eingegangenen Anfrage ist „Angebot
  gesendet“ die Hauptaktion; „Ohne Angebot annehmen“ (Kulanz) ist eine Nebenaktion (`ghost`) und im Annahme-Dialog
  erst nach dem Bestätigungshaken sendbar. Der Haken geht als `acceptWithoutOffer` an den Server, der ohne ihn mit
  `OFFER_REQUIRED` ablehnt. Nach dem Angebot ist „Kunde hat zugesagt“ die Hauptaktion, daneben „Kunde hat
  abgesagt“ (schließt als zurückgezogen, ohne Grund) und „Ablehnen“. Welche Variante gilt, liest die UI über
  `isServiceRequestWithoutOffer` (`@invessiv/common`) aus dem Status der Anfrage.
- **Vier Dialoge, alle über die URL** (`ServiceRequestDialogAction`): `service-request-offer-dialog` hält fest,
  was angeboten wurde (Preis, bei Stunden Satz und Menge; `service-request-offer-form`),
  `service-request-accept-dialog` startet mit diesen Werten, `service-request-withdraw-dialog` fragt vor der
  Absage nach, `service-request-decline-dialog` verlangt den Grund. Die Sektion öffnet einen Dialog nur für einen
  Übergang, den der Status noch erlaubt. Alle nutzen `useVersionedMutation`; es gibt keine Sofort-Aktion mehr.
- Der angebotene Betrag steht mit Datum an der Anfrage und im Eingang unter dem Status
  (`describeServiceRequestOffer`), damit ein unbeantwortetes Angebot auffällt.
- Ohne `line_item_templates.read` (`canReadTemplates`) nennt der Annahme-Dialog das fehlende Katalogrecht und
  sendet nicht; der Server antwortet in dem Fall mit `CATALOG_NOT_READABLE`.
- Texte der geteilten Leistungsfelder kommen als `lineItemsContent` von der Page; kein Dialog lädt ein
  Dictionary selbst.
- „Bestehend oder neu“ rendert `service-request-mode-choice`; Projekt- und Vorlagenfelder liegen in je einem
  eigenen Ordner (`service-request-project-fields`, `service-request-template-fields`).
  Konflikte behalten Eingaben und übernehmen die aktuelle Version. Ablehnungsgründe sind
  ausdrücklich als kundensichtbar gekennzeichnet.
- Der Annahme-Dialog verwendet die bestehenden `LineItemFields` und Wirkungseingaben aus
  Task 74. Neue Projekte haben den zentralen Standardplan mit zwei Feedbackrunden.
  Preise werden bei Freitext nicht vorgegeben; Stunden dürfen in den freien Bestand gehen.
