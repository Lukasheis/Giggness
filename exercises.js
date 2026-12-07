// exercises.js – Muskelgruppen, Geräte und Übungen (Grundübung → Varianten), ohne DOM

/* ---------- Muskelgruppen (20) ---------- */
// area: Körperregion für Filter und Gruppierung
export const MUSCLES = [
  { id: 'chest', name: 'Brust', area: 'chest' },
  { id: 'frontDelts', name: 'Vordere Schulter', area: 'shoulders' },
  { id: 'sideDelts', name: 'Seitliche Schulter', area: 'shoulders' },
  { id: 'rearDelts', name: 'Hintere Schulter', area: 'shoulders' },
  { id: 'traps', name: 'Nacken (Trapez)', area: 'back' },
  { id: 'upperBack', name: 'Oberer Rücken', area: 'back' },
  { id: 'lats', name: 'Breiter Rücken', area: 'back' },
  { id: 'lowerBack', name: 'Unterer Rücken', area: 'back' },
  { id: 'biceps', name: 'Bizeps', area: 'arms' },
  { id: 'triceps', name: 'Trizeps', area: 'arms' },
  { id: 'forearms', name: 'Unterarme', area: 'arms' },
  { id: 'abs', name: 'Gerader Bauch', area: 'core' },
  { id: 'obliques', name: 'Seitlicher Bauch', area: 'core' },
  { id: 'hipFlexors', name: 'Hüftbeuger', area: 'legs' },
  { id: 'glutes', name: 'Gesäß', area: 'legs' },
  { id: 'abductors', name: 'Abduktoren (Hüfte außen)', area: 'legs' },
  { id: 'adductors', name: 'Adduktoren (Oberschenkel innen)', area: 'legs' },
  { id: 'quads', name: 'Oberschenkel vorne', area: 'legs' },
  { id: 'hamstrings', name: 'Oberschenkel hinten', area: 'legs' },
  { id: 'calves', name: 'Waden', area: 'legs' },
];

// Alte Muskel-IDs (Version 1.0) → neue
export const MUSCLE_ALIASES = { shoulders: ['frontDelts', 'sideDelts'] };

/* ---------- Kategorien für die Übungsauswahl ---------- */
export const CATEGORIES = [
  { id: 'chest', name: 'Brust' },
  { id: 'back', name: 'Rücken' },
  { id: 'shoulders', name: 'Schultern' },
  { id: 'arms', name: 'Arme' },
  { id: 'legs', name: 'Beine' },
  { id: 'glutes', name: 'Gesäß & Hüfte' },
  { id: 'core', name: 'Bauch' },
  { id: 'cardio', name: 'Ausdauer' },
];

/* ---------- Geräte ---------- */
// Im Studio ist alles vorhanden. Zuhause wählt man aus.
export const EQUIPMENT = [
  { id: 'dumbbell', name: 'Kurzhanteln' },
  { id: 'barbell', name: 'Langhantel' },
  { id: 'bench', name: 'Hantelbank' },
  { id: 'pullupbar', name: 'Klimmzugstange' },
  { id: 'band', name: 'Widerstandsband' },
  { id: 'kettlebell', name: 'Kettlebell' },
];
export const GYM_EQUIPMENT = ['barbell', 'dumbbell', 'bench', 'pullupbar', 'kettlebell', 'band', 'machine', 'cable'];

/* ---------- Übungen ----------
 * Grundübung B(id, Name, Kategorie, Bewegungsmuster, Hauptmuskeln, Nebenmuskeln, Beschreibung, Varianten)
 * Variante V(id, Bezeichnung, Geräte, Art, Extras)
 *   Art (kind): weight (Gewicht × Wdh.), reps (nur Wdh.), time (Sekunden), cardio (Minuten + km)
 *   Extras: lvl (1 Anfänger, 2 Fortgeschritten, 3 Profi), c (Grundübung), m/s/pattern überschreiben,
 *           stufe (Ausdauergerät mit Widerstandsstufe), met (Energieverbrauch, siehe core.js)
 * Bewegungsmuster: für den Plan-Generator
 */
const V = (id, label, eq = [], kind = 'weight', extra = {}) => ({ id, label, eq, kind, ...extra });
const B = (id, name, cat, pattern, m, s, desc, variants, extra = {}) => ({ id, name, cat, pattern, m, s, desc, variants, ...extra });

