/**
 * PROGRAMME SPORTIF — Google Apps Script
 * =====================================================================
 *  - doPost      : reçoit une séance et l'ajoute dans l'onglet "Séances"
 *                  (une ligne par série d'exercice).
 *  - doGet       : renvoie le catalogue d'exercices (onglet "Catalogue")
 *                  au format JSON, lu par l'appli.
 *  - seedCatalogue() : remplit l'onglet "Catalogue" avec un jeu d'exercices
 *                  de départ (à lancer UNE fois depuis l'éditeur Apps Script).
 *
 * INSTALLATION (voir aussi le README) :
 *  1. Crée un Google Sheet.
 *  2. Menu Extensions → Apps Script.
 *  3. Colle ce fichier entier (remplace le code par défaut). Enregistre.
 *  4. (Recommandé) Dans la liste des fonctions en haut, choisis
 *     "seedCatalogue" puis clique ▶ Exécuter (autorise l'accès la 1re fois).
 *     → l'onglet "Catalogue" est créé et pré-rempli. Tu pourras l'éditer
 *       directement dans le Sheet (ajouter/modifier des exercices).
 *  5. Déployer → Nouveau déploiement → type "Application Web".
 *       - Exécuter en tant que : Moi
 *       - Qui a accès : Tout le monde
 *  6. Copie l'URL de l'application web (…/exec) et colle-la dans
 *     app.js → const GOOGLE_SHEET_URL = "…".
 *
 * Si tu modifies ce script plus tard : Déployer → Gérer les déploiements
 * → modifie le déploiement existant (ne crée pas une nouvelle URL).
 * =====================================================================
 */

var SHEET_NAME = "Séances";
var CATALOG_SHEET = "Catalogue";

// En-têtes de l'onglet "Séances".
var HEADERS = [
  "Horodatage", "Date séance", "Séance", "#", "Groupe", "Exercice",
  "Machine", "Muscle", "Reps cible", "Série", "Fait", "Charge"
];

// En-têtes / colonnes de l'onglet "Catalogue" (ordre = colonnes du Sheet).
var CATALOG_HEADERS = [
  "id", "categorie", "groupe", "nom", "machine", "muscle",
  "sets", "reps", "charge_s12", "charge_s34", "repos", "conseils"
];

// ---------------------------------------------------------------------
// POST : enregistrement d'une séance
// ---------------------------------------------------------------------
function doPost(e) {
  try {
    var payload = JSON.parse(e.postData.contents);
    var sheet = getSheet_();

    var rows = [];
    (payload.exercises || []).forEach(function (ex) {
      (ex.sets || []).forEach(function (set) {
        rows.push([
          payload.timestamp || new Date().toISOString(),
          payload.date || "",
          payload.sessionLabel || payload.session || "",
          ex.num || "",
          ex.groupe || "",
          ex.name || "",
          ex.machine || "",
          ex.muscle || "",
          ex.repsTarget || "",
          set.set || "",
          set.done ? "Oui" : "Non",
          set.weight || ""
        ]);
      });
    });

    if (rows.length > 0) {
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length)
           .setValues(rows);
    }

    return json_({ status: "ok", rows: rows.length });
  } catch (err) {
    return json_({ status: "error", message: String(err) });
  }
}

// ---------------------------------------------------------------------
// GET : ?action=catalogue → renvoie le catalogue ; sinon ping.
// ---------------------------------------------------------------------
function doGet(e) {
  var action = e && e.parameter ? e.parameter.action : "";
  if (action === "catalogue") {
    return json_({ status: "ok", catalogue: readCatalogue_() });
  }
  if (action === "sessions") {
    return json_({ status: "ok", sessions: readSessions_() });
  }
  return json_({ status: "ok", message: "Programme Sportif endpoint actif." });
}

