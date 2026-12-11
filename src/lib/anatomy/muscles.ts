/**
 * Muscle anatomy database with comprehensive details on muscle groups,
 * individual muscles, attachments, origins, insertions, and related exercises.
 */

export interface MuscleAttachment {
  name: string;
  type: 'origin' | 'insertion';
  bone: string;
  location: string;
}

export interface DetailedMuscle {
  id: string;
  name: string;
  latinName: string;
  group: string; // references MuscleGroup key
  function: string;
  origin: string[];
  insertion: string[];
  innervation?: string;
  bloodSupply?: string;
  antagonists?: string[];
  synergists?: string[];
  primaryExercises: string[]; // exercise names or IDs
  secondaryExercises: string[];
  segments: string[]; // 3D model segments that represent this muscle
}

export interface MuscleGroupInfo {
  id: string;
  name: string;
  category: 'Upper Body' | 'Lower Body' | 'Core';
  description: string;
  primaryFunction: string;
  color: string;
  segments: string[]; // 3D model segments
  muscles: DetailedMuscle[];
}

export const MUSCLE_GROUPS_DATA: Record<string, MuscleGroupInfo> = {
  chest: {
    id: 'chest',
    name: 'Pectoralis Major & Minor',
    category: 'Upper Body',
    description: 'The chest muscles cover the anterior thoracic wall and are primary movers for pushing exercises.',
    primaryFunction: 'Adduction, internal rotation, and flexion of the humerus.',
    color: '#ef4444',
    segments: ['chest'],
    muscles: [
      {
        id: 'pectoralis-major-clavicular',
        name: 'Pectoralis Major (Clavicular Head)',
        latinName: 'Pectoralis major (pars clavicularis)',
        group: 'chest',
        function: 'Flexion and horizontal adduction of the arm; assists in internal rotation.',
        origin: ['Anterior surface of the medial half of the clavicle'],
        insertion: ['Crest of greater tubercle of the humerus (lateral lip of bicipital groove)'],
        innervation: 'Lateral pectoral nerve (C5, C6, C7)',
        bloodSupply: 'Pectoral branch of thoracoacromial trunk',
        antagonists: ['Posterior deltoid', 'Infraspinatus', 'Teres minor'],
        synergists: ['Anterior deltoid', 'Coracobrachialis', 'Biceps brachii (short head)'],
        primaryExercises: ['Incline Dumbbell Press', 'Incline Barbell Bench Press', 'Incline Cable Flyes', 'Low-to-High Cable Crossover'],
        secondaryExercises: ['Barbell Bench Press', 'Push-ups', 'Dips'],
        segments: ['chest'],
      },
      {
        id: 'pectoralis-major-sternocostal',
        name: 'Pectoralis Major (Sternocostal Head)',
        latinName: 'Pectoralis major (pars sternocostalis)',
        group: 'chest',
        function: 'Adduction and horizontal adduction of the arm, internal rotation; extension from flexed position.',
        origin: ['Anterior surface of the sternum', 'Superior six costal cartilages', 'Aponeurosis of external oblique'],
        insertion: ['Crest of greater tubercle of the humerus'],
        innervation: 'Medial and lateral pectoral nerves (C6, C7, C8, T1)',
        bloodSupply: 'Pectoral branch of thoracoacromial trunk, internal thoracic artery branches',
        antagonists: ['Latissimus dorsi', 'Posterior deltoid'],
        synergists: ['Anterior deltoid', 'Latissimus dorsi (for adduction)', 'Teres major'],
        primaryExercises: ['Barbell Bench Press', 'Dumbbell Bench Press', 'Dumbbell Flyes', 'Flat Cable Crossover', 'Push-ups'],
        secondaryExercises: ['Dips', 'Incline Press', 'Decline Press'],
        segments: ['chest'],
      },
      {
        id: 'pectoralis-minor',
        name: 'Pectoralis Minor',
        latinName: 'Pectoralis minor',
        group: 'chest',
        function: 'Stabilizes the scapula by drawing it inferiorly and anteriorly against the thoracic wall.',
        origin: ['3rd to 5th ribs near their costal cartilages'],
        insertion: ['Medial border and superior surface of the coracoid process of the scapula'],
        innervation: 'Medial pectoral nerve (C8, T1)',
        bloodSupply: 'Pectoral branch of thoracoacromial trunk',
        antagonists: ['Trapezius (middle/lower fibers)', 'Rhomboids'],
        synergists: ['Serratus anterior', 'Subclavius'],
        primaryExercises: ['Chest Dips', 'Decline Bench Press', 'Cable Crossover (High to Low)'],
        secondaryExercises: ['Push-ups', 'Bench Press'],
        segments: ['chest'],
      },
    ],
  },
  back: {
    id: 'back',
    name: 'Back & Lats',
    category: 'Upper Body',
    description: 'The back musculature consists of large pulling muscles including the latissimus dorsi, rhomboids, and lower traps.',
    primaryFunction: 'Extension, adduction, and internal rotation of the humerus; scapular retraction and depression.',
    color: '#06b6d4',
    segments: ['chest'], // shared chest segment represents upper torso
    muscles: [
      {
        id: 'latissimus-dorsi',
        name: 'Latissimus Dorsi',
        latinName: 'Latissimus dorsi',
        group: 'back',
        function: 'Extends, adducts, and internally rotates the arm; pulls the shoulder down and back.',
        origin: ['Spinous processes of T7-T12', 'Thoracolumbar fascia', 'Iliac crest', 'Inferior 3 or 4 ribs'],
        insertion: ['Floor of intertubercular groove of humerus'],
        innervation: 'Thoracodorsal nerve (C6, C7, C8)',
        bloodSupply: 'Thoracodorsal artery',
        antagonists: ['Deltoid', 'Pectoralis major (clavicular head)'],
        synergists: ['Teres major', 'Pectoralis major (sternocostal head)', 'Triceps brachii (long head)'],
        primaryExercises: ['Lat Pulldown', 'Pull-ups', 'Chin-ups', 'Barbell Rows', 'Dumbbell Rows', 'Straight-Arm Cable Pushdowns'],
        secondaryExercises: ['Deadlifts', 'Seated Cable Row', 'Face Pulls'],
        segments: ['chest'],
      },
      {
        id: 'rhomboids',
        name: 'Rhomboid Major & Minor',
        latinName: 'Musculi rhomboidei',
        group: 'back',
        function: 'Retracts and rotates the scapula to depress the glenoid cavity; fixes scapula to thoracic wall.',
        origin: ['Minor: Nuchal ligament and spinous processes of C7 and T1', 'Major: Spinous processes of T2-T5'],
        insertion: ['Medial border of scapula from level of spine to inferior angle'],
        innervation: 'Dorsal scapular nerve (C4, C5)',
        bloodSupply: 'Dorsal scapular artery or deep branch of transverse cervical artery',
        antagonists: ['Serratus anterior', 'Pectoralis minor'],
        synergists: ['Trapezius (middle fibers)', 'Levator scapulae'],
        primaryExercises: ['Seated Cable Row', 'Barbell Row', 'Face Pulls', 'Band Pull-Aparts', 'Reverse Dumbbell Flyes'],
        secondaryExercises: ['Lat Pulldown', 'Pull-ups', 'Deadlift'],
        segments: ['chest'],
      },
      {
        id: 'trapezius',
        name: 'Trapezius (All Divisions)',
        latinName: 'Musculus trapezius',
        group: 'back',
        function: 'Superior: elevates scapula. Middle: retracts scapula. Inferior: depresses scapula.',
        origin: ['External occipital protuberance', 'Nuchal ligament', 'Spinous processes of C7-T12'],
        insertion: ['Lateral third of clavicle', 'Acromion', 'Spine of scapula'],
        innervation: 'Spinal accessory nerve (CN XI, motor) and C3-C4 (proprioception)',
        bloodSupply: 'Transverse cervical artery',
        antagonists: ['Serratus anterior (for retraction)', 'Pectoralis minor (for elevation)'],
        synergists: ['Levator scapulae', 'Rhomboids'],
        primaryExercises: ['Barbell Shrugs', 'Dumbbell Shrugs', 'Face Pulls', 'Farmer\'s Walk', 'Prone Y-Raises'],
        secondaryExercises: ['Deadlifts', 'Overhead Press', 'Lateral Raises'],
        segments: ['chest', 'head'],
      },
    ],
  },
  shoulders: {
    id: 'shoulders',
    name: 'Deltoids & Rotator Cuff',
    category: 'Upper Body',
    description: 'The deltoid forms the rounded contour of the shoulder and is divided into three distinct parts.',
    primaryFunction: 'Abduction, flexion, and extension of the shoulder joint.',
    color: '#fbbf24',
    segments: ['deltL', 'deltR'],
    muscles: [
      {
        id: 'anterior-deltoid',
        name: 'Anterior (Front) Deltoid',
        latinName: 'Pars clavicularis deltoidei',
        group: 'shoulders',
        function: 'Flexion and internal rotation of the arm; horizontal adduction.',
        origin: ['Anterior border and superior surface of the lateral third of the clavicle'],
        insertion: ['Deltoid tuberosity of humerus'],
        innervation: 'Axillary nerve (C5, C6)',
        bloodSupply: 'Deltoid branch of thoracoacromial artery',
        antagonists: ['Posterior deltoid', 'Latissimus dorsi'],
        synergists: ['Pectoralis major (clavicular)', 'Coracobrachialis', 'Biceps brachii'],
        primaryExercises: ['Overhead Shoulder Press', 'Dumbbell Shoulder Press', 'Front Dumbbell Raises', 'Arnold Press'],
        secondaryExercises: ['Bench Press', 'Incline Press', 'Dips', 'Push-ups'],
        segments: ['deltL', 'deltR'],
      },
      {
        id: 'lateral-deltoid',
        name: 'Lateral (Side) Deltoid',
        latinName: 'Pars acromialis deltoidei',
        group: 'shoulders',
        function: 'Abduction of the arm past the initial 15 degrees (powered by supraspinatus).',
        origin: ['Lateral margin and superior surface of the acromion'],
        insertion: ['Deltoid tuberosity of humerus'],
        innervation: 'Axillary nerve (C5, C6)',
        bloodSupply: 'Posterior circumflex humeral artery',
        antagonists: ['Latissimus dorsi', 'Pectoralis major (sternocostal head)'],
        synergists: ['Supraspinatus', 'Trapezius', 'Serratus anterior'],
        primaryExercises: ['Dumbbell Lateral Raise', 'Cable Lateral Raise', 'Machine Lateral Raise', 'Upright Rows'],
        secondaryExercises: ['Overhead Press', 'Arnold Press', 'Clean and Press'],
        segments: ['deltL', 'deltR'],
      },
      {
        id: 'posterior-deltoid',
        name: 'Posterior (Rear) Deltoid',
        latinName: 'Pars spinalis deltoidei',
        group: 'shoulders',
        function: 'Extension, horizontal abduction, and external rotation of the arm.',
        origin: ['Inferior lip of the posterior border of the spine of the scapula'],
        insertion: ['Deltoid tuberosity of humerus'],
        innervation: 'Axillary nerve (C5, C6)',
        bloodSupply: 'Posterior circumflex humeral artery',
        antagonists: ['Pectoralis major', 'Anterior deltoid'],
        synergists: ['Infraspinatus', 'Teres minor', 'Latissimus dorsi'],
        primaryExercises: ['Face Pulls', 'Rear Delt Flyes', 'Reverse Pec Deck', 'Cable Face Pulls', 'Band Pull-Aparts'],
        secondaryExercises: ['Barbell Rows', 'Seated Cable Row', 'Deadlifts'],
        segments: ['deltL', 'deltR'],
      },
    ],
  },
  arms: {
    id: 'arms',
    name: 'Biceps & Triceps',
    category: 'Upper Body',
    description: 'The anterior and posterior compartments of the upper arm responsible for elbow flexion and extension.',
    primaryFunction: 'Flexion and extension of the elbow; forearm supination and pronation.',
    color: '#84cc16',
    segments: ['upperArmL', 'upperArmR', 'forearmL', 'forearmR'],
    muscles: [
      {
        id: 'biceps-brachii',
        name: 'Biceps Brachii',
        latinName: 'Biceps brachii',
        group: 'arms',
        function: 'Supinates forearm, flexes elbow, weak flexor of arm at shoulder joint.',
        origin: [
          'Short head: tip of coracoid process of scapula',
          'Long head: supraglenoid tubercle of scapula',
        ],
        insertion: ['Radial tuberosity and bicipital aponeurosis into deep fascia of forearm'],
        innervation: 'Musculocutaneous nerve (C5, C6, C7)',
        bloodSupply: 'Brachial artery branches',
        antagonists: ['Triceps brachii', 'Anconeus'],
        synergists: ['Brachialis', 'Brachioradialis'],
        primaryExercises: ['Barbell Curl', 'Dumbbell Biceps Curl', 'Incline Dumbbell Curl', 'Preacher Curl', 'Concentration Curl'],
        secondaryExercises: ['Pull-ups', 'Chin-ups', 'Lat Pulldown', 'Underhand Rows'],
        segments: ['upperArmL', 'upperArmR'],
      },
      {
        id: 'triceps-brachii',
        name: 'Triceps Brachii',
        latinName: 'Triceps brachii',
        group: 'arms',
        function: 'Chief extensor of the elbow; long head aids in extension and adduction of arm at shoulder joint.',
        origin: [
          'Long head: infraglenoid tubercle of scapula',
          'Lateral head: posterior surface of humerus superior to radial groove',
          'Medial head: posterior surface of humerus inferior to radial groove',
        ],
        insertion: ['Proximal end of olecranon process of ulna and fascia of forearm'],
        innervation: 'Radial nerve (C6, C7, C8)',
        bloodSupply: 'Deep brachial artery (profunda brachii)',
        antagonists: ['Biceps brachii', 'Brachialis', 'Brachioradialis'],
        synergists: ['Anconeus'],
        primaryExercises: ['Cable Triceps Pushdown', 'Skull Crushers', 'Overhead Triceps Extension', 'Close-Grip Bench Press', 'Dips'],
        secondaryExercises: ['Barbell Bench Press', 'Overhead Shoulder Press', 'Push-ups'],
        segments: ['upperArmL', 'upperArmR'],
      },
      {
        id: 'brachialis',
        name: 'Brachialis',
        latinName: 'Brachialis',
        group: 'arms',
        function: 'Primary flexor of the forearm in all positions (supinated, pronated, neutral). Pure elbow flexor.',
        origin: ['Distal half of anterior surface of humerus'],
        insertion: ['Coronoid process and tuberosity of ulna'],
        innervation: 'Musculocutaneous nerve (C5, C6); radial nerve minor contribution (C7)',
        bloodSupply: 'Recurrent radial artery, muscular branches of brachial artery',
        antagonists: ['Triceps brachii'],
        synergists: ['Biceps brachii', 'Brachioradialis'],
        primaryExercises: ['Hammer Curl', 'Reverse Barbell Curl', 'Cross-Body Hammer Curl'],
        secondaryExercises: ['Pull-ups', 'Rows'],
        segments: ['upperArmL', 'upperArmR'],
      },
      {
        id: 'forearm-flexors-extensors',
        name: 'Forearm Musculature',
        latinName: 'Musculi antebrachii',
        group: 'arms',
        function: 'Wrist flexion, extension, abduction, adduction, and finger control.',
        origin: ['Medial epicondyle (flexors)', 'Lateral epicondyle (extensors)'],
        insertion: ['Carpals, metacarpals, and phalanges'],
        innervation: 'Median, ulnar, and radial nerves',
        bloodSupply: 'Radial and ulnar arteries',
        antagonists: ['Antagonistic between flexor and extensor compartments'],
        synergists: ['Within each functional compartment'],
        primaryExercises: ['Wrist Curls', 'Reverse Wrist Curls', 'Farmer\'s Walk', 'Dead Hangs', 'Plate Pinches'],
        secondaryExercises: ['Deadlifts', 'Barbell Curls', 'Pull-ups', 'Rows'],
        segments: ['forearmL', 'forearmR'],
      },
    ],
  },
  legs: {
    id: 'legs',
    name: 'Quadriceps, Hamstrings & Glutes',
    category: 'Lower Body',
    description: 'The major power-producing muscles of the lower body supporting locomotion and compound movements.',
    primaryFunction: 'Hip extension, flexion, abduction; knee extension and flexion; ankle plantarflexion.',
    color: '#3b82f6',
    segments: ['thighL', 'thighR', 'shinL', 'shinR', 'pelvis'],
    muscles: [
      {
        id: 'quadriceps-femoris',
        name: 'Quadriceps Femoris',
        latinName: 'Quadriceps femoris (rectus femoris, vastus lateralis, vastus medialis, vastus intermedius)',
        group: 'legs',
        function: 'Extends knee; rectus femoris also flexes hip joint.',
        origin: [
          'Rectus femoris: Anterior inferior iliac spine and superior margin of acetabulum',
          'Vastus lateralis: Greater trochanter and lateral lip of linea aspera',
          'Vastus medialis: Intertrochanteric line and medial lip of linea aspera',
          'Vastus intermedius: Anterior and lateral surfaces of shaft of femur',
        ],
        insertion: ['Base of patella and via patellar ligament into tibial tuberosity'],
        innervation: 'Femoral nerve (L2, L3, L4)',
        bloodSupply: 'Femoral and lateral circumflex femoral arteries',
        antagonists: ['Hamstrings (biceps femoris, semitendinosus, semimembranosus)'],
        synergists: ['Tensor fasciae latae (for hip flexion)'],
        primaryExercises: ['Barbell Back Squat', 'Front Squat', 'Leg Press', 'Walking Lunges', 'Bulgarian Split Squat', 'Leg Extensions'],
        secondaryExercises: ['Deadlift', 'Clean', 'Snatch', 'Box Jumps'],
        segments: ['thighL', 'thighR'],
      },
      {
        id: 'hamstrings',
        name: 'Hamstrings Group',
        latinName: 'Biceps femoris, semitendinosus, semimembranosus',
        group: 'legs',
        function: 'Flexes knee, extends hip; rotates leg when knee is flexed.',
        origin: ['Ischial tuberosity (all); short head of biceps femoris from linea aspera of femur'],
        insertion: ['Head of fibula (biceps femoris)', 'Medial surface of superior part of tibia (semitendinosus, semimembranosus)'],
        innervation: 'Sciatic nerve: tibial division (L5, S1, S2); common fibular for biceps femoris short head',
        bloodSupply: 'Perforating branches of deep femoral (profunda femoris) artery',
        antagonists: ['Quadriceps femoris'],
        synergists: ['Gluteus maximus (for hip extension)', 'Gastrocnemius (for knee flexion)'],
        primaryExercises: ['Romanian Deadlift (RDL)', 'Hamstring Leg Curls', 'Stiff-Leg Deadlift', 'Nordic Hamstring Curl', 'Good Mornings'],
        secondaryExercises: ['Barbell Back Squat', 'Kettlebell Swings', 'Deadlift'],
        segments: ['thighL', 'thighR'],
      },
      {
        id: 'gluteus-maximus',
        name: 'Gluteus Maximus',
        latinName: 'Gluteus maximus',
        group: 'legs',
        function: 'Major extensor of thigh at hip; lateral rotator; assists in abduction and adduction.',
        origin: ['Posterior gluteal line of ilium', 'Dorsal surface of sacrum and coccyx', 'Sacrotuberous ligament'],
        insertion: ['Iliotibial tract and gluteal tuberosity of femur'],
        innervation: 'Inferior gluteal nerve (L5, S1, S2)',
        bloodSupply: 'Superior and inferior gluteal arteries',
        antagonists: ['Iliopsoas', 'Rectus femoris'],
        synergists: ['Hamstrings', 'Adductor magnus (posterior part)'],
        primaryExercises: ['Barbell Hip Thrust', 'Barbell Back Squat', 'Romanian Deadlift', 'Bulgarian Split Squat', 'Glute Bridges'],
        secondaryExercises: ['Walking Lunges', 'Leg Press', 'Deadlift', 'Step-ups'],
        segments: ['pelvis', 'thighL', 'thighR'],
      },
      {
        id: 'gastrocnemius-soleus',
        name: 'Calves (Gastrocnemius & Soleus)',
        latinName: 'Triceps surae',
        group: 'legs',
        function: 'Plantarflexion of foot at ankle joint; gastrocnemius also flexes leg at knee joint.',
        origin: [
          'Gastrocnemius: Lateral and medial condyles of femur',
          'Soleus: Posterior surface of head and proximal shaft of fibula, soleal line of tibia',
        ],
        insertion: ['Posterior surface of calcaneus via calcaneal (Achilles) tendon'],
        innervation: 'Tibial nerve (S1, S2)',
        bloodSupply: 'Posterior tibial, fibular, and sural arteries',
        antagonists: ['Tibialis anterior', 'Extensor digitorum longus'],
        synergists: ['Plantaris', 'Tibialis posterior', 'Flexor hallucis longus'],
        primaryExercises: ['Standing Calf Raise', 'Seated Calf Raise', 'Donkey Calf Raise', 'Jump Rope'],
        secondaryExercises: ['Barbell Back Squat', 'Walking Lunges', 'Running', 'Box Jumps'],
        segments: ['shinL', 'shinR'],
      },
    ],
  },
  core: {
    id: 'core',
    name: 'Abdominals & Core',
    category: 'Core',
    description: 'The anterior and lateral abdominal wall providing spinal stabilization, trunk flexion, and rotation.',
    primaryFunction: 'Flexion, lateral flexion, and rotation of the trunk; stabilizes lumbar spine and pelvis.',
    color: '#ec4899',
    segments: ['abdomen', 'pelvis'],
    muscles: [
      {
        id: 'rectus-abdominis',
        name: 'Rectus Abdominis ("6-pack")',
        latinName: 'Rectus abdominis',
        group: 'core',
        function: 'Flexes thoracic and lumbar spine; compresses abdominal viscera; stabilizes pelvis.',
        origin: ['Pubic crest and pubic symphysis'],
        insertion: ['Costal cartilages of 5th to 7th ribs and xiphoid process'],
        innervation: 'Thoracoabdominal nerves (anterior rami of T7-T11) and subcostal nerve (T12)',
        bloodSupply: 'Superior and inferior epigastric arteries',
        antagonists: ['Erector spinae', 'Quadratus lumborum'],
        synergists: ['External and internal obliques', 'Transverse abdominis'],
        primaryExercises: ['Hanging Leg Raise', 'Ab Wheel Rollout', 'Cable Crunch', 'Decline Sit-up', 'Plank'],
        secondaryExercises: ['Barbell Back Squat', 'Deadlift', 'Overhead Press'],
        segments: ['abdomen'],
      },
      {
        id: 'obliques',
        name: 'Internal & External Obliques',
        latinName: 'Musculi obliqui abdominis',
        group: 'core',
        function: 'Lateral flexion and rotation of the trunk; compression of abdominal contents.',
        origin: [
          'External: External surfaces of 5th-12th ribs',
          'Internal: Thoracolumbar fascia, anterior two-thirds of iliac crest, lateral half of inguinal ligament',
        ],
        insertion: [
          'External: Linea alba, pubic tubercle, anterior half of iliac crest',
          'Internal: Inferior borders of 10th-12th ribs, linea alba, pecten pubis',
        ],
        innervation: 'Thoracoabdominal nerves (T7-T11) and subcostal nerve (T12); internal gets L1 as well',
        bloodSupply: 'Lower intercostal arteries, subcostal artery, superior and inferior epigastric arteries',
        antagonists: ['Opposite obliques (for rotation)', 'Erector spinae'],
        synergists: ['Transversus abdominis', 'Rectus abdominis'],
        primaryExercises: ['Russian Twists', 'Woodchoppers (Cable)', 'Side Plank', 'Hanging Knee Twists', 'Bicycle Crunches'],
        secondaryExercises: ['Farmer\'s Walk', 'Suitcase Carry', 'Deadlift'],
        segments: ['abdomen'],
      },
      {
        id: 'transverse-abdominis',
        name: 'Transverse Abdominis (Deep Core)',
        latinName: 'Transversus abdominis',
        group: 'core',
        function: 'Compresses and supports abdominal viscera; increases intra-abdominal pressure for spinal stability.',
        origin: ['Internal surfaces of 7th-12th costal cartilages', 'Thoracolumbar fascia', 'Iliac crest', 'Lateral third of inguinal ligament'],
        insertion: ['Linea alba with aponeurosis of internal oblique, pubic crest, and pecten pubis'],
        innervation: 'Thoracoabdominal nerves (T7-T11), subcostal nerve (T12), iliohypogastric and ilioinguinal nerves (L1)',
        bloodSupply: 'Deep circumflex iliac and inferior epigastric arteries',
        antagonists: ['Diaphragm (in terms of pressure balance)'],
        synergists: ['Pelvic floor muscles', 'Multifidus', 'Diaphragm'],
        primaryExercises: ['Dead Bug', 'Bird Dog', 'Stomach Vacuum', 'Pallof Press', 'Plank'],
        secondaryExercises: ['Barbell Back Squat', 'Deadlift', 'Overhead Press'],
        segments: ['abdomen', 'pelvis'],
      },
    ],
  },
};