export const BASES = [
  /* ----- Beine ----- */
  B('squat', 'Kniebeugen', 'legs', 'squat', ['quads', 'glutes'], ['adductors', 'hamstrings', 'lowerBack'], [
    'Füße schulterbreit, Zehen leicht nach außen.',
    'Hüfte nach hinten und unten schieben, Knie zeigen in Richtung Zehen, Rücken gerade.',
    'So tief wie sauber möglich, dann über die Fersen kraftvoll aufrichten.',
  ], [
    V('squat', 'Langhantel', ['barbell'], 'weight', { c: true, lvl: 2 }),
    V('goblet', 'Kurzhantel, Goblet', ['dumbbell'], 'weight', { c: true, s: ['adductors', 'abs'] }),
    V('kbgoblet', 'Kettlebell, Goblet', ['kettlebell'], 'weight', { c: true, s: ['adductors', 'abs'] }),
    V('smithsquat', 'Multipresse', ['machine'], 'weight', { c: true }),
    V('frontsquat', 'Front, Langhantel', ['barbell'], 'weight', { c: true, lvl: 3, s: ['abs', 'upperBack'] }),
    V('bwsquat', 'Körpergewicht', [], 'reps', { c: true }),
    V('jumpsquat', 'Sprung', [], 'reps', { c: true, lvl: 2, s: ['calves', 'hamstrings'] }),
  ], { c: true }),
  B('legpress', 'Beinpresse', 'legs', 'squat', ['quads', 'glutes'], ['hamstrings', 'adductors'], [
    'Rücken fest an die Lehne, Füße schulterbreit mittig auf die Platte.',
    'Schlitten kontrolliert ablassen, bis die Knie etwa 90 Grad gebeugt sind.',
    'Über die ganze Fußsohle wegdrücken, Knie oben nicht ganz durchstrecken.',
  ], [
    V('legpress', 'Maschine', ['machine'], 'weight', { c: true }),
    V('sllegpress', 'Einbeinig', ['machine'], 'weight', { c: true, lvl: 2 }),
  ], { c: true }),
  B('hacksquat', 'Hackenschmidt-Kniebeugen', 'legs', 'squat', ['quads'], ['glutes'], [
    'Schultern unter die Polster, Füße schulterbreit auf der Platte.',
    'Langsam tief in die Knie gehen, Rücken bleibt an der Lehne.',
    'Kraftvoll nach oben drücken.',
  ], [V('hacksquat', 'Maschine', ['machine'], 'weight', { c: true })], { c: true }),
  B('deadlift', 'Kreuzheben', 'legs', 'hinge', ['hamstrings', 'glutes', 'lowerBack'], ['traps', 'forearms', 'quads', 'upperBack'], [
    'Füße hüftbreit, Stange über dem Mittelfuß, Hände knapp außerhalb der Beine.',
    'Rücken gerade, Brust raus, Gewicht nah am Körper vom Boden lösen.',
    'Hüfte nach vorne schieben bis zum aufrechten Stand, kontrolliert ablassen.',
  ], [
    V('deadlift', 'Langhantel', ['barbell'], 'weight', { c: true, lvl: 2 }),
    V('sumodl', 'Sumo, Langhantel', ['barbell'], 'weight', { c: true, lvl: 2, s: ['adductors', 'quads', 'traps'] }),
    V('dbdeadlift', 'Kurzhanteln', ['dumbbell'], 'weight', { c: true }),
    V('kbdeadlift', 'Kettlebell', ['kettlebell'], 'weight', { c: true }),
  ], { c: true }),
  B('rdl', 'Rumänisches Kreuzheben', 'legs', 'hinge', ['hamstrings', 'glutes'], ['lowerBack', 'forearms'], [
    'Aufrecht stehen, Knie leicht gebeugt, Gewicht vor den Oberschenkeln.',
    'Hüfte weit nach hinten schieben, Gewicht gleitet an den Beinen nach unten, Rücken bleibt gerade.',
    'Wenn die Rückseite der Oberschenkel spannt, über die Hüfte wieder aufrichten.',
  ], [
    V('rdl', 'Langhantel', ['barbell'], 'weight', { c: true }),
    V('dbrdl', 'Kurzhanteln', ['dumbbell'], 'weight', { c: true }),
    V('dbslrdl', 'Einbeinig, Kurzhantel', ['dumbbell'], 'weight', { lvl: 2 }),
    V('slrdl', 'Einbeinig, Körpergewicht', [], 'reps'),
  ], { c: true }),
  B('kbswing', 'Kettlebell Swings', 'legs', 'hinge', ['glutes', 'hamstrings'], ['lowerBack', 'frontDelts', 'forearms'], [
    'Füße etwas breiter als schulterbreit, Kettlebell mit beiden Händen halten.',
    'Kettlebell zwischen den Beinen nach hinten schwingen, Hüfte beugt sich.',
    'Hüfte explosiv nach vorne strecken, die Kettlebell schwingt bis Brusthöhe.',
  ], [V('kbswing', 'Kettlebell', ['kettlebell'], 'weight', { c: true })], { c: true }),
  B('hyperext', 'Rückenstrecker', 'legs', 'hinge', ['lowerBack'], ['glutes', 'hamstrings'], [
    'Hüfte auf das Polster, Fersen unter die Rolle, Arme vor der Brust.',
    'Oberkörper mit geradem Rücken langsam nach unten beugen.',
    'Bis zur Linie mit den Beinen hochkommen, nicht überstrecken.',
  ], [
    V('hyperext', 'Gerät', ['machine'], 'reps'),
    V('superman', 'Bauchlage (Superman)', [], 'reps', { s: ['glutes', 'upperBack'] }),
  ]),
  B('lunge', 'Ausfallschritte', 'legs', 'lunge', ['quads', 'glutes'], ['hamstrings', 'adductors'], [
    'Aufrecht stehen, einen großen Schritt nach vorne machen.',
    'Hinteres Knie Richtung Boden senken, vorderes Knie bleibt über dem Fuß.',
    'Über die vordere Ferse zurückdrücken, Seite wechseln.',
  ], [
    V('dblunge', 'Kurzhanteln', ['dumbbell'], 'weight', { c: true }),
    V('bblunge', 'Langhantel', ['barbell'], 'weight', { c: true, lvl: 2 }),
    V('walklunge', 'Gehend, Kurzhanteln', ['dumbbell'], 'weight', { c: true, lvl: 2 }),
    V('revlunge', 'Rückwärts, Körpergewicht', [], 'reps', { c: true }),
    V('bwlunge', 'Körpergewicht', [], 'reps', { c: true }),
  ], { c: true }),
  B('bss', 'Bulgarische Split Squats', 'legs', 'lunge', ['quads', 'glutes'], ['hamstrings', 'adductors'], [
    'Hinteren Fuß auf eine Bank legen, vorderer Fuß gut einen Schritt vor der Bank.',
    'Senkrecht nach unten sinken, bis der vordere Oberschenkel waagrecht ist.',
    'Über die vordere Ferse hochdrücken.',
  ], [
    V('bss', 'Kurzhanteln', ['dumbbell'], 'weight', { c: true, lvl: 2 }),
    V('bwbss', 'Körpergewicht', [], 'reps', { c: true }),
  ], { c: true }),
  B('stepup', 'Step-ups', 'legs', 'lunge', ['quads', 'glutes'], ['calves', 'hamstrings'], [
    'Vor eine stabile Bank oder Stufe stellen.',
    'Einen Fuß ganz auf die Bank setzen und über dieses Bein hochsteigen.',
    'Kontrolliert wieder absteigen, Seite wechseln.',
  ], [
    V('stepup', 'Körpergewicht', [], 'reps'),
    V('dbstepup', 'Kurzhanteln', ['dumbbell', 'bench'], 'weight', { c: true }),
  ]),
  B('legext', 'Beinstrecker', 'legs', 'legExt', ['quads'], [], [
    'Rücken an die Lehne, Polster vor den Schienbeinen knapp über den Füßen.',
    'Beine kraftvoll strecken und oben kurz halten.',
    'Langsam wieder absenken.',
  ], [
    V('legext', 'Maschine', ['machine']),
    V('sllegext', 'Einbeinig, Maschine', ['machine']),
  ]),
  B('wallsit', 'Wandsitzen', 'legs', 'legExt', ['quads'], ['glutes'], [
    'Rücken an eine Wand lehnen, Füße einen Schritt vor der Wand.',
    'Nach unten rutschen, bis die Knie 90 Grad gebeugt sind.',
    'Position halten, Rücken bleibt an der Wand.',
  ], [V('wallsit', 'Körpergewicht', [], 'time')]),
  B('legcurl', 'Beinbeuger', 'legs', 'legCurl', ['hamstrings'], ['calves'], [
    'Polster knapp oberhalb der Fersen, Knie auf Höhe der Drehachse.',
    'Fersen kraftvoll Richtung Gesäß ziehen.',
    'Langsam und kontrolliert zurück.',
  ], [
    V('legcurl', 'Liegend, Maschine', ['machine']),
    V('seatedlegcurl', 'Sitzend, Maschine', ['machine']),
    V('bandcurl', 'Band', ['band'], 'reps'),
    V('slidecurl', 'Gleitend mit Handtuch', [], 'reps', { s: ['glutes'] }),
  ]),
  B('calf', 'Wadenheben', 'legs', 'calf', ['calves'], [], [
    'Fußballen auf eine Kante oder die Platte, Fersen hängen frei.',
    'So hoch wie möglich auf die Zehenspitzen drücken, oben kurz halten.',
    'Fersen langsam unter die Kante absenken.',
  ], [
    V('calfmachine', 'Stehend, Maschine', ['machine']),
    V('seatedcalf', 'Sitzend, Maschine', ['machine']),
    V('dbcalf', 'Kurzhanteln', ['dumbbell']),
    V('bwcalf', 'Körpergewicht', [], 'reps'),
  ]),

  /* ----- Gesäß & Hüfte ----- */
  B('hipthrust', 'Hip Thrusts', 'glutes', 'glute', ['glutes'], ['hamstrings', 'quads'], [
    'Schulterblätter an eine Bank lehnen, Gewicht auf der Hüfte, Füße aufgestellt.',
    'Hüfte nach oben drücken, bis Oberkörper und Oberschenkel eine Linie bilden.',
    'Oben Gesäß fest anspannen, langsam absenken.',
  ], [
    V('hipthrust', 'Langhantel', ['barbell', 'bench'], 'weight', { c: true }),
    V('dbhipthrust', 'Kurzhantel', ['dumbbell', 'bench'], 'weight', { c: true }),
    V('hipthrustm', 'Maschine', ['machine'], 'weight', { c: true }),
  ], { c: true }),
  B('glutebridge', 'Glute Bridge', 'glutes', 'glute', ['glutes'], ['hamstrings'], [
    'Auf den Rücken legen, Füße hüftbreit aufstellen.',
    'Hüfte anheben, bis Knie, Hüfte und Schultern eine Linie bilden.',
    'Oben kurz halten, langsam absenken.',
  ], [
    V('glutebridge', 'Beidbeinig', [], 'reps'),
    V('slbridge', 'Einbeinig', [], 'reps', { lvl: 2 }),
  ]),
  B('glutekick', 'Kickbacks fürs Gesäß', 'glutes', 'glute', ['glutes'], ['hamstrings'], [
    'Aufrecht vor den Kabelzug stellen, Fußschlaufe am Knöchel.',
    'Bein gestreckt nach hinten führen, Oberkörper bleibt ruhig.',
    'Langsam zurückführen.',
  ], [
    V('glutekick', 'Kabelzug', ['cable']),
    V('bandkick', 'Band, Vierfüßlerstand', ['band'], 'reps'),
  ]),
  B('abductor', 'Abduktoren', 'glutes', 'glute', ['abductors'], ['glutes'], [
    'Aufrecht in die Maschine setzen, Polster außen an den Knien.',
    'Beine kraftvoll nach außen drücken.',
    'Langsam zurück, ohne die Gewichte abzulegen.',
  ], [
    V('abductor', 'Maschine', ['machine']),
    V('bandabduct', 'Band', ['band'], 'reps'),
  ]),
  B('adductor', 'Adduktoren', 'glutes', 'glute', ['adductors'], [], [
    'Aufrecht in die Maschine setzen, Polster innen an den Knien.',
    'Beine kraftvoll zusammendrücken.',
    'Langsam wieder öffnen.',
  ], [
    V('adductor', 'Maschine', ['machine']),
    V('cableadduct', 'Kabelzug', ['cable']),
  ]),

  /* ----- Brust ----- */
  B('bench', 'Bankdrücken', 'chest', 'hpush', ['chest'], ['triceps', 'frontDelts'], [
    'Auf die Bank legen, Augen unter der Stange, Schulterblätter zusammen, Füße fest am Boden.',
    'Gewicht kontrolliert zur unteren Brust ablassen, Ellbogen etwa 45 Grad vom Körper.',
    'Kraftvoll nach oben drücken.',
  ], [
    V('bench', 'Langhantel', ['barbell', 'bench'], 'weight', { c: true }),
    V('dbbench', 'Kurzhanteln', ['dumbbell', 'bench'], 'weight', { c: true }),
    V('smithbench', 'Multipresse', ['machine'], 'weight', { c: true }),
    V('closegrip', 'Eng, Langhantel', ['barbell', 'bench'], 'weight', { c: false, lvl: 2, m: ['triceps', 'chest'], s: ['frontDelts'], pattern: 'triceps' }),
  ], { c: true }),
  B('incline', 'Schrägbankdrücken', 'chest', 'hpush', ['chest', 'frontDelts'], ['triceps'], [
    'Bank auf 30 bis 45 Grad stellen, Schulterblätter zusammen.',
    'Gewicht zur oberen Brust ablassen.',
    'Nach oben drücken, bis die Arme fast gestreckt sind.',
  ], [
    V('incline', 'Kurzhanteln', ['dumbbell', 'bench'], 'weight', { c: true }),
    V('inclinebb', 'Langhantel', ['barbell', 'bench'], 'weight', { c: true, lvl: 2 }),
    V('inclinem', 'Maschine', ['machine'], 'weight', { c: true }),
  ], { c: true }),
  B('chestpress', 'Brustpresse', 'chest', 'hpush', ['chest'], ['triceps', 'frontDelts'], [
    'Sitz so einstellen, dass die Griffe auf Brusthöhe sind.',
    'Griffe nach vorne drücken, bis die Arme fast gestreckt sind.',
    'Langsam zurückführen, bis die Brust gedehnt ist.',
  ], [V('chestpress', 'Maschine', ['machine'], 'weight', { c: true })], { c: true }),
  B('floorpress', 'Bodendrücken', 'chest', 'hpush', ['chest'], ['triceps'], [
    'Auf den Boden legen, Knie aufgestellt, Gewichte über der Brust.',
    'Ablassen, bis die Oberarme den Boden berühren.',
    'Kraftvoll nach oben drücken.',
  ], [V('floorpress', 'Kurzhanteln', ['dumbbell'], 'weight', { c: true })], { c: true }),
  B('pushup', 'Liegestütze', 'chest', 'hpush', ['chest'], ['triceps', 'frontDelts', 'abs'], [
    'Hände etwas breiter als schulterbreit, Körper bildet eine gerade Linie.',
    'Brust kontrolliert bis knapp über den Boden senken.',
    'Kraftvoll hochdrücken, Bauch und Gesäß bleiben angespannt.',
  ], [
    V('pushup', 'Klassisch', [], 'reps', { c: true }),
    V('kneepushup', 'Auf den Knien', [], 'reps', { c: true }),
    V('inclinepushup', 'Erhöht (Hände auf Bank)', [], 'reps', { c: true }),
    V('widepushup', 'Breit', [], 'reps', { c: false, pattern: 'chestIso', s: ['frontDelts'] }),
    V('diamond', 'Eng (Diamant)', [], 'reps', { c: false, lvl: 2, m: ['triceps', 'chest'], s: [], pattern: 'triceps' }),
    V('declinepushup', 'Füße erhöht', [], 'reps', { c: true, lvl: 2, m: ['chest', 'frontDelts'] }),
    V('weightedpushup', 'Mit Zusatzgewicht', [], 'weight', { c: true, lvl: 2 }),
    V('onearmpushup', 'Einarmig', [], 'reps', { c: true, lvl: 3, s: ['triceps', 'frontDelts', 'obliques'] }),
  ], { c: true }),
  B('dips', 'Dips', 'chest', 'hpush', ['chest', 'triceps'], ['frontDelts'], [
    'Am Barren abstützen, Arme gestreckt, Oberkörper leicht nach vorne.',
    'Ablassen, bis die Oberarme etwa waagrecht sind.',
    'Kraftvoll hochdrücken.',
  ], [
    V('dips', 'Barren', ['machine'], 'reps', { c: true, lvl: 2 }),
    V('assisteddips', 'Assistiert, Maschine', ['machine'], 'weight', { c: true }),
    V('weighteddips', 'Mit Zusatzgewicht', ['machine'], 'weight', { c: true, lvl: 3 }),
  ], { c: true }),
  B('fly', 'Butterfly', 'chest', 'chestIso', ['chest'], ['frontDelts'], [
    'Arme leicht gebeugt seitlich öffnen, Brust raus.',
    'Arme in einem Bogen vor der Brust zusammenführen.',
    'Langsam öffnen, bis die Brust gedehnt ist.',
  ], [
    V('pecdeck', 'Maschine', ['machine']),
    V('cablefly', 'Kabelzug (Crossover)', ['cable']),
    V('dbfly', 'Kurzhanteln, Fliegende', ['dumbbell', 'bench']),
  ]),

  /* ----- Schultern ----- */
  B('ohp', 'Schulterdrücken', 'shoulders', 'vpush', ['frontDelts', 'sideDelts'], ['triceps', 'traps'], [
    'Gewicht auf Schulterhöhe, Ellbogen unter den Händen, Bauch fest.',
    'Senkrecht über den Kopf drücken, bis die Arme gestreckt sind.',
    'Kontrolliert zurück auf Schulterhöhe.',
  ], [
    V('ohp', 'Langhantel, stehend', ['barbell'], 'weight', { c: true, lvl: 2 }),
    V('dbohp', 'Kurzhanteln', ['dumbbell'], 'weight', { c: true }),
    V('shoulderpress', 'Maschine', ['machine'], 'weight', { c: true }),
    V('arnold', 'Arnold Press', ['dumbbell'], 'weight', { c: true, lvl: 2 }),
    V('kbpress', 'Kettlebell', ['kettlebell'], 'weight', { c: true }),
    V('pikepushup', 'Pike Push-ups', [], 'reps', { c: true }),
  ], { c: true }),
  B('lateral', 'Seitheben', 'shoulders', 'lateral', ['sideDelts'], ['traps'], [
    'Aufrecht stehen, Arme leicht gebeugt neben dem Körper.',
    'Arme seitlich bis auf Schulterhöhe heben, Ellbogen führen.',
    'Langsam absenken, ohne Schwung.',
  ], [
    V('lateral', 'Kurzhanteln', ['dumbbell']),
    V('cablelateral', 'Kabelzug', ['cable']),
    V('machinelateral', 'Maschine', ['machine']),
    V('bandlateral', 'Band', ['band'], 'reps'),
  ]),
  B('frontraise', 'Frontheben', 'shoulders', 'lateral', ['frontDelts'], ['sideDelts'], [
    'Aufrecht stehen, Gewicht vor den Oberschenkeln.',
    'Arme gestreckt nach vorne bis auf Schulterhöhe heben.',
    'Langsam absenken.',
  ], [
    V('frontraise', 'Kurzhanteln', ['dumbbell']),
    V('cablefront', 'Kabelzug', ['cable']),
    V('platefront', 'Hantelscheibe', ['barbell']),
  ]),
  B('rearfly', 'Reverse Flys', 'shoulders', 'rear', ['rearDelts'], ['upperBack', 'traps'], [
    'Oberkörper nach vorne beugen oder an die Maschine setzen, Arme leicht gebeugt.',
    'Arme seitlich nach hinten öffnen, Schulterblätter zusammenziehen.',
    'Langsam zurückführen.',
  ], [
    V('reversefly', 'Maschine', ['machine']),
    V('dbrearfly', 'Kurzhanteln, vorgebeugt', ['dumbbell']),
    V('cablerearfly', 'Kabelzug', ['cable']),
    V('pullapart', 'Band Pull-Aparts', ['band'], 'reps'),
  ]),
  B('facepull', 'Face Pulls', 'shoulders', 'rear', ['rearDelts', 'upperBack'], ['traps'], [
    'Seil am Kabelzug auf Kopfhöhe, mit beiden Händen greifen.',
    'Seil zum Gesicht ziehen, Ellbogen hoch und nach außen.',
    'Langsam strecken.',
  ], [
    V('facepull', 'Kabelzug, Seil', ['cable']),
    V('bandfacepull', 'Band', ['band'], 'reps'),
  ]),
  B('ytw', 'Y-T-W-Heben', 'shoulders', 'rear', ['upperBack', 'rearDelts'], ['lowerBack', 'traps'], [
    'Auf den Bauch legen, Stirn knapp über dem Boden.',
    'Arme nacheinander als Y, T und W anheben, Daumen zeigen nach oben.',
    'Jede Position kurz halten.',
  ], [V('ytw', 'Bauchlage', [], 'reps')]),
  B('upright', 'Aufrechtes Rudern', 'shoulders', 'lateral', ['sideDelts', 'traps'], ['frontDelts', 'biceps'], [
    'Gewicht vor den Oberschenkeln, Griff etwa schulterbreit.',
    'Nah am Körper bis knapp unter die Brust ziehen, Ellbogen führen.',
    'Langsam absenken.',
  ], [
    V('uprightrow', 'Langhantel', ['barbell'], 'weight', { lvl: 2 }),
    V('dbupright', 'Kurzhanteln', ['dumbbell']),
    V('cableupright', 'Kabelzug', ['cable']),
  ]),
  B('shrug', 'Schulterheben (Shrugs)', 'shoulders', 'shrug', ['traps'], ['forearms'], [
    'Aufrecht stehen, Gewicht in den gestreckten Armen.',
    'Schultern senkrecht Richtung Ohren ziehen.',
    'Oben kurz halten, langsam senken.',
  ], [
    V('dbshrug', 'Kurzhanteln', ['dumbbell']),
    V('bbshrug', 'Langhantel', ['barbell']),
  ]),

  /* ----- Rücken ----- */
  B('row', 'Rudern vorgebeugt', 'back', 'hpull', ['lats', 'upperBack'], ['biceps', 'rearDelts', 'lowerBack'], [
    'Oberkörper mit geradem Rücken nach vorne neigen, Knie leicht gebeugt.',
    'Gewicht zum Bauch ziehen, Ellbogen nah am Körper, Schulterblätter zusammen.',
    'Langsam strecken.',
  ], [
    V('bbrow', 'Langhantel', ['barbell'], 'weight', { c: true, lvl: 2 }),
    V('dbrow', 'Kurzhantel, einarmig', ['dumbbell'], 'weight', { c: true }),
    V('tbarrow', 'T-Bar', ['machine'], 'weight', { c: true, lvl: 2 }),
  ], { c: true }),
  B('seatedrow', 'Rudern sitzend', 'back', 'hpull', ['lats', 'upperBack'], ['biceps', 'rearDelts'], [
    'Aufrecht sitzen, Brust raus, Arme gestreckt.',
    'Griff zum Bauch ziehen, Schulterblätter zusammen.',
    'Kontrolliert strecken, ohne den Rücken rund zu machen.',
  ], [
    V('cablerow', 'Kabelzug', ['cable'], 'weight', { c: true }),
    V('machinerow', 'Maschine', ['machine'], 'weight', { c: true }),
    V('bandrow', 'Band', ['band'], 'reps', { c: true }),
  ], { c: true }),
  B('invrow', 'Rudern mit Körpergewicht', 'back', 'hpull', ['lats', 'upperBack'], ['biceps', 'rearDelts'], [
    'Unter einen stabilen Tisch oder eine Stange legen und greifen.',
    'Körper gerade halten und die Brust zur Kante ziehen.',
    'Langsam ablassen.',
  ], [V('tablerow', 'Unter dem Tisch', [], 'reps', { c: true })], { c: true }),
  B('pullup', 'Klimmzüge', 'back', 'vpull', ['lats'], ['biceps', 'upperBack', 'forearms'], [
    'An die Stange hängen, Hände etwas breiter als schulterbreit.',
    'Brust zur Stange ziehen, bis das Kinn darüber ist.',
    'Kontrolliert ganz ablassen.',
  ], [
    V('pullup', 'Obergriff', ['pullupbar'], 'reps', { c: true, lvl: 2 }),
    V('chinup', 'Untergriff (Chin-ups)', ['pullupbar'], 'reps', { c: true, lvl: 2, m: ['lats', 'biceps'] }),
    V('negpullup', 'Negativ (nur ablassen)', ['pullupbar'], 'reps', { c: true }),
    V('bandpullup', 'Mit Band als Hilfe', ['pullupbar', 'band'], 'reps', { c: true }),
    V('assistedpullup', 'Assistiert, Maschine', ['machine'], 'weight', { c: true }),
    V('weightedpullup', 'Mit Zusatzgewicht', ['pullupbar'], 'weight', { c: true, lvl: 3 }),
  ], { c: true }),
  B('latpull', 'Latziehen', 'back', 'vpull', ['lats'], ['biceps', 'upperBack'], [
    'Knie unter die Polster, Stange breit greifen.',
    'Stange zur oberen Brust ziehen, Brust raus, Ellbogen nach unten.',
    'Langsam nach oben strecken.',
  ], [
    V('latpull', 'Kabelzug, breit', ['cable'], 'weight', { c: true }),
    V('closelatpull', 'Kabelzug, eng', ['cable'], 'weight', { c: true }),
    V('bandpull', 'Band', ['band'], 'reps', { c: true }),
  ], { c: true }),
  B('pullover', 'Überzüge', 'back', 'vpull', ['lats'], ['chest', 'triceps'], [
    'Arme fast gestreckt über dem Kopf (Kabel) oder über der Brust (Kurzhantel).',
    'Gewicht in einem Bogen bis zu den Oberschenkeln bzw. hinter den Kopf führen.',
    'Langsam zurück, Arme bleiben fast gestreckt.',
  ], [
    V('straightarm', 'Kabelzug, stehend', ['cable']),
    V('dbpullover', 'Kurzhantel, liegend', ['dumbbell', 'bench']),
  ]),

  /* ----- Arme ----- */
  B('curl', 'Bizeps-Curls', 'arms', 'biceps', ['biceps'], ['forearms'], [
    'Aufrecht stehen, Arme gestreckt, Ellbogen nah am Körper.',
    'Gewicht zur Schulter beugen, Ellbogen bleiben ruhig.',
    'Langsam ganz strecken.',
  ], [
    V('dbcurl', 'Kurzhanteln', ['dumbbell']),
    V('bbcurl', 'Langhantel', ['barbell']),
    V('ezcurl', 'SZ-Stange', ['barbell']),
    V('cablecurl', 'Kabelzug', ['cable']),
    V('machinecurl', 'Maschine', ['machine']),
    V('bandbicurl', 'Band', ['band'], 'reps'),
  ]),
  B('hammer', 'Hammercurls', 'arms', 'biceps', ['biceps', 'forearms'], [], [
    'Gewichte neben dem Körper, Daumen zeigen nach vorne.',
    'Zur Schulter beugen, Handgelenk bleibt gerade.',
    'Langsam strecken.',
  ], [
    V('hammer', 'Kurzhanteln', ['dumbbell']),
    V('cablehammer', 'Kabelzug, Seil', ['cable']),
  ]),
  B('preacher', 'Scottcurls', 'arms', 'biceps', ['biceps'], ['forearms'], [
    'Oberarme flach auf das Polster legen.',
    'Gewicht nach oben beugen.',
    'Langsam fast ganz strecken.',
  ], [
    V('preacher', 'SZ-Stange', ['barbell', 'bench']),
    V('preacherm', 'Maschine', ['machine']),
    V('dbpreacher', 'Kurzhantel, einarmig', ['dumbbell', 'bench']),
  ]),
  B('conccurl', 'Konzentrationscurls', 'arms', 'biceps', ['biceps'], [], [
    'Sitzen, Ellbogen an der Innenseite des Oberschenkels abstützen.',
    'Kurzhantel zur Schulter beugen.',
    'Langsam strecken.',
  ], [V('conccurl', 'Kurzhantel', ['dumbbell'])]),
  B('pushdown', 'Trizepsdrücken', 'arms', 'triceps', ['triceps'], [], [
    'Vor den Kabelzug stellen, Ellbogen fest am Körper.',
    'Griff nach unten drücken, bis die Arme gestreckt sind.',
    'Langsam bis etwa 90 Grad zurück.',
  ], [
    V('pushdown', 'Kabelzug, Stange', ['cable']),
    V('ropepushdown', 'Kabelzug, Seil', ['cable']),
    V('bandpushdown', 'Band', ['band'], 'reps'),
  ]),
  B('skull', 'French Press', 'arms', 'triceps', ['triceps'], [], [
    'Auf die Bank legen, Gewicht mit gestreckten Armen über der Brust.',
    'Nur die Ellbogen beugen und das Gewicht Richtung Stirn senken.',
    'Arme wieder strecken.',
  ], [
    V('skull', 'SZ- oder Langhantel', ['barbell', 'bench'], 'weight', { lvl: 2 }),
    V('dbskull', 'Kurzhanteln', ['dumbbell', 'bench']),
  ]),
  B('overhead', 'Trizepsstrecken über Kopf', 'arms', 'triceps', ['triceps'], [], [
    'Gewicht mit beiden Händen über den Kopf, Ellbogen zeigen nach vorne oben.',
    'Gewicht hinter den Kopf senken.',
    'Wieder nach oben strecken.',
  ], [
    V('dboverhead', 'Kurzhantel', ['dumbbell']),
    V('cableoverhead', 'Kabelzug, Seil', ['cable']),
  ]),
  B('benchdip', 'Dips an der Bank', 'arms', 'triceps', ['triceps'], ['chest', 'frontDelts'], [
    'Hände hinter dem Körper auf Bank oder Stuhl, Beine nach vorne.',
    'Ellbogen nach hinten beugen und Körper senken.',
    'Wieder hochdrücken.',
  ], [V('benchdip', 'Bank oder Stuhl', [], 'reps')]),
  B('tricepkick', 'Trizeps-Kickbacks', 'arms', 'triceps', ['triceps'], [], [
    'Oberkörper nach vorne beugen, Oberarm parallel zum Körper.',
    'Unterarm nach hinten strecken.',
    'Langsam zurück.',
  ], [
    V('tricepkick', 'Kurzhantel', ['dumbbell']),
    V('cablekick', 'Kabelzug', ['cable']),
  ]),
  B('wristcurl', 'Handgelenk-Curls', 'arms', 'forearm', ['forearms'], [], [
    'Unterarme auf den Oberschenkeln, Handgelenke hängen frei.',
    'Gewicht nur mit dem Handgelenk nach oben rollen.',
    'Langsam senken.',
  ], [V('wristcurl', 'Kurzhanteln', ['dumbbell'])]),
  B('farmer', 'Farmer’s Walk', 'arms', 'forearm', ['forearms', 'traps'], ['abs', 'glutes'], [
    'Schwere Gewichte neben dem Körper aufnehmen.',
    'Aufrecht mit kurzen, schnellen Schritten gehen.',
    'Schultern bleiben unten, Bauch fest.',
  ], [
    V('farmer', 'Kurzhanteln', ['dumbbell'], 'weight'),
    V('kbfarmer', 'Kettlebells', ['kettlebell'], 'weight'),
  ]),

  /* ----- Bauch ----- */
  B('plank', 'Unterarmstütz (Plank)', 'core', 'core', ['abs'], ['obliques', 'frontDelts'], [
    'Auf die Unterarme stützen, Ellbogen unter den Schultern.',
    'Körper bildet eine gerade Linie von Kopf bis Fuß.',
    'Bauch und Gesäß anspannen und halten.',
  ], [
    V('plank', 'Klassisch', [], 'time'),
    V('weightedplank', 'Mit Zusatzgewicht', [], 'time', { lvl: 3 }),
  ]),
  B('sideplank', 'Seitstütz', 'core', 'coreRot', ['obliques'], ['abs', 'abductors'], [
    'Seitlich auf einen Unterarm stützen, Ellbogen unter der Schulter.',
    'Hüfte anheben, bis der Körper eine gerade Linie bildet.',
    'Halten, dann Seite wechseln.',
  ], [V('sideplank', 'Körpergewicht', [], 'time')]),
  B('crunch', 'Crunches', 'core', 'core', ['abs'], [], [
    'Auf den Rücken legen, Knie aufgestellt, Hände an den Schläfen.',
    'Oberkörper einrollen, bis die Schulterblätter vom Boden abheben.',
    'Langsam zurückrollen.',
  ], [
    V('crunch', 'Boden', [], 'reps'),
    V('cablecrunch', 'Kabelzug, kniend', ['cable']),
    V('abmachine', 'Maschine', ['machine']),
    V('situp', 'Sit-ups', [], 'reps', { s: ['hipFlexors'] }),
  ]),
  B('legraise', 'Beinheben', 'core', 'core', ['abs'], ['hipFlexors'], [
    'Liegend oder hängend, Beine gestreckt.',
    'Beine kontrolliert nach oben heben, ohne Schwung.',
    'Langsam absenken.',
  ], [
    V('legraise', 'Liegend', [], 'reps'),
    V('hanglegraise', 'Hängend', ['pullupbar'], 'reps', { lvl: 2, s: ['hipFlexors', 'forearms', 'obliques'] }),
    V('captainraise', 'Am Gerät (Knieheben)', ['machine'], 'reps'),
  ]),
  B('deadbug', 'Dead Bugs', 'core', 'core', ['abs'], ['hipFlexors'], [
    'Auf den Rücken legen, Arme nach oben, Knie 90 Grad gebeugt.',
    'Einen Arm und das gegenüberliegende Bein langsam strecken.',
    'Zurück und Seite wechseln, unterer Rücken bleibt am Boden.',
  ], [V('deadbug', 'Körpergewicht', [], 'reps')]),
  B('mountain', 'Mountain Climbers', 'core', 'core', ['abs'], ['hipFlexors', 'frontDelts', 'quads'], [
    'In den Liegestütz gehen, Arme gestreckt.',
    'Knie abwechselnd schnell Richtung Brust ziehen.',
    'Hüfte bleibt tief.',
  ], [V('mountain', 'Körpergewicht', [], 'time')]),
  B('abwheel', 'Bauchroller', 'core', 'core', ['abs'], ['lats', 'frontDelts'], [
    'Kniend den Roller unter den Schultern halten.',
    'Langsam nach vorne rollen, Rücken bleibt gerade.',
    'Mit dem Bauch zurückziehen.',
  ], [V('abwheel', 'Roller', [], 'reps', { lvl: 2 })]),
  B('russian', 'Russian Twists', 'core', 'coreRot', ['obliques'], ['abs'], [
    'Sitzen, Oberkörper leicht zurücklehnen, Füße anheben.',
    'Oberkörper abwechselnd zu beiden Seiten drehen.',
    'Langsam und kontrolliert.',
  ], [
    V('russian', 'Körpergewicht', [], 'reps'),
    V('weightedrussian', 'Mit Gewicht', ['dumbbell'], 'weight'),
  ]),
  B('pallof', 'Pallof Press', 'core', 'coreRot', ['obliques'], ['abs'], [
    'Seitlich zum Kabelzug stehen, Griff vor der Brust.',
    'Griff gerade nach vorne drücken, ohne dass sich der Oberkörper dreht.',
    'Zurück zur Brust.',
  ], [
    V('pallof', 'Kabelzug', ['cable']),
    V('bandpallof', 'Band', ['band'], 'reps'),
  ]),
  B('woodchop', 'Holzhacker', 'core', 'coreRot', ['obliques'], ['abs', 'frontDelts'], [
    'Seitlich zum Kabelzug, Griff oben mit beiden Händen.',
    'Diagonal nach unten zur anderen Seite ziehen, Hüfte dreht mit.',
    'Langsam zurück.',
  ], [V('woodchop', 'Kabelzug', ['cable'])]),

  /* ----- Ausdauer ----- */
  B('run', 'Laufen', 'cardio', 'cardio', ['quads', 'calves'], ['hamstrings', 'glutes'], [
    'Locker aufrecht laufen, Arme schwingen mit.',
    'Kurze Schritte, Fuß landet unter dem Körper.',
    'Tempo so wählen, dass du noch reden kannst (locker).',
  ], [
    V('run', 'Draußen', [], 'cardio'),
    V('treadmill', 'Laufband', ['machine'], 'cardio', { stufe: true }),
  ]),
  B('bike', 'Radfahren', 'cardio', 'cardio', ['quads'], ['calves', 'glutes', 'hamstrings'], [
    'Sattelhöhe so, dass das Bein unten fast gestreckt ist.',
    'Gleichmäßig treten, Oberkörper ruhig.',
    'Widerstand so wählen, dass das Tempo gleichmäßig bleibt.',
  ], [
    V('bike', 'Draußen', [], 'cardio'),
    V('ergometer', 'Ergometer', ['machine'], 'cardio', { stufe: true }),
    V('spinning', 'Spinning', ['machine'], 'cardio', { stufe: true }),
  ]),
  B('crosstrainer', 'Crosstrainer', 'cardio', 'cardio', ['quads', 'glutes'], ['frontDelts', 'hamstrings'], [
    'Aufrecht stehen, Griffe locker halten.',
    'Arme und Beine gleichmäßig mitbewegen.',
    'Widerstand anpassen.',
  ], [V('crosstrainer', 'Gerät', ['machine'], 'cardio', { stufe: true })]),
  B('rower', 'Rudergerät', 'cardio', 'cardio', ['lats', 'quads'], ['biceps', 'glutes', 'upperBack'], [
    'Füße festschnallen, Griff mit gestreckten Armen.',
    'Zuerst mit den Beinen abdrücken, dann zurücklehnen und den Griff zum Bauch ziehen.',
    'In umgekehrter Reihenfolge zurück.',
  ], [V('rower', 'Gerät', ['machine'], 'cardio', { stufe: true })]),
  B('stairs', 'Stepper', 'cardio', 'cardio', ['quads', 'glutes'], ['calves'], [
    'Aufrecht stehen, Hände nur leicht abstützen.',
    'Gleichmäßig Stufe für Stufe steigen.',
    'Stufe so wählen, dass du durchhältst.',
  ], [V('stairs', 'Gerät', ['machine'], 'cardio', { stufe: true })]),
  B('walk', 'Gehen / Wandern', 'cardio', 'cardio', ['calves'], ['quads', 'glutes'], [
    'Aufrecht gehen, Arme schwingen mit.',
    'Zügiges Tempo für mehr Wirkung.',
    'Bergauf werden Gesäß und Waden stärker gefordert.',
  ], [V('walk', 'Draußen', [], 'cardio')]),
  B('swim', 'Schwimmen', 'cardio', 'cardio', ['lats', 'frontDelts'], ['triceps', 'quads'], [
    'Gleichmäßig atmen.',
    'Lange Züge, Körper gestreckt im Wasser.',
    'Pausen am Beckenrand sind in Ordnung.',
  ], [V('swim', 'Becken', [], 'cardio')]),
  B('jumprope', 'Seilspringen', 'cardio', 'cardio', ['calves'], ['frontDelts', 'quads'], [
    'Seil aus den Handgelenken drehen.',
    'Kleine Sprünge auf den Fußballen.',
    'Ellbogen bleiben nah am Körper.',
  ], [V('jumprope', 'Seil', [], 'cardio')]),
  B('burpees', 'Burpees', 'cardio', 'cardio', ['quads', 'chest'], ['frontDelts', 'abs', 'glutes'], [
    'Aus dem Stand in die Hocke, Hände auf den Boden.',
    'Beine nach hinten in den Liegestütz springen, wieder vor.',
    'Aus der Hocke hochspringen.',
  ], [V('burpees', 'Körpergewicht', [], 'reps')]),
];

/* ---------- Flache Liste aller Varianten (das, was in Plänen und Trainings gespeichert wird) ---------- */
export const EXERCISES = BASES.flatMap(b => b.variants.map(v => ({
  id: v.id,
  name: b.variants.length === 1 && /^(Maschine|Gerät|Körpergewicht|Kabelzug|Kurzhantel|Becken|Seil|Roller|Bauchlage|Bank oder Stuhl|Draußen|Kettlebell)$/.test(v.label) ? b.name : `${b.name} (${v.label})`,
  base: b.id,
  variant: v.label,
  cat: b.cat,
  pattern: v.pattern || b.pattern,
  m: v.m || b.m,
  s: v.s || b.s,
  eq: v.eq,
  kind: v.kind,
  lvl: v.lvl || 1,
  c: v.c ?? !!b.c,
  stufe: !!v.stufe,
})));

export function baseById(id) { return BASES.find(b => b.id === id) || null; }