// Renvoie tout l'historique de l'onglet "Séances" (une ligne par série).
function readSessions_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet || sheet.getLastRow() < 2) return [];

  var values = sheet.getDataRange().getValues();
  var rows = [];
  for (var r = 1; r < values.length; r++) {
    var v = values[r];
    if (!v[1]) continue; // pas de date de séance → ignore
    rows.push({
      timestamp: v[0] ? String(v[0]) : "",
      date: formatDateCell_(v[1]),
      session: String(v[2] || ""),
      num: v[3] || "",
      groupe: String(v[4] || ""),
      exercice: String(v[5] || ""),
      machine: String(v[6] || ""),
      muscle: String(v[7] || ""),
      reps: String(v[8] || ""),
      serie: v[9] || "",
      fait: String(v[10] || ""),
      charge: String(v[11] || "")
    });
  }
  return rows;
}

// La colonne date peut être une chaîne "YYYY-MM-DD" ou un objet Date (selon
// le format de cellule) : on renvoie toujours "YYYY-MM-DD".
function formatDateCell_(val) {
  if (val instanceof Date) {
    return Utilities.formatDate(val, Session.getScriptTimeZone(), "yyyy-MM-dd");
  }
  return String(val).trim();
}

function readCatalogue_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CATALOG_SHEET);
  if (!sheet || sheet.getLastRow() < 2) return [];

  var values = sheet.getDataRange().getValues();
  var headers = values[0].map(function (h) { return String(h).trim(); });

  var items = [];
  for (var r = 1; r < values.length; r++) {
    var row = values[r];
    if (!row[0]) continue; // ignore les lignes sans id
    var obj = {};
    for (var c = 0; c < headers.length; c++) {
      obj[headers[c]] = row[c];
    }
    // Normalisation des noms de champs attendus par l'appli.
    items.push({
      id: String(obj.id).trim(),
      categorie: String(obj.categorie || "").trim(),
      groupe: String(obj.groupe || "").trim(),
      name: String(obj.nom || obj.name || "").trim(),
      machine: String(obj.machine || "").trim(),
      muscle: String(obj.muscle || "").trim(),
      sets: Number(obj.sets) || 3,
      reps: String(obj.reps || "").trim(),
      charge_s12: String(obj.charge_s12 || "").trim(),
      charge_s34: String(obj.charge_s34 || "").trim(),
      repos: String(obj.repos || "").trim(),
      tips: String(obj.conseils || obj.tips || "").trim()
    });
  }
  return items;
}

// ---------------------------------------------------------------------
// Onglets
// ---------------------------------------------------------------------
function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(SHEET_NAME);
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length).setFontWeight("bold");
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