/**
 * Returns a list of all muscles flat-mapped.
 */
export function getAllMuscles(): DetailedMuscle[] {
  return Object.values(MUSCLE_GROUPS_DATA).flatMap((g) => g.muscles);
}

/**
 * Look up a muscle by ID.
 */
export function getMuscleById(id: string): DetailedMuscle | undefined {
  for (const group of Object.values(MUSCLE_GROUPS_DATA)) {
    const found = group.muscles.find((m) => m.id === id);
    if (found) return found;
  }
  return undefined;
}

/**
 * Maps a segment ID back to the muscles it contains.
 */
export function getMusclesForSegment(segmentId: string): DetailedMuscle[] {
  return getAllMuscles().filter((m) => m.segments.includes(segmentId));
}

/**
 * Maps an exercise name to primary and secondary muscles involved.
 */
export function getMusclesForExercise(exerciseName: string): {
  primary: DetailedMuscle[];
  secondary: DetailedMuscle[];
} {
  const norm = exerciseName.toLowerCase();
  const primary: DetailedMuscle[] = [];
  const secondary: DetailedMuscle[] = [];

  for (const muscle of getAllMuscles()) {
    if (muscle.primaryExercises.some((e) => norm.includes(e.toLowerCase()) || e.toLowerCase().includes(norm))) {
      primary.push(muscle);
    } else if (muscle.secondaryExercises.some((e) => norm.includes(e.toLowerCase()) || e.toLowerCase().includes(norm))) {
      secondary.push(muscle);
    }
  }

  return { primary, secondary };
}