// ---------------------------------------------------------------------
// seedCatalogue() : à lancer UNE fois depuis l'éditeur pour pré-remplir
// l'onglet "Catalogue". N'écrase pas un onglet déjà rempli.
// ---------------------------------------------------------------------
function seedCatalogue() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(CATALOG_SHEET);
  if (!sheet) sheet = ss.insertSheet(CATALOG_SHEET);

  if (sheet.getLastRow() > 1) {
    throw new Error("L'onglet Catalogue contient déjà des données. Vide-le d'abord si tu veux le regénérer.");
  }

  // [id, categorie, groupe, nom, machine, muscle, sets, reps, charge_s12, charge_s34, repos, conseils]
  var data = [
    ["bench-press-bar", "poussee", "Pectoraux", "Développé couché barre", "Banc plat + barre", "Pectoraux · Triceps", 3, "8-12", "42,5 kg", "45 kg", "2'00", "Échauffement 20 kg × 12 · Omoplates serrées · Pieds au sol"],
    ["chest-press", "poussee", "Pectoraux", "Développé couché machine", "Technogym Selection Chest Press", "Pectoraux", 3, "8-12", "35 kg", "40 kg", "1'30", "Descente contrôlée (2s) · Omoplates serrées"],
    ["chest-press-db", "poussee", "Pectoraux", "Développé couché haltères", "Banc plat + haltères", "Pectoraux", 3, "8-12", "18 kg", "20 kg", "1'30", "Coudes ~45° · Descente 2s · Ne pas rebondir"],
    ["pushups", "poussee", "Pectoraux", "Pompes", "Poids du corps (tapis)", "Pectoraux · Triceps", 3, "max", "PDC", "PDC", "1'00", "Gainage · Amplitude complète · Coudes près du corps"],
    ["incline-press-db", "poussee", "Pectoraux supérieurs", "Développé incliné haltères", "Banc incliné (30-45°) + haltères", "Pectoraux supérieurs", 3, "8-12", "20 kg", "22 kg", "1'30", "Banc à 30-45° · Contrôle de la descente"],
    ["incline-press", "poussee", "Pectoraux supérieurs", "Développé couché incliné machine", "Technogym Selection Incline Chest Press", "Pectoraux supérieurs · Deltoïdes antérieurs", 3, "8-12", "25 kg", "30 kg", "1'30", "Dos plaqué · Mouvement sous la ligne des épaules"],
    ["pec-fly", "poussee", "Pectoraux (isolation)", "Pec deck (Butterfly)", "Technogym Selection Pectoral Machine", "Pectoraux (isolation)", 3, "12", "30 kg", "32,5 kg", "1'00", "Mouvement lent · Ne pas claquer les poignées · Charge de départ à ajuster"],
    ["cable-crossover", "poussee", "Pectoraux (isolation)", "Écarté à la poulie (crossover)", "Poulie vis-à-vis", "Pectoraux (isolation)", 3, "12", "10 kg", "12,5 kg", "1'00", "Léger buste en avant · Serrer les pecs en fin"],
    ["shoulder-press", "poussee", "Épaules", "Développé épaules machine", "Technogym Selection Shoulder Press", "Deltoïdes · Triceps", 3, "8-12", "25 kg", "27,5 kg", "1'30", "Assis, dos plaqué · Ne pas cambrer · Amplitude contrôlée"],
    ["lat-raise-cable", "poussee", "Épaules (côté)", "Élévations latérales poulie", "Poulie basse (poignée)", "Deltoïdes moyens", 3, "12-15", "5 kg", "7,5 kg", "1'00", "Bras quasi tendu · Tempo lent · Un bras à la fois"],
    ["lat-raise-db", "poussee", "Épaules (côté)", "Élévations latérales haltères", "Haltères (rack libre)", "Deltoïdes moyens", 3, "12-15", "6 kg", "8 kg", "1'00", "Jusqu'à l'horizontale max · Pas d'élan"],
    ["triceps-rope", "poussee", "Triceps", "Triceps poulie haute (pushdown)", "Poulie haute (barre en V ou corde)", "Triceps", 3, "8-12", "20 kg", "22,5 kg", "1'00", "Coudes collés au corps · Extension complète"],
    ["triceps-alt-ext", "poussee", "Triceps", "Extension triceps alternée poulie", "Poulie haute (poignée)", "Triceps", 3, "12", "7,5 kg", "10 kg", "1'00", "Un bras à la fois · Coude fixe"],
    ["dips-machine", "poussee", "Triceps", "Dips machine", "Technogym Selection Dip", "Triceps · Pectoraux bas", 3, "12", "30 kg", "40 kg", "1'15", "Buste droit pour cibler les triceps"],
    ["triceps-overhead", "poussee", "Triceps", "Extension nuque haltère", "Haltère (2 mains)", "Triceps (longue portion)", 3, "12", "10 kg", "12 kg", "1'00", "Coudes fixes vers l'avant · Amplitude complète"],
    ["lat-pulldown", "tirage", "Dos (largeur)", "Tirage vertical (Lat Pulldown)", "Technogym Selection Lat Machine", "Grand dorsal · Biceps", 3, "8-12", "52,5 kg", "55 kg", "2'00", "Échauffement 30 kg × 12 · Tirer vers la poitrine · PAS derrière la nuque"],
    ["assisted-pullup", "tirage", "Dos (largeur)", "Tractions assistées machine", "Technogym Selection Assisted Pull-up", "Grand dorsal", 3, "8-10", "assist. -30 kg", "assist. -25 kg", "1'30", "Amplitude complète · Contrôle de la descente"],
    ["seated-row", "tirage", "Dos (épaisseur)", "Rowing machine assis", "Technogym Selection Seated Row", "Dos (épaisseur)", 3, "8-12", "52,5 kg", "55 kg", "1'30", "Poitrine contre le support · Contrôler le retour"],
    ["row-db", "tirage", "Dos (épaisseur)", "Rowing haltère unilatéral", "Banc + haltère", "Dos (épaisseur)", 3, "10/bras", "16 kg", "18 kg", "1'30", "Main et genou sur le banc · Dos plat · Tirer vers la hanche · Charge à ajuster"],
    ["low-row", "tirage", "Dos (épaisseur)", "Tirage horizontal poulie basse", "Technogym Selection Low Row", "Rhomboïdes · Trapèzes", 3, "8-12", "50 kg", "52,5 kg", "1'30", "Buste fixe · Tirer vers le nombril · Serrer 1s en fin"],
    ["face-pull", "tirage", "Épaules postérieures", "Face pull (corde)", "Poulie haute + corde", "Deltoïdes postérieurs · Coiffe des rotateurs", 3, "15", "15 kg", "17,5 kg", "1'00", "Coudes hauts · Tirer vers le front en écartant la corde · Charge à ajuster"],
    ["reverse-fly", "tirage", "Épaules postérieures", "Oiseau machine (Reverse Fly)", "Technogym Selection Rear Delt", "Deltoïdes postérieurs · Rhomboïdes", 3, "15", "15 kg", "20 kg", "1'00", "Bras à hauteur des épaules max · Serrer les omoplates"],
    ["reverse-fly-db", "tirage", "Épaules postérieures", "Oiseau haltères (buste penché)", "Haltères + buste penché", "Deltoïdes postérieurs", 3, "15", "6 kg", "8 kg", "1'00", "Buste ~45° · Tempo lent · Ne pas balancer"],
    ["biceps-machine", "tirage", "Biceps", "Curl pupitre machine", "Machine pupitre (Arm Curl)", "Biceps", 3, "12", "10 kg", "12,5 kg", "1'00", "Bras calés · Contrôle · Ne pas décoller les coudes"],
    ["hammer-curl", "tirage", "Biceps", "Curl marteau haltères", "Haltères (rack libre)", "Biceps · Brachial · Avant-bras", 3, "8-12", "10 kg", "12 kg", "1'00", "Prise neutre · Pas d'élan · Descente lente"],
    ["biceps-curl-db", "tirage", "Biceps", "Curl biceps haltères (alternés)", "Haltères (rack libre)", "Biceps", 3, "12/bras", "8 kg", "10 kg", "1'00", "Debout, pas d'élan · Descente lente (2s)"],
    ["biceps-curl-cable", "tirage", "Biceps", "Curl biceps poulie basse", "Poulie basse + barre", "Biceps", 3, "12", "20 kg", "25 kg", "1'00", "Coudes fixes · Amplitude complète"],
    ["hyperextension", "tirage", "Lombaires", "Hyperextension 45°", "Banc à lombaires 45°", "Lombaires · Fessiers · Ischios", 3, "12", "10 kg", "12,5 kg", "1'00", "Montée contrôlée · S'arrêter dans l'alignement du corps (ne pas cambrer)"],
    ["hack-squat", "jambes", "Quadriceps", "Hack squat", "Machine hack squat", "Quadriceps · Fessiers", 3, "8-12", "125 kg", "130 kg", "2'00", "Échauffement 60 kg × 12 · Dos plaqué · Genoux dans l'axe des pieds"],
    ["leg-press", "jambes", "Quadriceps", "Presse à cuisses 45°", "Presse 45° (pieds écartés)", "Quadriceps · Fessiers · Adducteurs", 3, "8-12", "120 kg", "125 kg", "2'00", "Bas du dos plaqué · Ne pas verrouiller les genoux"],
    ["sldl", "jambes", "Ischios", "Soulevé de terre jambes tendues haltères", "Haltères", "Ischios · Fessiers", 3, "10", "14 kg/main", "16 kg/main", "1'30", "Dos plat · Genoux légèrement fléchis · Descendre à mi-tibia · Rester léger (dos en convalescence)"],
    ["leg-curl-seated", "jambes", "Ischios", "Leg curl assis", "Machine leg curl assis", "Ischios", 3, "8-12", "30 kg", "35 kg", "1'00", "Alternative sans charge sur le dos · Contrôler le retour"],
    ["hip-thrust", "jambes", "Fessiers", "Hip thrust machine", "Machine hip thrust", "Fessiers · Ischios", 3, "12", "40 kg", "45 kg", "1'30", "Bassin en rétroversion · Ne pas cambrer en haut · Charge à ajuster"],
    ["glute-bridge", "jambes", "Fessiers", "Pont fessier au sol", "Au sol (tapis)", "Fessiers", 3, "15", "PDC", "PDC", "1'00", "Bassin en rétroversion · Serrer 2s en haut"],
    ["hip-abduction", "jambes", "Fessiers", "Abduction hanche machine", "Machine abduction", "Moyen fessier", 3, "12", "55 kg", "60 kg", "1'00", "Buste droit · Contrôler le retour"],
    ["leg-curl-lying", "jambes", "Ischios (isolation)", "Leg curl allongé", "Machine leg curl allongé", "Ischios", 3, "12", "30 kg", "32,5 kg", "1'00", "Hanches plaquées · Descente lente"],
    ["leg-ext", "jambes", "Quadriceps (isolation)", "Leg extension", "Machine leg extension", "Quadriceps", 3, "8-12", "50 kg", "52,5 kg", "1'00", "Pause 1s en haut · Descente contrôlée"],
    ["calf-seated", "jambes", "Mollets", "Mollets assis machine", "Machine mollets assis", "Mollets (soléaire)", 3, "12", "22,5 kg", "25 kg", "1'00", "Amplitude complète · Pause en bas"],
    ["dead-bug", "both", "Gainage", "Dead bug", "Au sol (tapis)", "Transverse · Abdos profonds", 3, "10/côté", "PDC", "PDC", "0'45", "Bas du dos plaqué au sol · Expirer en allongeant bras et jambe"],
    ["plank", "both", "Gainage", "Gainage (planche)", "Au sol (tapis)", "Sangle abdominale", 3, "40s", "PDC", "PDC", "0'45", "Bassin neutre · Ventre rentré"],
    ["plank-lateral", "both", "Gainage", "Gainage latéral", "Au sol (tapis)", "Obliques", 2, "30s/côté", "PDC", "PDC", "0'45", "Corps aligné · Hanches hautes"],
    ["plank-dynamic", "both", "Gainage", "Gainage dynamique (mountain climbers)", "Au sol (tapis)", "Abdominaux · Cardio", 3, "30s", "PDC", "PDC", "0'45", "Rythme contrôlé · Dos plat · Sollicite le psoas : à éviter si tension"]
  ];

  sheet.getRange(1, 1, 1, CATALOG_HEADERS.length).setValues([CATALOG_HEADERS]);
  sheet.getRange(1, 1, 1, CATALOG_HEADERS.length).setFontWeight("bold");
  sheet.setFrozenRows(1);
  sheet.getRange(2, 1, data.length, CATALOG_HEADERS.length).setValues(data);
}

// =====================================================================
// IMPORT LYFTA → onglet "Séances"
// =====================================================================
// Les séances notées dans Lyfta sont ajoutées automatiquement dans l'onglet
// "Séances" (une ligne par série de travail), au même format que le carnet :
// l'onglet Progression de l'appli les affiche avec les autres.
//
// INSTALLATION (une seule fois) :
//  1. Lyfta → my.lyfta.app/community/api → génère une clé API.
//  2. Éditeur Apps Script → ⚙️ Paramètres du projet → Propriétés du script
//     → Ajouter : nom  LYFTA_API_KEY   valeur  <ta clé>   → Enregistrer.
//     (La clé n'est jamais écrite dans le code ni dans l'appli publique.)
//  3. Choisis la fonction "reprendreHistoriqueLyfta" → ▶ Exécuter
//     (autorise l'accès externe la 1re fois) : importe toutes tes séances.
//  4. Choisis "installerImportQuotidien" → ▶ Exécuter : l'import tourne
//     ensuite tout seul chaque soir (vers 22 h).
// Les séances déjà importées sont mémorisées : relancer ne crée pas de doublon.
// Évite de noter une même séance à la fois dans Lyfta et dans le carnet.
// =====================================================================

var LYFTA_BASE = "https://my.lyfta.app";
var LYFTA_DONE_PROP = "LYFTA_IMPORTED_IDS";

// Exercices Lyfta (id) → [nom dans l'appli, groupe musculaire].
// Les noms reprennent ceux du catalogue pour que les courbes se rejoignent.
var LYFTA_EXOS = {
  58: ["Tirage vertical (Lat Pulldown)", "Dos (largeur)"],
  2434: ["Tirage unilatéral élastique", "Dos (largeur)"],
  347: ["Rowing machine assis", "Dos (épaisseur)"],
  76: ["Tirage horizontal poulie basse", "Dos (épaisseur)"],
  1743: ["Rowing haltère unilatéral", "Dos (épaisseur)"],
  4789: ["Superman row (serviette)", "Dos (épaisseur)"],
  27701: ["Face pull (corde)", "Épaules postérieures"],
  177: ["Shrugs", "Trapèzes"],
  217: ["Curl pupitre machine", "Biceps"],
  134: ["Curl marteau haltères", "Biceps"],
  2328: ["Hyperextension 45°", "Lombaires"],
  31555: ["Développé couché barre", "Pectoraux"],
  1476: ["Développé couché barre", "Pectoraux"],
  3407: ["Chest press poulie", "Pectoraux"],
  136: ["Développé incliné haltères", "Pectoraux supérieurs"],
  275: ["Pec deck (Butterfly)", "Pectoraux (isolation)"],
  371: ["Développé épaules machine", "Épaules"],
  176: ["Développé épaules haltères", "Épaules"],
  1643: ["Élévations latérales poulie", "Épaules (côté)"],
  107: ["Triceps poulie haute (pushdown)", "Triceps"],
  57: ["Extension triceps alternée poulie", "Triceps"],
  3622: ["Hack squat", "Quadriceps"],
  236: ["Presse à cuisses 45°", "Quadriceps"],
  212: ["Leg extension", "Quadriceps (isolation)"],
  1883: ["Soulevé de terre jambes tendues haltères", "Ischios"],
  213: ["Leg curl allongé", "Ischios (isolation)"],
  3409: ["Hip thrust machine", "Fessiers"],
  27126: ["Hip thrust haltère", "Fessiers"],
  220: ["Abduction hanche machine", "Fessiers"],
  221: ["Adduction hanche machine", "Adducteurs"],
  218: ["Mollets assis machine", "Mollets"],
  1727: ["Dead bug", "Gainage"],
  1914: ["Gainage (planche)", "Gainage"],
  2165: ["Gainage latéral", "Gainage"]
};

// Import des séances des 21 derniers jours (lancé chaque soir par le déclencheur).
function importLyfta() {
  var from = new Date();
  from.setDate(from.getDate() - 21);
  return importLyfta_(Utilities.formatDate(from, Session.getScriptTimeZone(), "yyyy-MM-dd"));
}

// Reprise de tout l'historique Lyfta (à lancer une fois à la main).
function reprendreHistoriqueLyfta() {
  return importLyfta_(null);
}

// Installe (ou réinstalle) le déclencheur quotidien de importLyfta.
function installerImportQuotidien() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === "importLyfta") ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger("importLyfta").timeBased().everyDays(1).atHour(22).create();
}

function importLyfta_(fromDate) {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error("Un import est déjà en cours.");
  try {
    var key = PropertiesService.getScriptProperties().getProperty("LYFTA_API_KEY");
    if (!key) throw new Error("Ajoute la propriété de script LYFTA_API_KEY (voir les instructions en haut de cette section).");

    var props = PropertiesService.getScriptProperties();
    var done = JSON.parse(props.getProperty(LYFTA_DONE_PROP) || "[]");
    var doneSet = {};
    done.forEach(function (id) { doneSet[id] = true; });

    var workouts = fetchLyftaWorkouts_(key, fromDate);
    // Les plus anciennes d'abord, pour garder l'onglet dans l'ordre chronologique.
    workouts.sort(function (a, b) { return String(a.workout_perform_date).localeCompare(String(b.workout_perform_date)); });

    var rows = [], imported = 0;
    workouts.forEach(function (w) {
      var id = String(w.id);
      if (doneSet[id]) return;
      var wRows = lyftaWorkoutRows_(w);
      if (wRows.length) { rows = rows.concat(wRows); imported++; }
      doneSet[id] = true; done.push(id);
    });

    if (rows.length) {
      var sheet = getSheet_();
      sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, HEADERS.length).setValues(rows);
    }
    props.setProperty(LYFTA_DONE_PROP, JSON.stringify(done));
    var result = { status: "ok", seances: imported, lignes: rows.length, lues: workouts.length };
    console.log(JSON.stringify(result));
    return result;
  } finally {
    lock.releaseLock();
  }
}

function fetchLyftaWorkouts_(key, fromDate) {
  var all = [], page = 1, totalPages = 1;
  do {
    var url = LYFTA_BASE + "/api/v1/workouts?limit=100&page=" + page + (fromDate ? "&from=" + fromDate : "");
    var res = UrlFetchApp.fetch(url, {
      headers: { Authorization: "Bearer " + key, Accept: "application/json" },
      muteHttpExceptions: true
    });
    var code = res.getResponseCode();
    if (code === 401) throw new Error("Clé Lyfta refusée : vérifie la propriété LYFTA_API_KEY.");
    if (code !== 200) throw new Error("Lyfta a répondu " + code + " : " + res.getContentText().slice(0, 200));
    var data = JSON.parse(res.getContentText());
    all = all.concat(data.workouts || []);
    totalPages = Number(data.total_pages) || 1;
    page++;
  } while (page <= totalPages);
  return all;
}

// Nom de séance Lyfta → libellé du carnet.
function lyftaSessionLabel_(title) {
  var t = String(title || "").toLowerCase();
  if (/back|pull|tirage|dos/.test(t)) return "Tirage";
  if (/chest|push|pouss|pec/.test(t)) return "Poussée";
  if (/leg|jambe/.test(t)) return "Jambes";
  if (/cardio/.test(t)) return "Cardio";
  return String(title || "Lyfta");
}

// Une séance Lyfta → lignes de l'onglet "Séances" (séries de travail seulement).
function lyftaWorkoutRows_(w) {
  var rows = [];
  var date = String(w.workout_perform_date || "").slice(0, 10);
  var session = lyftaSessionLabel_(w.title);
  var stamp = "lyfta:" + w.id;
  var num = 0;
  (w.exercises || []).forEach(function (e) {
    var type = String(e.exercise_type || "");
    if (/distance/.test(type)) return; // cardio : suivi par Garmin
    var info = LYFTA_EXOS[Number(e.exercise_id)] || [String(e.excercise_name || "").trim(), "Autre"];
    var sets = (e.sets || []).filter(function (s) { return String(s.set_type_id) !== "1"; }); // sans échauffement
    if (!sets.length) return;
    num++;
    sets.forEach(function (s, i) {
      var weight = parseFloat(s.weight);
      var reps = s.reps != null && s.reps !== "" ? String(s.reps) : (s.duration ? String(s.duration) : "");
      rows.push([
        stamp, date, session, num, info[1], info[0], "Lyfta", "",
        reps, i + 1, "Oui",
        weight > 0 ? String(weight).replace(".", ",") + " kg" : "PDC"
      ]);
    });
  });
  return rows;
}
