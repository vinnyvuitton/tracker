(function () {
  "use strict";
  var Domain = globalThis.WorkoutDomain;

  var API_BASE = "https://vinny-workout-api.vinny-olsauskas.workers.dev";
  var STORAGE_KEY = "vinny_workout_2_data";
  var TOKEN_KEY = "vinny_workout_2_access";
  var DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var TODAY = chicagoToday();
  var localMode = location.hostname === "localhost" || location.hostname === "127.0.0.1" || location.protocol === "file:";
  if (localMode && new URLSearchParams(location.search).get("preview") === "connected") { API_BASE = location.origin + "/api"; localMode = false; }
  var NOTIFICATION_DEVICE_KEY = "vinny_workout_2_notification_device";
  var PLATES = [2.5, 3.5, 4.5, 6.5];
  var DUMBBELL_HANDLE_WEIGHT = 1;
  var LOAD_OPTIONS = buildLoadOptions();
  var MEAL_CATEGORIES = ["breakfast", "lunch", "dinner", "snack"];
  var DEFAULT_PROTEIN_TARGETS = { protein: 150, proteinMin: 140, proteinMax: 160 };
  var NUTRITION_FIELDS = ["calories", "protein", "carbs", "fat", "fiber", "saturatedFat", "addedSugar", "sodium"];
  var PROGRESS_RANGES = [7, 14, 21, 30, 90, "all"];
  var WEEK_TWO_START = "2026-09-20";
  var WEEK_THREE_START = "2026-09-27";
  var WEEK_FOUR_START = "2026-10-04";
  var WEEK_FIVE_START = "2026-10-11";
  var WEEK_SIX_START = "2026-10-18";
  var FIRST_WEEKLY_WEIGH_IN = "2026-11-18";
  var SHORT_CARDIO_TRIAL_DATE = "2026-10-24";
  var EFFORT_OPTIONS = [
    { value: "much-too-easy", label: "Much too easy" },
    { value: "slightly-easy", label: "Slightly easy" },
    { value: "right", label: "Just right" },
    { value: "slightly-hard", label: "Slightly hard" },
    { value: "too-hard", label: "Too hard" }
  ];
  var lockedScrollY = 0;
  var dialogTouchY = 0;

  var PLAN = {
    Sun: {
      title: "Recovery Day",
      subtitle: "Easy movement that helps Monday feel better",
      type: "Recovery",
      sections: [{ label: "Restore", exercises: [
        ex("Easy Walk", "20 to 40 minutes", "Comfortable pace. You should finish feeling better than when you started."),
        ex("Cat-Cow", "6 slow reps", "Move gently between rounding and extending your upper back."),
        ex("Thread the Needle", "5 reps each side", "Rotate through your upper back without forcing the shoulder."),
        ex("Half-Kneeling Hip Flexor Stretch", "30 seconds each side", "Squeeze the back-leg glute and keep your ribs stacked."),
        ex("90/90 Hip Switch", "8 controlled reps", "Rotate both knees side to side without rushing."),
        ex("Ankle Rock", "10 reps each side", "Drive the knee forward while keeping the heel down."),
        ex("Wall Slide", "8 controlled reps", "Keep ribs down and slide your arms only as high as comfortable.")
      ] }]
    },
    Mon: {
      title: "Upper A",
      subtitle: "Chest, back, shoulders, and arms",
      type: "Strength",
      sections: [
        { label: "Main Work", exercises: [
          ex("Dumbbell Flat Bench Press", "3 sets of 8 to 12", "Keep your feet planted and stop each set with about 3 good reps left.", load(15, 2)),
          ex("One Arm Dumbbell Row", "3 sets of 10 to 15 each side", "Brace on the bench and pull your elbow toward your hip.", load(19, 1)),
          ex("Seated Dumbbell Shoulder Press", "3 sets of 8 to 12", "Keep your ribs down and avoid leaning back.", load(10, 2))
        ] },
        { label: "Build", exercises: [
          ex("Dumbbell Lateral Raise", "2 sets of 12 to 20", "Use a light load and raise with control.", load(6, 2)),
          ex("Overhead Dumbbell Triceps Extension", "2 sets of 10 to 15", "Keep your elbows pointed forward and move slowly.", load(15, 1)),
          ex("Alternating Dumbbell Curl", "2 sets of 10 to 15 each side", "Keep your elbows still and avoid swinging.", load(10, 2))
        ] }
      ]
    },
    Tue: {
      title: "Lower A + Core",
      subtitle: "Quads, hamstrings, glutes, and trunk",
      type: "Strength",
      sections: [
        { label: "Lower Body", exercises: [
          ex("Goblet Squat", "3 sets of 10 to 15", "Hold one dumbbell at your chest and sit down between your hips.", load(21, 1)),
          ex("Dumbbell Romanian Deadlift", "3 sets of 8 to 12", "Push your hips back while keeping a long neutral spine.", load(19, 2)),
          ex("Dumbbell Reverse Lunge", "2 sets of 8 to 12 each side", "Step back far enough to keep your front foot planted.", load(10, 2)),
          ex("Standing Calf Raise", "3 sets of 12 to 20", "Pause at the top and lower through a full range.", load(15, 2))
        ] },
        { label: "Core", exercises: [
          ex("Dead Bug", "3 sets of 8 to 12 each side", "Keep your lower back gently pressed into the mat."),
          ex("Forearm Plank", "3 sets of 20 to 45 seconds", "Brace your abs and glutes without holding your breath.")
        ] }
      ]
    },
    Wed: {
      title: "Cardio 1",
      subtitle: "60 minutes guided work · 5-minute automatic cooldown",
      type: "Cardio",
      cardioSegments: cardioOne(),
      sections: [{ label: "Treadmill", exercises: [ex("60-Minute Guided Walk", "60 minutes guided + 5-minute automatic cooldown", "Use the dashboard countdown to start the treadmill on GO, then follow every five-minute alert through the cooldown.")] }]
    },
    Thu: {
      title: "Upper B",
      subtitle: "Upper chest, back, rear shoulders, and arms",
      type: "Strength",
      sections: [
        { label: "Main Work", exercises: [
          ex("Incline Dumbbell Bench Press", "3 sets of 8 to 12", "Set the bench to a modest incline and keep your shoulder blades set.", load(13, 2)),
          ex("Chest Supported Dumbbell Row", "3 sets of 10 to 15", "Keep your chest on the bench and squeeze your shoulder blades.", load(17, 2)),
          ex("Push Up", "2 sets of 6 to 12 clean reps", "Stop each set when you believe you could still do 2 more good reps. If you cannot reach 6 on the floor, put your hands on the bench. If 12 feels easy, record that so we can progress it.", bodyweight("Floor push-up"))
        ] },
        { label: "Build", exercises: [
          ex("Incline Rear Delt Raise", "2 sets of 12 to 20", "Use a light load and move from the shoulders.", load(6, 2)),
          ex("Dumbbell Hammer Curl", "2 sets of 10 to 15", "Keep palms facing in and elbows close to your sides.", load(10, 2)),
          ex("Lying Dumbbell Triceps Extension", "2 sets of 10 to 15", "Move at the elbows and lower the weights with control.", load(10, 2))
        ] }
      ]
    },
    Fri: {
      title: "Lower B + Core",
      subtitle: "Single leg strength, glutes, and trunk",
      type: "Strength",
      sections: [
        { label: "Lower Body", exercises: [
          ex("Bulgarian Split Squat", "3 sets of 8 to 12 each side", "Use one hand on the bench for balance. Keep the current load until every rep feels stable.", load(10, 2)),
          ex("Dumbbell Hip Thrust", "3 sets of 10 to 15", "Pause and squeeze your glutes at the top.", load(21, 1)),
          ex("Dumbbell Sumo Squat", "3 sets of 10 to 15", "Use a wide stance and keep your knees tracking over your toes.", load(21, 1)),
          ex("Supported Kickstand Romanian Deadlift", "2 sets of 8 to 12 each side", "Use the bench for support, keep the back toes down as a kickstand, and make balance automatic.", load(10, 1)),
          ex("Standing Calf Raise", "3 sets of 12 to 20", "Pause at the top and lower slowly.", load(15, 2))
        ] },
        { label: "Core", exercises: [
          ex("Reverse Crunch", "3 sets of 10 to 15", "Curl your pelvis up without swinging your legs."),
          ex("Side Plank", "2 sets of 20 to 40 seconds each side", "Keep your body in a straight line and breathe steadily.")
        ] }
      ]
    },
    Sat: {
      title: "Cardio 2",
      subtitle: "60 minutes steady work · 5-minute automatic cooldown",
      type: "Cardio",
      cardioSegments: cardioTwo(),
      expressSegments: cardioTwoExpress(),
      sections: [{ label: "Treadmill", exercises: [ex("60-Minute Steady Walk", "Full 65 minutes or 35-minute express option including cooldown", "Target 5–6/10 effort. Start the treadmill on GO, then follow every five-minute alert through the cooldown.")] }]
    }
  };

  var SPECIAL_DAYS = {
    "2026-09-07": {
      title: "Baseline Day",
      subtitle: "No formal workout required today",
      type: "Preparation",
      sections: [{ label: "Set the starting point", exercises: [
        ex("Morning Weight", "Record 150.6 lb", "Your starting weight is already saved."),
        ex("Baseline Photos", "Front, side, and back if desired", "Keep these private and use the same setup for future comparisons."),
        ex("Easy Walk", "Optional 10 to 20 minutes", "Only if you feel like moving. This is not a test.")
      ] }]
    },
    "2026-09-08": {
      title: "Equipment Setup",
      subtitle: "Learn the FEIERDUN weights and bench before training",
      type: "Preparation",
      sections: [{ label: "Safety and practice", exercises: [
        ex("Assemble Both Dumbbells", "Practice adding and removing plates", "Load both sides evenly and tighten every collar firmly."),
        ex("Check the Bench", "Test every angle and locking pin", "The bench should not shift or wobble before you put weight over it."),
        ex("Practice Light Reps", "Optional 5 reps of a press, row, squat, and hinge", "Use very light weight. Stop if anything feels unstable or painful.")
      ] }]
    },
    "2026-09-09": {
      title: "Recovery Day",
      subtitle: "Let your stomach settle—training starts Thursday",
      type: "Recovery",
      sections: [{ label: "Today", exercises: [
        ex("Rest and Recover", "No formal workout today", "Sip fluids, eat as tolerated, and do not try to make up the treadmill session tonight. Resume with Thursday's weights only if you feel back to normal.")
      ] }]
    }
  };

  var state = {
    foodGuide: null,
    foodGuideObjectUrl: "",
    foodGuideOpening: false,
    coaching: null,
    view: "today",
    workoutFocus: false,
    openStrengthExercise: undefined,
    openMealDiaryDate: null,
    openDailyWeightDate: null,
    openDailyPhotosDate: null,
    selectedDate: TODAY,
    data: defaultData(),
    version: 0,
    sync: "Loading",
    saveTimer: null,
    saveInFlight: false,
    saveDirty: false,
    savePromise: null,
    pendingPhotoSide: null,
    photoUrls: new Map(),
    photoRequests: new Map(),
    revealedPhoto: null,
    mealEstimate: null,
    activePendingMealId: null,
    adjustingFavoriteId: null,
    adjustingFavoriteQuantity: 1,
    mealReviewQuantity: null,
    mealSheetView: "favorites",
    mealSheetTab: "favorites",
    mealTimeIsNow: true,
    selectedFavoriteId: null,
    favoritesOpen: false,
    favoriteManagerOpen: false,
    editingMeal: null,
    progressRange: 21,
    progressMetric: "weight",
    progressExercise: "dumbbell-flat-bench-press",
    checkinWeekStart: null,
    cardioMode: "full",
    pendingRetryStarted: false,
    pendingRetryTimer: null,
    serviceWorker: null,
    notificationEnabled: false,
    exerciseTimer: null,
    timerWakeLock: null,
    cardioPollTimer: null,
    cardioCountdown: null,
    cardioCountdownTimer: null,
    cardioCountdownHideTimer: null,
    mealPhotoPreviewUrl: "",
    toastTimer: null
  };

  if (!localMode && API_BASE.indexOf("/api") >= 0 && new URLSearchParams(location.search).get("date") && /^\d{4}-\d{2}-\d{2}$/.test(new URLSearchParams(location.search).get("date"))) state.selectedDate = new URLSearchParams(location.search).get("date");

  var entryTimingTracker = WorkoutEntryTiming.createTracker(state.data);

  function ex(name, prescription, tip, equipment) {
    return { name: name, prescription: prescription, tip: tip, equipment: equipment || null };
  }

  function load(start, dumbbells) { return { type: "dumbbell", start: start, dumbbells: dumbbells }; }
  function bodyweight(start) { return { type: "bodyweight", start: start }; }

  function cardioOne() {
    return [
      cardio(0, 5, 2.5, 0, "Easy warmup"),
      cardio(5, 10, 2.8, 1.5, "Settle into a brisk walk"),
      cardio(10, 15, 3.0, 3, "Build into steady work—stay tall and avoid holding the rails"),
      cardio(15, 20, 3.0, 3, "Hold these settings for five more minutes"),
      cardio(20, 25, 3.1, 4, "Target 6–7/10 effort. If too easy, use incline 5; if too hard, use incline 3"),
      cardio(25, 30, 3.1, 4, "Hold these settings and keep your hands off the rails"),
      cardio(30, 35, 3.1, 5, "Strong, controlled work—short sentences should still be possible"),
      cardio(35, 40, 3.1, 5, "Hold these settings for five more minutes"),
      cardio(40, 45, 3.0, 3.5, "Target 6–7/10. If too easy, use incline 4.5; if too hard, use incline 2.5"),
      cardio(45, 50, 3.0, 3.5, "Hold these settings and stay tall"),
      cardio(50, 55, 2.7, 1, "Ease down while maintaining a purposeful walk"),
      cardio(55, 60, 2.4, 0, "Finish the programmed walk under control"),
      automaticCooldown(60, 65)
    ];
  }

  function cardioTwo() {
    return [
      cardio(0, 5, 2.5, 0, "Easy warmup"),
      cardio(5, 10, 3.0, 2, "Settle into a smooth brisk walk"),
      cardio(10, 15, 3.0, 2, "Hold these settings for five more minutes"),
      cardio(15, 20, 3.1, 3, "Stay tall and keep your hands off the rails"),
      cardio(20, 25, 3.1, 3, "Hold these settings for five more minutes"),
      cardio(25, 30, 3.2, 4, "Target 5–6/10. If still below 5/10, add one incline level"),
      cardio(30, 35, 3.2, 4, "Hold these settings and keep your stride smooth"),
      cardio(35, 40, 3.1, 3, "Strong but sustainable"),
      cardio(40, 45, 3.1, 3, "Hold these settings for five more minutes"),
      cardio(45, 50, 3.0, 2, "Ease back while keeping a purposeful pace"),
      cardio(50, 55, 3.0, 2, "Hold these settings and stay tall"),
      cardio(55, 60, 2.5, 0, "Finish the programmed walk under control"),
      automaticCooldown(60, 65)
    ];
  }

  function cardioTwoExpress() {
    return [
      cardio(0, 5, 2.5, 0, "Easy warmup"), cardio(5, 10, 3.0, 2, "Smooth brisk walk"),
      cardio(10, 15, 3.1, 3, "Stay tall and keep your hands off the rails"),
      cardio(15, 20, 3.1, 3, "Hold these settings for five more minutes"),
      cardio(20, 25, 3.2, 4, "Target 5–6/10 effort"),
      cardio(25, 30, 2.5, 0, "Finish the express walk under control"),
      automaticCooldown(30, 35)
    ];
  }

  function cardioOneProgressed() {
    return [
      cardio(0, 5, 2.5, 0, "Easy warmup"),
      cardio(5, 10, 2.8, 1.5, "Settle into a brisk walk"),
      cardio(10, 15, 3.0, 3, "Build into steady work—stay tall and avoid holding the rails"),
      cardio(15, 20, 3.0, 3, "Hold these settings for five more minutes"),
      cardio(20, 25, 3.1, 5, "Target 5–6/10 effort. Reduce one incline level if form changes"),
      cardio(25, 30, 3.1, 5, "Hold these settings and keep your hands off the rails"),
      cardio(30, 35, 3.1, 6, "Strong, controlled work—short sentences should still be possible"),
      cardio(35, 40, 3.1, 6, "Hold these settings for five more minutes"),
      cardio(40, 45, 3.0, 4.5, "Stay tall and keep the effort controlled"),
      cardio(45, 50, 3.0, 4.5, "Hold these settings for five more minutes"),
      cardio(50, 55, 3.0, 3, "Purposeful work—do not begin cooling down yet"),
      cardio(55, 60, 2.9, 2, "Finish the programmed work under control"),
      automaticCooldown(60, 65)
    ];
  }

  function cardioTwoProgressed() {
    return [
      cardio(0, 5, 2.5, 0, "Easy warmup"),
      cardio(5, 10, 3.0, 2, "Settle into a smooth brisk walk"),
      cardio(10, 15, 3.0, 2, "Hold these settings for five more minutes"),
      cardio(15, 20, 3.1, 4, "Target 5–6/10 and keep your hands off the rails"),
      cardio(20, 25, 3.1, 4, "Hold these settings for five more minutes"),
      cardio(25, 30, 3.2, 5, "Strong but sustainable"),
      cardio(30, 35, 3.2, 5, "Hold these settings and keep your stride smooth"),
      cardio(35, 40, 3.1, 4, "Keep the effort steady and controlled"),
      cardio(40, 45, 3.1, 4, "Hold these settings for five more minutes"),
      cardio(45, 50, 3.0, 3, "Purposeful pace—do not begin cooling down yet"),
      cardio(50, 55, 3.0, 3, "Hold these settings for five more minutes"),
      cardio(55, 60, 3.0, 2, "Finish the programmed work under control"),
      automaticCooldown(60, 65)
    ];
  }

  function lowerBProgressed() {
    return {
      title: "Lower B + Core",
      subtitle: "Stable lower-body strength, glutes, and trunk",
      type: "Strength",
      sections: [
        { label: "Lower Body", exercises: [
          ex("Bulgarian Split Squat", "2 sets of 8 to 10 each side", "Hold one dumbbell in the free hand and keep the other hand firmly on the bench. Use bodyweight if you cannot stay stable.", load(10, 1)),
          ex("Dumbbell Hip Thrust", "3 sets of 10 to 15", "Pause and squeeze your glutes at the top.", load(21, 1)),
          ex("Dumbbell Sumo Squat", "2 sets of 10 to 15", "Use a wide stance and keep your knees tracking over your toes.", load(21, 1)),
          ex("Standing Calf Raise", "3 sets of 12 to 20", "Pause at the top and lower for three controlled seconds.", load(15, 2))
        ] },
        { label: "Core", exercises: [
          ex("Reverse Crunch", "3 sets of 10 to 15", "Curl your pelvis up without swinging your legs."),
          ex("Side Plank", "2 sets of 20 to 40 seconds each side", "Keep your body in a straight line and breathe steadily.")
        ] }
      ]
    };
  }

  function weekThreeStrengthPlan(key) {
    if (key === "Mon") return progressedStrengthPlan(upperAProgressed(), {
      "Dumbbell Flat Bench Press": { prescription: "3 sets of 8 to 10", weeklyLoad: 21, tip: "Try 21 lb per dumbbell. Keep your feet planted and finish with about two good reps left." },
      "One Arm Dumbbell Row": { prescription: "3 sets of 10 to 12 each side", weeklyLoad: 21, tip: "Try 21 lb. Brace on the bench and pull your elbow toward your hip." },
      "Seated Dumbbell Shoulder Press": { weeklyLoad: 15 },
      "Dumbbell Lateral Raise": { weeklyLoad: 10 },
      "Overhead Dumbbell Triceps Extension": { prescription: "3 sets of 10 to 15", weeklyLoad: 15, tip: "Stay at 15 lb. Stop before your elbows or back shift to finish a rep." },
      "Alternating Dumbbell Curl": { weeklyLoad: 13 }
    });
    if (key === "Tue") return progressedStrengthPlan(lowerAProgressed(), {
      "Goblet Squat": { prescription: "3 sets of 13 to 15", weeklyLoad: 17, tip: "Stay at 17 lb and work toward three clean sets of 15 before increasing." },
      "Dumbbell Romanian Deadlift": { prescription: "3 sets of 8 to 10", weeklyLoad: 19, tip: "Try 19 lb per dumbbell. Push your hips back while keeping a long neutral spine." },
      "Dumbbell Reverse Lunge": { prescription: "2 sets of 8 to 10 each side", weeklyLoad: 10, equipment: load(10, 1), tip: "Hold one 10 lb dumbbell and use the bench with your free hand. Step back only as far as you can stay balanced." },
      "Standing Calf Raise": { prescription: "3 sets of 12 to 15", weeklyLoad: 17, tip: "Try 17 lb per dumbbell. Pause at the top and lower slowly." }
    });
    if (key === "Thu") return progressedStrengthPlan(upperBProgressed(), {
      "Incline Dumbbell Bench Press": { weeklyLoad: 23, tip: "Stay at 23 lb per dumbbell. Use a modest incline and lower each rep with control." },
      "Chest Supported Dumbbell Row": { prescription: "3 sets of 10 to 12", weeklyLoad: 19, tip: "Try 19 lb per dumbbell. Keep your chest supported throughout." },
      "Push Up": { prescription: "3 sets of 8 to 12 clean reps", tip: "Lower for about two seconds and keep your body in one line. Stop with two good reps left." },
      "Incline Rear Delt Raise": { prescription: "2 sets of 18 to 20", weeklyLoad: 6, tip: "Stay at 6 lb and move slowly without swinging." },
      "Dumbbell Hammer Curl": { prescription: "3 sets of 10 to 12", weeklyLoad: 14, tip: "Try 14 lb per dumbbell for three clean sets. Keep your elbows still." },
      "Lying Dumbbell Triceps Extension": { weeklyLoad: 13 }
    });
    if (key === "Fri") return progressedStrengthPlan(lowerBProgressed(), {
      "Bulgarian Split Squat": { prescription: "2 sets of 10 each side", weeklyLoad: 10, tip: "Keep one 10 lb dumbbell and one hand on the bench. Build balance before load." },
      "Dumbbell Hip Thrust": { weeklyLoad: 21, tip: "Stay at 21 lb. Pad the hip crease, hold the dumbbell with both hands, and use a stable bench. If it rocks, do a floor glute bridge instead." },
      "Dumbbell Sumo Squat": { prescription: "2 sets of 10 to 15", weeklyLoad: 22, tip: "Try 22 lb on one dumbbell. Keep knees tracking over toes." },
      "Standing Calf Raise": { prescription: "3 sets of 12 to 15", weeklyLoad: 19, tip: "Try 19 lb per dumbbell. Pause at the top and lower slowly." }
    });
    return null;
  }

  function weekThreeCardio(segments, firstWorkMinute, lastWorkMinute, target) {
    return segments.map(function (segment) {
      if (segment.automatic || segment.start < firstWorkMinute || segment.end > lastWorkMinute) return segment;
      return Object.assign({}, segment, { incline: segment.incline + 1, cue: "Aim for " + target + "/10 effort. Keep your stride smooth and hands off the rails; reduce incline if your form changes." });
    });
  }

  function weekFourStrengthPlan(key) {
    if (key === "Mon") return progressedStrengthPlan(weekThreeStrengthPlan(key), {
      "Dumbbell Flat Bench Press": { prescription: "3 sets of 8 to 12", weeklyLoad: 22, tip: "Keep your feet planted, lower with control, and finish with about two good reps left.", coachingNote: "Move up one available step; last week's 21 lb sets felt easy. Keep all reps clean." },
      "One Arm Dumbbell Row": { prescription: "3 sets of 10 to 12 each side", weeklyLoad: 22, tip: "Brace on the bench and pull your elbow toward your hip without twisting.", coachingNote: "Move up one step after an easy 21 lb week. Brace on the bench; pull the elbow toward your hip." },
      "Seated Dumbbell Shoulder Press": { prescription: "3 sets of 12", weeklyLoad: 15, coachingNote: "Keep 15 lb and 12 reps. Last week felt just right; avoid leaning back to finish." },
      "Dumbbell Lateral Raise": { prescription: "3 sets of 20", weeklyLoad: 10, coachingNote: "Keep 10 lb and three sets of 20. The late reps were already challenging; control each raise." },
      "Overhead Dumbbell Triceps Extension": { prescription: "3 sets of 12 to 15", weeklyLoad: 17, tip: "Keep your elbows pointed forward and your back still as you extend.", coachingNote: "Try the next small step after clean 15 lb sets. Keep elbows steady; use 15 if form slips." },
      "Alternating Dumbbell Curl": { prescription: "3 sets of 10 to 15 each side", weeklyLoad: 14, coachingNote: "Move up one step after easy 13 lb reps. Make three sets count instead of adding a fourth." }
    });
    if (key === "Tue") return progressedStrengthPlan(weekThreeStrengthPlan(key), {
      "Goblet Squat": { prescription: "3 sets of 12 to 15", weeklyLoad: 19, tip: "Hold one dumbbell close to your chest and sit down between your hips.", coachingNote: "Try the next load after three smooth sets of 15. Keep the dumbbell close to your chest." },
      "Dumbbell Romanian Deadlift": { prescription: "3 sets of 10 to 12", weeklyLoad: 21, tip: "Push your hips back while keeping a long neutral spine.", coachingNote: "Increase one step; the 19 lb sets were slightly easy. Hinge back without rounding." },
      "Dumbbell Reverse Lunge": { prescription: "2 sets of 10 to 12 each side", weeklyLoad: 13, equipment: load(13, 1), tip: "Hold one dumbbell and use the bench with your free hand. Step back only as far as you can stay balanced.", coachingNote: "Use one 13 lb dumbbell for a modest increase from 10. Keep bench support and control each step." },
      "Standing Calf Raise": { prescription: "3 sets of 12 to 15 each leg", weeklyLoad: 17, equipment: load(17, 1), tip: "Do single-leg raises with one hand on the bench. Hold one dumbbell only if balance and range stay solid.", coachingNote: "Switch to single-leg work because two-leg raises at 17 lb each were too easy. Use the bench for balance." },
      "Dead Bug": { prescription: "3 sets of 12 each side", tip: "Extend slowly for about three seconds, exhale fully, and keep your lower back gently pressed into the mat.", coachingNote: "Keep the movement. A three-second extension and full exhale should make your core work harder." },
      "Forearm Plank": { prescription: "3 sets of 50 seconds", coachingNote: "Add five seconds per set after last week's steady 45s. Keep abs and glutes braced." }
    });
    if (key === "Thu") return progressedStrengthPlan(weekThreeStrengthPlan(key), {
      "Incline Dumbbell Bench Press": { prescription: "3 sets of 10 to 12", weeklyLoad: 26, tip: "Use a modest incline, keep shoulder blades set, and lower each rep with control.", coachingNote: "Try the next available load after smooth 23 lb sets. Keep the incline modest and reps controlled." },
      "Chest Supported Dumbbell Row": { prescription: "3 sets of 10 to 12", weeklyLoad: 21, tip: "Keep your chest on the bench and pull without jerking your torso.", coachingNote: "Move up one step; 19 lb felt easy. Keep your chest against the bench." },
      "Push Up": { prescription: "3 sets of 15 clean reps", coachingNote: "Build from three sets of 12 to three sets of 15. Keep your body straight; we'll change the variation when 15s feel easy." },
      "Incline Rear Delt Raise": { prescription: "2 sets of 15 to 20", weeklyLoad: 8, tip: "Use the shoulders, not momentum; stop if you have to swing.", coachingNote: "Try one small load increase after easy 6 lb sets. No swinging; return to 6 if the motion changes." },
      "Dumbbell Hammer Curl": { prescription: "3 sets of 10 to 12", weeklyLoad: 17, tip: "Keep palms facing in and elbows still. Use a lighter load if you need to swing.", coachingNote: "Move up one step from the 15 lb you logged easily. Keep three strict sets instead of a fourth." },
      "Lying Dumbbell Triceps Extension": { prescription: "3 sets of 12", weeklyLoad: 14, tip: "Move at the elbows and lower the weights with control.", coachingNote: "Keep the 14 lb and 12 reps you logged. The third set reached the right challenge." }
    });
    if (key === "Fri") return progressedStrengthPlan(weekThreeStrengthPlan(key), {
      "Bulgarian Split Squat": { prescription: "3 sets of 10 each side", weeklyLoad: 10, coachingNote: "Add a third set now that two sets went well. Keep one hand on the bench and the 10 lb load stable." },
      "Dumbbell Hip Thrust": { prescription: "3 sets of 15", weeklyLoad: 21, tip: "Place the wheel-style dumbbell crosswise over the hip crease with a folded towel or hip pad underneath. Hold it steady with both hands throughout every rep. If it still slides, use a floor glute bridge instead.", coachingNote: "Keep 21 lb until the dumbbell stays put. Pad the hip crease, set it crosswise, and stabilize it with both hands." },
      "Dumbbell Sumo Squat": { prescription: "3 sets of 12 to 15", weeklyLoad: 23, tip: "Use a wide stance and keep your knees tracking over your toes.", coachingNote: "Move up one step after three comfortable 22 lb sets. Keep the third set; don't add a fourth." },
      "Standing Calf Raise": { prescription: "3 sets of 12 to 15 each leg", weeklyLoad: 19, equipment: load(19, 1), tip: "Do single-leg raises with one hand on the bench. Hold one dumbbell only if balance and range stay solid.", coachingNote: "Use the harder single-leg version; bilateral 19 lb each was only moderately challenging. Pause at the top." },
      "Reverse Crunch": { prescription: "3 sets of 15", tip: "Curl your pelvis upward, then lower slowly without swinging your legs.", coachingNote: "Keep 15 reps. Make the pelvis curl and slow lowering do the work, rather than adding reps." },
      "Side Plank": { prescription: "2 sets of 45 seconds each side", coachingNote: "Add five seconds per side after last week's 40s. Keep hips stacked and breathe." }
    });
    return null;
  }

  function weekFourCardio(segments, firstWorkMinute, lastWorkMinute) {
    return segments.map(function (segment) {
      if (segment.automatic || segment.start < firstWorkMinute || segment.end > lastWorkMinute) return segment;
      return Object.assign({}, segment, { incline: segment.incline + 1, cue: "Aim for 5.5–6/10 effort. Keep the same speed, stand tall, and lower incline if form changes." });
    });
  }

  function weekFiveStrengthPlan(key) {
    var plan = weekFourStrengthPlan(key);
    if (!plan) return null;
    var updates = {
      Mon: {
        "Dumbbell Flat Bench Press": { weeklyLoad: 23, coachingNote: "Try 23 lb each after three easy sets of 12 at 22. Aim for 8–12 clean reps with about two good reps left; lower under control." },
        "One Arm Dumbbell Row": { weeklyLoad: 23, coachingNote: "Try 23 lb after easy 22 lb sets. Aim for 10–12 each side; brace on the bench and avoid rotating your torso." },
        "Seated Dumbbell Shoulder Press": { prescription: "3 sets of 8 to 10", weeklyLoad: 17, coachingNote: "Try 17 lb each, the next available setup, after three slightly easy sets of 12 at 15. Start at 8 reps; use 15 if you lean back or lose control." },
        "Dumbbell Lateral Raise": { coachingNote: "Hold 10 lb each and three sets of 20. Last week reached the right challenge; keep shoulders down and avoid swinging." },
        "Overhead Dumbbell Triceps Extension": { coachingNote: "Hold one 17 lb dumbbell for 12–15 reps. Last week felt right; keep ribs down and elbows steady." },
        "Alternating Dumbbell Curl": { prescription: "3 sets of 12 to 15 each side", coachingNote: "Hold 14 lb each for three strict sets of 12–15. Last week felt right. A fourth set is optional if you recover well; keep the same load." }
      },
      Tue: {
        "Goblet Squat": { weeklyLoad: 21, coachingNote: "Try one 21 lb dumbbell after three straightforward sets of 15 at 19. Aim for 12–15; keep the weight close and knees tracking over toes." },
        "Dumbbell Romanian Deadlift": { coachingNote: "Hold 21 lb each. The first two sets last week used the wrong movement, so earn a clean session before increasing: hips back, soft knees, weights close, neutral spine." },
        "Dumbbell Reverse Lunge": { prescription: "2 sets of 8 to 12 each side", weeklyLoad: 8, equipment: load(8, 2), tip: "Hold two 8 lb dumbbells (16 lb total). Take a controlled step back and keep the front foot planted. If balance changes, use one 13 lb dumbbell with bench support.", coachingNote: "Try two 8s: 16 lb total versus last week's one 13. This is a modest total-load increase. Start at 8 each side; return to one 13 with support if needed." },
        "Standing Calf Raise": { weeklyLoad: 19, equipment: load(19, 1), coachingNote: "Try one 19 lb dumbbell for single-leg raises after Tuesday's 17 felt easy. Friday's 19 felt right. Use bench support, pause at the top, and lower fully." },
        "Dead Bug": { coachingNote: "Hold three sets of 12 each side. Last week's slower version was challenging; extend for about three seconds, exhale, and keep the lower back on the mat." },
        "Forearm Plank": { coachingNote: "Hold three sets of 50 seconds. These were already challenging; brace abs and glutes and keep breathing." }
      },
      Thu: {
        "Incline Dumbbell Bench Press": { coachingNote: "Hold 26 lb each for 10–12 reps. Last week felt right; keep a modest incline and stop before your shoulders or back change position." },
        "Chest Supported Dumbbell Row": { coachingNote: "Hold 21 lb each for 10–12 reps. Last week felt right; keep your chest on the bench and avoid jerking the weights." },
        "Push Up": { prescription: "3 sets of 12 to 15 clean reps", coachingNote: "Keep floor push-ups for three sets of 12–15. The 15s felt right; maintain a straight body and controlled lowering before changing the variation." },
        "Incline Rear Delt Raise": { coachingNote: "Hold 8 lb each for two sets of 15–20. Last week felt right; lift without swinging or shrugging." },
        "Dumbbell Hammer Curl": { prescription: "3 sets of 12 to 15", coachingNote: "Hold 17 lb each for three sets of 12–15. You logged 15 reps and the right challenge last week; keep elbows still and avoid swinging." },
        "Lying Dumbbell Triceps Extension": { coachingNote: "Hold 14 lb each for three sets of 12. The last set already challenged you; keep upper arms steady and lower with control." }
      },
      Fri: {
        "Bulgarian Split Squat": { coachingNote: "Keep one 10 lb dumbbell and three sets of 10 each side. The third set stays. Use one hand on the bench and build balance before adding weight." },
        "Dumbbell Hip Thrust": { tip: "Use a stable bench with your upper back supported. Pad the hip crease and place the dumbbell crosswise; hold it with both hands. Keep ribs down, pause at the top, and avoid arching your lower back. Use a floor glute bridge if the setup slides or rocks.", coachingNote: "Hold one 21 lb dumbbell for three sets of 15. You corrected the technique last week; repeat that setup before increasing. Stable bench, padded hip crease, both hands on the weight." },
        "Dumbbell Sumo Squat": { coachingNote: "Hold one 23 lb dumbbell for three sets of 12–15. Last week felt right; keep knees aligned with toes and lower under control." },
        "Standing Calf Raise": { coachingNote: "Hold one 19 lb dumbbell for three sets of 12–15 each leg. This felt right last Friday; use support and a full controlled range." },
        "Reverse Crunch": { coachingNote: "Hold three sets of 15. Last week was challenging with better form; curl the pelvis and lower slowly without swinging your legs." },
        "Side Plank": { coachingNote: "Hold two sets of 45 seconds each side. These were already challenging; keep hips stacked, breathe, and log all four holds." }
      }
    };
    return progressedStrengthPlan(plan, updates[key]);
  }

  function weekSixStrengthPlan(key) {
    var plan = weekFiveStrengthPlan(key);
    if (!plan) return null;
    var updates = {
      Mon: {
        "Dumbbell Flat Bench Press": { prescription: "3 sets of 8 to 10", weeklyLoad: 26, coachingNote: "Trial 26 lb each after three slightly easy sets of 12 at 23. The next available setup is a 13% jump, so start at 8 controlled reps with about two good reps left. If form changes, use 23 and build toward 13–15 reps." },
        "One Arm Dumbbell Row": { prescription: "3 sets of 8 to 10 each side", weeklyLoad: 26, coachingNote: "Trial one 26 lb dumbbell after three slightly easy sets of 12 at 23. Start at 8 each side; brace and avoid rotating. Use 23 and build reps if eight clean reps at 26 are not there today." },
        "Seated Dumbbell Shoulder Press": { prescription: "3 sets of 10 to 12", weeklyLoad: 17, coachingNote: "Keep 17 lb each. Last week reached three smooth sets of 10; aim for 11 first, then 12. Progress reps before the next load and avoid leaning back." },
        "Dumbbell Lateral Raise": { coachingNote: "Hold 10 lb each for three sets of 20. Last week's late reps were already challenging. Keep the same controlled path without swinging or shrugging." },
        "Overhead Dumbbell Triceps Extension": { coachingNote: "Hold one 17 lb dumbbell for three sets of 12–15. Last week's 15s felt right; keep elbows steady and ribs down." },
        "Alternating Dumbbell Curl": { coachingNote: "Hold 14 lb each for three strict sets of 12–15. Last week you did four sets and the final reps challenged you. A fourth remains optional if recovery and time permit." }
      },
      Tue: {
        "Goblet Squat": { coachingNote: "Carry forward one 21 lb dumbbell for three sets of 12–15. Last Tuesday was intentionally skipped, so this increase has not been tested. Keep the weight close and depth controlled." },
        "Dumbbell Romanian Deadlift": { coachingNote: "Carry forward 21 lb each for three sets of 10–12. Tuesday was skipped; the earlier hinge correction still needs a clean session. Soft knees, hips back, weights close, neutral spine." },
        "Dumbbell Reverse Lunge": { coachingNote: "Carry forward two 8s for two sets of 8–12 each side. This setup was not tested last Tuesday. Stay balanced; use one 13 with bench support if needed." },
        "Standing Calf Raise": { coachingNote: "Carry forward one 19 lb dumbbell for three sets of 12–15 each leg. Friday's same load felt right. Use support, pause high and lower fully." },
        "Dead Bug": { coachingNote: "Carry forward three sets of 12 each side after the skipped Tuesday. Extend slowly, exhale and keep your lower back controlled." },
        "Forearm Plank": { coachingNote: "Carry forward three sets of 50 seconds. Keep breathing and stop the hold if your bracing or position changes." }
      },
      Thu: {
        "Incline Dumbbell Bench Press": { coachingNote: "Hold 26 lb each for three sets of 10–12. Last week's three sets of 12 felt right. Use a modest incline and controlled lowering." },
        "Chest Supported Dumbbell Row": { coachingNote: "Hold 21 lb each for three sets of 10–12. Last week's 12s were smooth and rated right. Keep your chest supported and avoid jerking." },
        "Push Up": { coachingNote: "Keep three sets of 12–15 floor push-ups. Last week's 15s were quick and smooth; lower for about two seconds and keep your body in one line." },
        "Incline Rear Delt Raise": { coachingNote: "Hold 8 lb each for two sets of 15–20. Last week's 20s became challenging late in each set. Avoid swinging and shrugging." },
        "Dumbbell Hammer Curl": { coachingNote: "Hold 17 lb each for three sets of 12–15. Last week's 15s felt right; keep elbows still and finish under control." },
        "Lying Dumbbell Triceps Extension": { coachingNote: "Keep the existing 14 lb each prescription, up to three sets of 12. Last week only two sets were saved and no load was entered. Confirm the actual load and log each set; do not treat the missing third set as completed." }
      },
      Fri: {
        "Bulgarian Split Squat": { coachingNote: "Hold one 10 lb dumbbell for three sets of 10 each side. All three sets stay. Last week felt right; use support and consistent depth before adding load." },
        "Dumbbell Hip Thrust": { coachingNote: "Hold one 21 lb dumbbell for three sets of 15. Last week's corrected setup felt right. Stable bench, upper-back support, padded hip crease, dumbbell crosswise in both hands; ribs down and pause without arching." },
        "Dumbbell Sumo Squat": { coachingNote: "Hold one 23 lb dumbbell for three sets of 12–15. Last week's 15s felt right. Keep depth controlled and knees tracking over toes." },
        "Standing Calf Raise": { coachingNote: "Hold one 19 lb dumbbell for three sets of 12–15 each leg. Last week was already a little challenging. Use support and a full controlled range." },
        "Reverse Crunch": { coachingNote: "Hold three sets of 15. Last week was slightly challenging. Curl your pelvis without swinging and lower slowly." },
        "Side Plank": { coachingNote: "Hold two sets of 45 seconds each side, four holds total. Last week felt right. Stack your hips and keep breathing." }
      }
    };
    return progressedStrengthPlan(plan, updates[key]);
  }

  function weekFiveCardio(segments, firstWorkMinute, lastWorkMinute, inclineIncrease) {
    return segments.map(function (segment) {
      if (segment.automatic || segment.start < firstWorkMinute || segment.end > lastWorkMinute) return segment;
      return Object.assign({}, segment, {
        speed: Math.round((segment.speed + 0.1) * 10) / 10,
        incline: segment.incline + inclineIncrease,
        cue: "Target about 6/10 effort: breathing harder, still able to talk. Stay off the rails and keep a smooth walking stride. Reduce incline or speed if form changes."
      });
    });
  }

  function progressedStrengthPlan(plan, updates) {
    return Object.assign({}, plan, { sections: plan.sections.map(function (section) {
      return Object.assign({}, section, { exercises: section.exercises.map(function (exercise) {
        return updates[exercise.name] ? Object.assign({}, exercise, updates[exercise.name]) : exercise;
      }) });
    }) });
  }

  function upperAProgressed() {
    return progressedStrengthPlan(PLAN.Mon, {
      "Dumbbell Flat Bench Press": { prescription: "3 sets of 11 to 12" },
      "One Arm Dumbbell Row": { prescription: "3 sets of 13 to 15 each side" },
      "Seated Dumbbell Shoulder Press": { prescription: "3 sets of 11 to 12" },
      "Dumbbell Lateral Raise": { prescription: "3 sets of 13 to 20" },
      "Overhead Dumbbell Triceps Extension": { prescription: "3 sets of 13 to 15" },
      "Alternating Dumbbell Curl": { prescription: "3 sets of 13 to 15 each side" }
    });
  }

  function lowerAProgressed() {
    return progressedStrengthPlan(PLAN.Tue, {
      "Goblet Squat": { prescription: "3 sets of 11 to 15" },
      "Dumbbell Romanian Deadlift": { prescription: "3 sets of 11 to 12" },
      "Standing Calf Raise": { prescription: "3 sets of 15 to 20", tip: "Pause at the top and lower for three controlled seconds." },
      "Dead Bug": { prescription: "3 sets of 11 to 12 each side" },
      "Forearm Plank": { prescription: "3 sets of 35 to 45 seconds", tip: "Brace your abs and glutes without holding your breath." }
    });
  }

  function upperBProgressed() {
    return progressedStrengthPlan(PLAN.Thu, {
      "Incline Dumbbell Bench Press": { prescription: "3 sets of 10 to 12", tip: "Use the modest incline for every set and keep your shoulder blades set." },
      "Chest Supported Dumbbell Row": { prescription: "3 sets of 11 to 15" },
      "Push Up": { prescription: "3 sets of 11 to 12 clean reps" },
      "Incline Rear Delt Raise": { prescription: "2 sets of 14 to 20" },
      "Dumbbell Hammer Curl": { prescription: "3 sets of 10 to 12", tip: "Try the next available load. If you cannot reach 10 clean reps, return to the prior load and use a slow lowering phase.", equipment: load(13, 2) },
      "Lying Dumbbell Triceps Extension": { prescription: "3 sets of 10 to 12", tip: "Try the next available load. If you cannot reach 10 clean reps, return to the prior load and move slowly.", equipment: load(13, 2) }
    });
  }

  function cardio(start, end, speed, incline, cue) { return { start: start, end: end, speed: speed, incline: incline, cue: cue }; }

  function automaticCooldown(start, end) { return { start: start, end: end, automatic: true, cue: "Let the treadmill control the five-minute cooldown. Keep walking until it ends." }; }

  function cardioDuration(plan) {
    var segments = cardioSegmentsFor(plan);
    return segments.length ? segments[segments.length - 1].end : 0;
  }

  function cardioSegmentsFor(plan) { return state.cardioMode === "express" && plan && plan.expressSegments ? plan.expressSegments : plan && plan.cardioSegments || []; }

  function defaultData() {
    return {
      schemaVersion: 2,
      profile: { name: "Vinny", age: 35, height: "5 ft 6 in", baselineWeight: 150.6, startDate: "2026-09-10" },
      targets: Object.assign({ calories: 1800, calorieMin: 1700, calorieMax: 1900, water: 10, checkpointWeight: 140, deadline: "2026-12-31" }, DEFAULT_PROTEIN_TARGETS),
      days: {},
      pendingMeals: [],
      favorites: [],
      preferences: {
        notifications: true,
        reminders: {
          workout: true, water: true, protein: true, calories: true, midweek: true, midweekTime: "20:00", pausedDate: "",
          workoutTime: "04:10", waterTimes: ["07:00", "16:30"], proteinTimes: ["12:00", "20:30"],
          calorieTimes: ["13:00", "17:00", "21:00"], dinnerReserve: 600,
          quietStart: "23:00", quietEnd: "04:00"
        }
      },
      weeklyCheckins: {},
      midweekCheckins: {},
      meta: { planVersion: "workout-2.15-2026-10-25", createdAt: new Date().toISOString() }
    };
  }

  function defaultDay() {
    return {
      weight: "",
      weightTiming: "morning",
      waist: { first: "", second: "" },
      steps: "",
      water: 0,
      meals: [],
      exercises: {},
      workout: { completed: false, rating: "", notes: "" },
      cardio: { sessionId: "", startedAt: "", status: "", durationMinutes: 0, completedAt: "", result: null },
      photos: { front: null, side: null, back: null, treadmill: null },
      cannabis: "",
      cannabisNote: "",
      extraActivities: []
    };
  }

  function waistAverage(day) {
    var readings = day && day.waist || {};
    var first = optionalNumber(readings.first), second = optionalNumber(readings.second);
    if (first == null || first < 10 || first > 80) return null;
    if (readings.second != null && String(readings.second).trim() && (second == null || second < 10 || second > 80)) return null;
    return second == null ? first : (first + second) / 2;
  }

  function morningWeight(day) {
    return day && day.weightTiming !== "other" ? number(day.weight) : 0;
  }

  function reconcileReviewedWeightTiming(day, iso, corrections) {
    // Reviewed corrections come from private data, never embedded diary text.
    var reviewed = (corrections || {})[iso];
    if (!reviewed || day.weightTimingNoteReview) return;
    var timing = typeof reviewed === "string" ? reviewed : reviewed.timing;
    if (timing !== "other" && timing !== "morning") return;
    day.weightTiming = timing;
    day.weightTimingNoteReview = reviewed.reviewedAt || "reviewed";
  }

  function weeklyWeighIn(iso) {
    var entry = state.data.days[iso]?.weeklyWeighIn;
    var weight = optionalNumber(entry?.weight), visceralFat = optionalNumber(entry?.visceralFat);
    var bodyFatPercent = Domain.bodyFatEstimate(entry?.bodyFatPercent);
    return weight == null && visceralFat == null && bodyFatPercent == null ? null : { weight: weight, visceralFat: visceralFat, bodyFatPercent: bodyFatPercent };
  }

  function renderWeeklyWeighIn(iso) {
    if (iso < FIRST_WEEKLY_WEIGH_IN || dayKey(iso) !== "Wed") return "";
    var upcoming = iso > TODAY;
    var entry = weeklyWeighIn(iso) || {};
    var description = upcoming ? "You can log this weigh-in on " + formatDate(iso, { weekday: "long", month: "long", day: "numeric" }) + "."
      : "Enter the weight and visceral fat rating from your smart scale.";
    var disabled = upcoming ? ' disabled' : '';
    return '<div><h3>Wednesday morning weigh-in</h3><p>' + esc(description) + '</p><div class="grid two">' +
      '<label class="field">Weight, lb<input data-weekly-weigh-in="weight" type="number" inputmode="decimal" min="0.1" step="0.1" value="' + esc(entry.weight ?? "") + '"' + disabled + '></label>' +
      '<label class="field">Visceral fat rating<input data-weekly-weigh-in="visceralFat" type="number" inputmode="decimal" min="0" step="any" value="' + esc(entry.visceralFat ?? "") + '"' + disabled + '></label>' +
      '<label class="field">Body fat % (optional)<input data-weekly-weigh-in="bodyFatPercent" type="number" inputmode="decimal" min="3" max="60" step="0.1" value="' + esc(entry.bodyFatPercent ?? "") + '"' + disabled + '><small>Scale estimate</small></label></div></div>';
  }

  function openDashboardDialog(dialog) {
    if (!dialog || dialog.open) return;
    if (!document.documentElement.classList.contains("dialog-open")) {
      lockedScrollY = window.scrollY || document.documentElement.scrollTop || document.body.scrollTop || 0;
      document.documentElement.classList.add("dialog-open");
      document.body.classList.add("dialog-open");
      document.body.style.top = "-" + lockedScrollY + "px";
    }
    dialog.showModal();
    if (dialog.id === "meal-dialog") syncFoodSheetViewport();
  }

  function releaseDialogScrollLock() {
    requestAnimationFrame(function () {
      if (document.querySelector("dialog[open]")) return;
      document.documentElement.classList.remove("dialog-open");
      document.body.classList.remove("dialog-open");
      document.body.style.top = "";
      window.scrollTo(0, lockedScrollY);
    });
  }

  function activeDialog() { return document.querySelector("dialog[open]"); }

  function handleDialogTouchStart(event) {
    if (!activeDialog() || !event.touches.length) return;
    dialogTouchY = event.touches[0].clientY;
  }

  function handleDialogTouchMove(event) {
    var dialog = activeDialog();
    if (!dialog || !event.touches.length) return;
    var nextY = event.touches[0].clientY;
    var movement = nextY - dialogTouchY;
    dialogTouchY = nextY;
    if (!dialog.contains(event.target)) { event.preventDefault(); return; }

    var element = event.target.nodeType === 1 ? event.target : event.target.parentElement;
    var canMoveInsidePopup = false;
    while (element && dialog.contains(element)) {
      var style = getComputedStyle(element);
      var scrollable = /(auto|scroll)/.test(style.overflowY) && element.scrollHeight > element.clientHeight + 1;
      if (scrollable) {
        var canMoveDown = movement < 0 && element.scrollTop + element.clientHeight < element.scrollHeight - 1;
        var canMoveUp = movement > 0 && element.scrollTop > 1;
        if (canMoveDown || canMoveUp) { canMoveInsidePopup = true; break; }
      }
      if (element === dialog) break;
      element = element.parentElement;
    }
    if (!canMoveInsidePopup) event.preventDefault();
  }

  function chicagoToday(now = new Date()) {
    var parts = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Chicago", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
    var map = {};
    parts.forEach(function (p) { map[p.type] = p.value; });
    return map.year + "-" + map.month + "-" + map.day;
  }

  function addDays(iso, amount) {
    var d = new Date(iso + "T12:00:00Z");
    d.setUTCDate(d.getUTCDate() + amount);
    return d.toISOString().slice(0, 10);
  }

  function dayIndex(iso) { return new Date(iso + "T12:00:00Z").getUTCDay(); }
  function dayKey(iso) { return DAYS[dayIndex(iso)]; }
  function startOfWeek(iso) { return addDays(iso, -dayIndex(iso)); }
  function formatDate(iso, options) { return new Intl.DateTimeFormat("en-US", options || { weekday: "long", month: "long", day: "numeric" }).format(new Date(iso + "T12:00:00Z")); }
  function clamp(value, min, max) { return Math.max(min, Math.min(max, value)); }
  function number(value) { var n = Number(value); return Number.isFinite(n) ? n : 0; }
  function optionalNumber(value) { if (value == null || typeof value === "string" && !value.trim()) return null; var n = Number(value); return Number.isFinite(n) && n >= 0 ? n : null; }
  function selectedPhotoFile(libraryId, cameraId) {
    var library = document.getElementById(libraryId), camera = document.getElementById(cameraId);
    return camera && camera.files && camera.files[0] || library && library.files && library.files[0] || null;
  }
  function clearPhotoInputs(libraryId, cameraId) {
    [libraryId, cameraId].forEach(function (id) { var input = document.getElementById(id); if (input) input.value = ""; });
  }
  function clearMealPhotoPreview() {
    if (state.mealPhotoPreviewUrl) URL.revokeObjectURL(state.mealPhotoPreviewUrl);
    state.mealPhotoPreviewUrl = "";
    var preview = document.getElementById("meal-photo-preview");
    if (preview) { preview.hidden = true; preview.classList.remove("status-only"); }
  }
  function showMealPhotoPreview(file) {
    clearMealPhotoPreview();
    if (!file) return;
    state.mealPhotoPreviewUrl = URL.createObjectURL(file);
    document.getElementById("meal-photo-preview-image").src = state.mealPhotoPreviewUrl;
    document.getElementById("meal-photo-status").textContent = "Photo attached. Ready to estimate.";
    document.getElementById("meal-photo-preview").hidden = false;
  }
  function esc(value) { return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]; }); }
  function pct(value, target) { return target > 0 ? clamp(Math.round((value / target) * 100), 0, 100) : 0; }
  function categoryLabel(value) { return value ? value.charAt(0).toUpperCase() + value.slice(1) : ""; }
  function validCategory(value) { return MEAL_CATEGORIES.includes(value) ? value : "snack"; }
  function normalizedReminderTime(value) {
    var parts = String(value || "").split(":");
    var total = (number(parts[0]) * 60 + number(parts[1]));
    total = Math.round(total / 10) * 10 % 1440;
    return String(Math.floor(total / 60)).padStart(2, "0") + ":" + String(total % 60).padStart(2, "0");
  }
  function defaultMealCategory() {
    var hour = new Date().getHours();
    if (hour < 11) return "breakfast";
    if (hour < 15) return "lunch";
    if (hour >= 17) return "dinner";
    return "snack";
  }

  function buildLoadOptions() {
    var byWeight = {};
    for (var mask = 0; mask < Math.pow(2, PLATES.length); mask++) {
      var plates = [], sum = 0;
      PLATES.forEach(function (plate, index) { if (mask & (1 << index)) { plates.push(plate); sum += plate; } });
      var total = DUMBBELL_HANDLE_WEIGHT + (2 * sum);
      if (!byWeight[total] || plates.length < byWeight[total].plates.length) byWeight[total] = { weight: total, plates: plates };
    }
    return Object.keys(byWeight).map(Number).sort(function (a, b) { return a - b; }).map(function (weight) { return byWeight[weight]; });
  }

  function loadOption(weight) { return LOAD_OPTIONS.find(function (option) { return option.weight === number(weight); }); }

  function plateText(weight, count) {
    var option = loadOption(weight);
    if (!option) return "Choose one of the available balanced loads.";
    var plates = option.plates.length ? option.plates.map(function (plate) { return "1 × " + plate + " lb"; }).join(" + ") : "no plates";
    return "On each end: " + plates + ". " + (count === 2 ? "Make both dumbbells identical. " : "Use one dumbbell. ") + "Handle + collars assumed ≈ 1 lb.";
  }

  function previousExerciseLog(id, beforeIso, requireLoad) {
    return Object.keys(state.data.days || {}).filter(function (iso) { return iso < beforeIso; }).sort().reverse().map(function (iso) {
      var log = state.data.days[iso].exercises && state.data.days[iso].exercises[id];
      var hasEntry = log && (log.load || log.reps || log.done || Array.isArray(log.sets) && log.sets.some(function (value) { return String(value == null ? "" : value).trim(); }));
      return hasEntry && (!requireLoad || log.load) ? { iso: iso, log: log } : null;
    }).find(Boolean) || null;
  }

  function strengthTarget(exercise, id, date) {
    return exercise.strengthRecommendation || Domain.strengthLoad(exercise, id, date, state.data.days, scheduledPlanForDate, LOAD_OPTIONS);
  }

  function recommendedLoad(exercise, id, date) {
    if ((date || state.selectedDate) >= "2026-11-18") return strengthTarget(exercise, id, date || state.selectedDate).adjustedLoadLb;
    if (state.coaching && state.selectedDate >= state.coaching.weekStart && exercise.weeklyLoad) return exercise.weeklyLoad;
    // The check-in sets this week's starting loads; effort-based changes resume afterward.
    if (exercise.weeklyLoad && state.selectedDate >= WEEK_FOUR_START && state.selectedDate < addDays(WEEK_FOUR_START, 7)) return exercise.weeklyLoad;
    if (exercise.weeklyLoad && state.selectedDate >= WEEK_FIVE_START && state.selectedDate < addDays(WEEK_FIVE_START, 7)) return exercise.weeklyLoad;
    if (exercise.weeklyLoad && state.selectedDate >= WEEK_SIX_START && state.selectedDate < addDays(WEEK_SIX_START, 7)) return exercise.weeklyLoad;
    var previous = previousExerciseLog(id, state.selectedDate, true);
    if (!previous) return exercise.weeklyLoad || exercise.equipment.start;
    if (exercise.weeklyLoad && previous.iso < WEEK_THREE_START && state.selectedDate >= WEEK_THREE_START) return exercise.weeklyLoad;
    var weight = number(previous.log.load);
    var index = LOAD_OPTIONS.findIndex(function (option) { return option.weight === weight; });
    if (index < 0) return exercise.equipment.start;
    if (previous.log.loadFeel === "much-too-easy") return LOAD_OPTIONS[Math.min(index + 1, LOAD_OPTIONS.length - 1)].weight;
    if ((previous.log.loadFeel === "slightly-easy" || previous.log.loadFeel === "too-light") && completedTopOfRepRange(previous.log, exercise)) return LOAD_OPTIONS[Math.min(index + 1, LOAD_OPTIONS.length - 1)].weight;
    if (previous.log.loadFeel === "too-hard" || previous.log.loadFeel === "too-heavy") return LOAD_OPTIONS[Math.max(index - 1, 1)].weight;
    return weight;
  }

  function prescribedSetCount(exercise) {
    var match = String(exercise.prescription || "").match(/(\d+)\s+(?:sets?|rounds?)\b/i);
    return match ? Math.max(1, Number(match[1])) : 1;
  }

  function completedTopOfRepRange(log, exercise) {
    var match = String(exercise.prescription || "").match(/(?:to|–|-)\s*(\d+)/i);
    if (!match) return false;
    var top = Number(match[1]), required = prescribedSetCount(exercise);
    return exerciseSets(log, exercise).slice(0, required).length === required && exerciseSets(log, exercise).slice(0, required).every(function (value) { return number(value) >= top; });
  }

  function exerciseSets(log, exercise) {
    var old = Array.isArray(log.sets) && log.sets.length
      ? log.sets.map(function (value) { return String(value == null ? "" : value); })
      : String(log.reps || "").split(/[,/]+/).map(function (value) { return value.trim(); }).filter(Boolean);
    while (old.length < prescribedSetCount(exercise)) old.push("");
    return old;
  }

  function hasStrengthSet(value) {
    return Domain.numeric(value) != null;
  }

  function renderSetRow(id, index, label, unit, value, exerciseName, next) {
    var inputId = "set-" + id + "-" + index;
    var logged = hasStrengthSet(value);
    return '<div class="workout-set-row"' + (next ? ' data-next-set' : '') + (logged ? ' data-logged-set' : '') +
      '><div><label for="' + esc(inputId) + '">' + esc(label) + '</label><small class="set-row-status visually-hidden" id="' + esc(inputId) + '-status">' +
      (next ? "Up next" : logged ? "Logged" : "") + '</small></div>' +
      '<input id="' + esc(inputId) + '" data-exercise-set="' + esc(id) + '" data-set-index="' + index + '" aria-describedby="' + esc(inputId) + '-status" inputmode="numeric" placeholder="' + esc(unit) + '" value="' + esc(value) + '" aria-label="' + esc(exerciseName + " " + label + " " + unit) + '"></div>';
  }

  function renderSetInputs(exercise, id, log) {
    var sidePlank = exercise.name === "Side Plank";
    var unit = /sec|second/i.test(exercise.prescription) ? "Sec" : "Reps";
    var sets = sidePlank ? sidePlankSets(log) : exerciseSets(log, exercise);
    var next = sets.findIndex(function (value) { return !hasStrengthSet(value); });
    return '<div class="set-entry"><div class="workout-set-rows">' + sets.map(function (value, index) {
      var label = sidePlank ? "Set " + (Math.floor(index / 2) + 1) + (index % 2 ? " R" : " L") : "Set " + (index + 1);
      return renderSetRow(id, index, label, unit, value, exercise.name, index === next);
    }).join("") + '</div><button type="button" class="primary strength-log-set" data-set-action' + (next < 0 ? ' disabled' : '') +
      '>Log set</button></div>';
  }

  function strengthEffortLabel(value) {
    return {"much-too-easy": "Way easy", "slightly-easy": "Easy", right: "Just right", "slightly-hard": "Hard", "too-hard": "Too hard", "too-light": "Easy", "too-heavy": "Too hard"}[value];
  }

  function strengthSetProgress(exercise, log) {
    var sidePlank = exercise.name === "Side Plank";
    var required = sidePlank ? 4 : prescribedSetCount(exercise);
    var sets = (sidePlank ? sidePlankSets(log) : exerciseSets(log, exercise)).slice(0, required);
    var logged = sets.filter(hasStrengthSet).length;
    return {required: required, logged: logged, nextIndex: sets.findIndex(function (value) { return !hasStrengthSet(value); }), rated: Boolean(log.loadFeel)};
  }

  function strengthEffortVisible(exercise, log) {
    var progress = strengthSetProgress(exercise, log);
    return progress.rated || progress.logged === progress.required;
  }

  function strengthRowFinished(log, progress) {
    // A manual Done check can skip the rating. A check set by logging reps leaves it open.
    return (log.done && !log.autoCompleted) || (progress.rated && progress.logged === progress.required);
  }

  function strengthRowSummary(exercise, id, log, progress) {
    var count = progress.logged + " of " + progress.required;
    if (strengthRowFinished(log, progress)) {
      return count + " sets · " + (strengthEffortLabel(log.loadFeel) || log.loadFeel || "Done");
    }
    if (exercise.equipment?.type === "dumbbell") return (number(log.load) || recommendedLoad(exercise, id)) + " lb · " + count + " sets";
    if (isTotalLoad(exercise)) return (number(log.load) || exercise.equipment.start) + " lb total · " + count + " sets";
    return exercise.prescription + " · " + count;
  }

  function renderEffortButtons(exercise, id, log) {
    var show = strengthEffortVisible(exercise, log);
    return '<button type="button" class="ghost strength-rate-effort" data-open-strength-effort aria-controls="strength-effort-' + id +
      '"' + (show ? ' hidden' : '') + '>Rate effort</button><div id="strength-effort-' + id + '" class="effort-buttons" data-strength-effort' +
      (show ? '' : ' hidden') + ' aria-label="How did this exercise feel?">' + EFFORT_OPTIONS.map(function (option) {
      var active = log.loadFeel === option.value || (option.value === "slightly-easy" && log.loadFeel === "too-light") || (option.value === "too-hard" && log.loadFeel === "too-heavy");
      return '<button type="button" data-load-feel="' + id + '" data-feel="' + option.value + '" aria-pressed="' + active +
        '" class="' + (active ? "active" : "") + '">' + strengthEffortLabel(option.value) + '</button>';
    }).join("") + '</div>';
  }

  function getDay(iso) {
    if (!state.data.days[iso]) state.data.days[iso] = defaultDay();
    return state.data.days[iso];
  }

  function totals(day) {
    return day.meals.reduce(function (sum, meal) {
      sum.calories += number(meal.calories);
      ["protein", "carbs", "fat", "fiber", "saturatedFat", "addedSugar", "sodium"].forEach(function (field) {
        var value = optionalNumber(meal[field]);
        if (value != null) { sum[field] += value; sum.known[field]++; }
      });
      return sum;
    }, { calories: 0, protein: 0, carbs: 0, fat: 0, fiber: 0, saturatedFat: 0, addedSugar: 0, sodium: 0, known: { protein: 0, carbs: 0, fat: 0, fiber: 0, saturatedFat: 0, addedSugar: 0, sodium: 0 } });
  }

  function allExercises(dayName) {
    return exercisesForPlan(PLAN[dayName]);
  }

  function exercisesForPlan(plan) {
    var out = [];
    plan.sections.forEach(function (section) { section.exercises.forEach(function (exercise) { out.push(exercise); }); });
    return out;
  }

  function cardioLocationLocked(iso) {
    var day = state.data.days[iso];
    return Boolean(state.cardioStartingDate === iso || state.cardioCountdown && state.cardioCountdown.date === iso ||
      day && (day.workout.completed || day.cardio && (day.cardio.status === "active" || day.cardio.status === "complete") ||
        Object.values(day.exercises || {}).some(function (log) { return log.done || log.reps; })));
  }

  function raceRunWalkTarget(race, iso, days) {
    var currentWeek = startOfWeek(iso), week = startOfWeek(race.progressionFrom);
    var step = 0, lastPain = "", shoesReady = false, canTrySpeed = false, speedTrial = false;
    function feedback(date) { return days[date]?.cardio?.raceRunWalk || {}; }
    function registerPain(date) {
      var run = feedback(date);
      if (run.during !== "pain" && run.morning !== "pain") return false;
      lastPain = run.morning === "pain" ? addDays(date, 1) : date;
      shoesReady = false;
      return true;
    }
    function confirmsStep(run, index) {
      return run.step === index && run.speed === race.jogMph && run.during === "clear" && run.morning === "clear";
    }
    if (iso < addDays(week, 3)) return {step: 0, speed: race.jogMph, speedAvailable: false};
    for (week = addDays(week, -7); week <= currentWeek; week = addDays(week, 7)) {
      var wed = addDays(week, 3), sat = addDays(week, 6), previousStep = step;
      var priorRuns = [feedback(addDays(wed, -7)), feedback(addDays(sat, -7))];
      var canAdvance = wed >= race.progressionFrom && (!lastPain || wed >= addDays(lastPain, 7)) &&
        priorRuns.every(function (run) { return confirmsStep(run, previousStep); });
      if (canAdvance && race.steps[previousStep].minutes === 3 && priorRuns.every(function (run) { return run.newShoes === true; })) shoesReady = true;
      canTrySpeed = canAdvance && shoesReady && race.steps[previousStep].minutes >= 3 && wed < race.taperDate;
      speedTrial = canTrySpeed && days[wed]?.cardio?.raceSpeedTrial === true;
      if (canAdvance && !speedTrial && wed < race.taperDate) step = Math.min(step + 1, race.steps.length - 1);
      if (wed < iso && registerPain(wed)) step = Math.max(step - 1, 0);
      if (sat < iso && registerPain(sat)) step = Math.max(step - 1, 0);
    }
    var saved = feedback(iso);
    return {
      step: race.steps[saved.step] ? saved.step : step,
      speed: saved.speed ?? (iso === addDays(currentWeek, 3) && speedTrial ? race.trialMph : race.jogMph),
      speedAvailable: canTrySpeed && iso === addDays(currentWeek, 3),
      speedTrial: speedTrial && iso === addDays(currentWeek, 3)
    };
  }

  function raceRunWalkSession(race, iso, key, days) {
    var target = raceRunWalkTarget(race, iso, days);
    var step = race.steps[target.step], taper = iso === race.taperDate;
    var count = taper ? Math.floor(step.jogs / 2) : step.jogs;
    var total = taper ? race.taperMinutes : key === "Sat"
      ? race.saturdays.reduce(function (minutes, entry) { return iso >= entry.from ? entry.minutes : minutes; }, race.totalMinutes)
      : race.totalMinutes;
    var walkEnd = total - 5, segments = race.warmup.slice(), cursor = segments.at(-1).end;
    var note = iso < race.progressionFrom
      ? "Shin recovery week. Keep the jogs short and stop jogging if shin pain returns."
      : "Advance one step at most after both runs and both next mornings are shin pain free. Any shin pain means stepping down for at least a week.";
    for (var i = 1; i <= count; i++) {
      segments.push(cardio(cursor, cursor + step.minutes, target.speed, 0, "Jog " + i + " of " + count + ". Stop jogging for shin pain or a changed stride."));
      cursor += step.minutes;
      segments.push(cardio(cursor, cursor + 1.5, race.walkMph, 0, "Walk for 90 seconds at " + race.walkMph + " mph. Slow down as needed."));
      cursor += 1.5;
    }
    segments.push(cardio(cursor, walkEnd, race.walkMph, 0, "Walk comfortably through minute " + walkEnd + "."), automaticCooldown(walkEnd, total));
    var outdoors = race.outdoorDates.includes(iso);
    return {
      title: total + "-Minute " + (taper ? "Race Week Run/Walk" : "Run/Walk"),
      subtitle: count + " × " + step.minutes + " min jogs at " + target.speed + " mph · " + total + " min including cooldown",
      prescription: count + " jogs of " + step.minutes + " min, 90 sec recovery walks, then walk and cool down. " + total + " minutes total.",
      walkSegments: [cardio(0, 10, 2.5, 0, "Warm up with a comfortable walk."),
        cardio(10, walkEnd, 3.3, 0, "Walk at a comfortable pace; adjust down as needed."), automaticCooldown(walkEnd, total)],
      walkPrescription: total + " minutes of comfortable walking, including warmup and cooldown.",
      note: note,
      segments: segments,
      raceRunWalk: { ...target, checkNewShoes: step.minutes === 3 && target.speed === race.jogMph, outdoors: outdoors }
    };
  }

  function planForDate(iso) {
    var plan = scheduledPlanForDate(iso);
    if (plan.type === "Strength") return Domain.prepareStrengthPlan(plan, iso, state.data.days, scheduledPlanForDate, LOAD_OPTIONS);
    if (iso < "2026-11-10" || plan.type !== "Cardio" || plan.outdoorTrial) return plan;
    var session = state.data.days[iso] && state.data.days[iso].cardio;
    var outdoors = session?.location ? session.location === "outdoors" : Boolean(plan.raceRunWalk?.outdoors);
    var dated = state.coaching && state.coaching.status === "approved" && state.coaching.cardioSessions && state.coaching.cardioSessions[iso];
    var route = plan.raceRunWalk?.outdoors ? {
      title: "Lakefront Trail Run/Walk", subtitle: cardioDuration(plan) + " minutes · follow the timed intervals at a comfortable outdoor effort",
      exerciseName: "Lakefront Trail Run/Walk", prescription: cardioDuration(plan) + " minutes total. Follow today’s walking and jogging times."
    } : dated && dated.outdoorSession;
    var selected = Object.assign({}, plan, { locationChoice: true, outdoorTrial: outdoors });
    if (!outdoors) return selected;
    return Object.assign(selected, {
      title: route && route.title || "Outdoor Cardio",
      subtitle: route && route.subtitle || "Follow today’s walking and jogging times at a comfortable outdoor effort",
      sections: plan.sections.map(function (section) {
        return Object.assign({}, section, { label: "Outdoor cardio", exercises: section.exercises.map(function (exercise) {
          return Object.assign({}, exercise, {
            displayName: route && route.exerciseName || "Outdoor Walk / Run–Walk",
            prescription: route && route.prescription || cardioDuration(plan) + " minutes total. Follow today’s walking and jogging times.",
            tip: route && route.tip || "Use a clear pedestrian route. Walk for warm-up and cooldown; let terrain and effort guide your pace.",
            coachingNote: route && route.note || "Keep the same session time and interval pattern. Use conversational effort outdoors and slow down whenever needed. Stop jogging for pain or a changed stride."
          });
        }) });
      })
    });
  }

  function scheduledPlanForDate(iso) {
    if (SPECIAL_DAYS[iso]) return SPECIAL_DAYS[iso];
    var override = state.coaching && state.coaching.status === "approved" && state.coaching.dateSchedule && state.coaching.dateSchedule[iso];
    var key = DAYS.includes(override) ? override : dayKey(iso), plan = PLAN[key];
    if (state.coaching && state.coaching.status === "approved" && iso >= state.coaching.weekStart) {
      var datedCardio = state.coaching.cardioSessions && state.coaching.cardioSessions[iso];
      var race = state.coaching.raceRunWalk;
      if (race && iso === race.restDate && plan.type !== "Strength") {
        return {type: "Recovery", title: "Pre-Race Rest Day", subtitle: "Rest ahead of the Shamrock Shuffle 8K tomorrow.", sections: []};
      }
      var raceSession = race && iso >= race.from && iso <= race.taperDate && (key === "Wed" || key === "Sat") && plan.type === "Cardio";
      var cardioProgression = state.coaching.cardioProgression;
      if (!datedCardio && cardioProgression && iso >= cardioProgression.from) datedCardio = cardioProgression.session;
      if (!datedCardio && state.coaching.cardioDefaults && iso >= state.coaching.cardioDefaults.from) datedCardio = state.coaching.cardioDefaults.session;
      if (!raceSession && datedCardio && datedCardio.mode === "outdoor" && plan.type === "Cardio") return {
        type: "Cardio",
        title: datedCardio.title,
        subtitle: datedCardio.subtitle,
        outdoorTrial: true,
        sections: [{ label: "Outdoor cardio", exercises: [Object.assign({}, plan.sections[0].exercises[0], {
          displayName: datedCardio.exerciseName,
          prescription: datedCardio.prescription,
          tip: datedCardio.tip,
          coachingNote: datedCardio.note
        })] }]
      };
      var ladder = state.coaching.runWalkLadder;
      var runWalkProgression = null, scheduledTarget = null;
      if (raceSession) {
        datedCardio = raceRunWalkSession(race, iso, key, state.data.days);
      } else if (ladder && iso >= ladder.from && (key === "Wed" || key === "Sat") && plan.type === "Cardio") {
        var days = state.data.days || {};
        var steps = ladder.steps.filter(function (step) { return step.from <= iso; });
        var selected = days[iso]?.cardio?.runWalkStep;
        var nov25Ready = days["2026-11-25"]?.cardio?.progressionReady && !days["2026-11-25"]?.cardio?.walkOnly;
        var previous = nov25Ready ? 1 : 0;
        var stepSince = "2026-11-25";
        Object.keys(days).filter(function (date) { return date >= ladder.from && date < iso; }).sort().forEach(function (date) {
          var savedStep = days[date]?.cardio?.runWalkStep;
          if (!Number.isInteger(savedStep) || savedStep < 0 || savedStep >= steps.length || savedStep === previous) return;
          previous = savedStep;
          stepSince = date;
        });
        var canAdvance = iso >= addDays(stepSince, 7);
        var maxStep = Math.min(steps.length - 1, previous + (canAdvance ? 1 : 0));
        if (!Number.isInteger(selected) || selected < 0 || selected >= steps.length) selected = iso === ladder.from ? 0 : previous;
        var target = steps[steps.length - 1];
        var options = steps.map(function (step) { return step.label; });
        runWalkProgression = {selected: selected, options: options, maxAvailableStep: Math.max(maxStep, selected), note: ladder.note};
        scheduledTarget = {label: target.label, prescription: target.prescription, segments: target.segments};
        datedCardio = Object.assign({}, steps[selected], {walkSegments: ladder.walkSegments, walkPrescription: ladder.walkPrescription, note: ladder.note});
      }
      if (datedCardio && plan.type === "Cardio" && Array.isArray(datedCardio.segments) && datedCardio.segments.length) {
        var savedSession = state.data.days && state.data.days[iso] && state.data.days[iso].cardio;
        var condition = datedCardio.conditionalProgression;
        var progressionReady = Boolean(condition && savedSession && savedSession.progressionReady === true);
        if (progressionReady) datedCardio = Object.assign({}, datedCardio, condition.readySession);
        if (condition?.readySession && ladder && iso === "2026-11-25") {
          scheduledTarget = {label: ladder.steps[1].label, prescription: condition.readySession.prescription, segments: condition.readySession.segments};
        }
        var walkOnly = savedSession && typeof savedSession.walkOnly === "boolean" ? savedSession.walkOnly : Boolean(datedCardio.walkOnlyDefault);
        return Object.assign({}, plan, { title: datedCardio.title, subtitle: datedCardio.subtitle,
          speedTrialAvailable: false, shortTrialAvailable: false, expressSegments: null,
          walkOnlyAvailable: true, walkOnlyEnabled: walkOnly,
          progressionConfirmation: condition ? {label: condition.label, ready: progressionReady} : null,
          ...(datedCardio.raceRunWalk ? {raceRunWalk: datedCardio.raceRunWalk} : {}),
          ...(runWalkProgression ? {runWalkProgression: runWalkProgression} : {}),
          ...(scheduledTarget ? {scheduledRunWalkTarget: scheduledTarget} : {}),
          cardioSegments: walkOnly ? datedCardio.walkSegments : datedCardio.segments,
          completionMessage: datedCardio.completionMessage,
          sections: [{ label: "Treadmill", exercises: [Object.assign({}, plan.sections[0].exercises[0], {
            ...(raceSession ? {displayName: walkOnly ? "Treadmill Walk" : "Treadmill Run/Walk"} : {}),
            prescription: walkOnly ? (datedCardio.walkPrescription || "60 minutes comfortable level walking, including warmup and cooldown") : (datedCardio.prescription || "60 minutes total · eight 1-minute jogs with 90-second walk recoveries"),
            coachingNote: datedCardio.note
          })] }]
        });
      }
      var reviewed = weekSixStrengthPlan(key), changes = state.coaching.plan[key];
      var progression = state.coaching.strengthProgression;
      var progressions = progression && iso >= progression.from && progression.plan?.[key];
      if (reviewed && changes) return Domain.applyStrengthUpdate(Object.assign({}, reviewed, { subtitle: progressions ? "Progress selected lifts · keep two clean reps in reserve" : "Hold this week’s loads · controlled reps and manageable recovery", sections: reviewed.sections.map(function (section) {
        return Object.assign({}, section, { exercises: section.exercises.map(function (exercise) {
          var updated = Object.assign({}, exercise, changes[exercise.name] || {});
          var noteUpdates = state.coaching.exerciseNotes;
          if (noteUpdates && iso >= noteUpdates.from && noteUpdates.byName && noteUpdates.byName[updated.name]) updated.coachingNote = noteUpdates.byName[updated.name];
          if (progressions?.[updated.name]) Object.assign(updated, progressions[updated.name]);
          if (updated.equipment && updated.equipment.type === "bodyweight") delete updated.weeklyLoad;
          return updated;
        }) });
      }) }), iso, state.coaching.strengthUpdate, state.coaching.datedStrengthOverrides);
      if (key === "Wed" || key === "Sat") {
        var first = key === "Wed" ? 20 : 15, last = key === "Wed" ? 50 : 45;
        var segments = weekFiveCardio(weekFourCardio(weekThreeCardio(key === "Wed" ? cardioOneProgressed() : cardioTwoProgressed(), first, last, 6), first, last), first, last, key === "Wed" ? 1 : 2).map(function (segment, index) {
          var opening = state.coaching.cardio.opening[index];
          return Object.assign({}, segment, index < 2 ? opening : {}, { cue: segment.automatic ? segment.cue : index < 2 ? "Gentle opening ramp. Ease in and keep conversation comfortable." : "Hold the familiar settings only while manageable, around 5/10. Ease or shorten if unusually drained." });
        });
        return Object.assign({}, plan, { subtitle: "65 minutes including warmup/cooldown when manageable · conversational effort", speedTrialAvailable: false, shortTrialAvailable: false, cardioSegments: segments, expressSegments: plan.expressSegments || null, sections: [{ label: "Treadmill", exercises: [Object.assign({}, plan.sections[0].exercises[0], { coachingNote: state.coaching.cardio.note })] }] });
      }
    }
    if (iso >= WEEK_SIX_START) {
      var reviewedStrength = weekSixStrengthPlan(key);
      if (reviewedStrength) return reviewedStrength;
      if (key === "Wed" || key === "Sat") {
        var workStart = key === "Wed" ? 20 : 15, workEnd = key === "Wed" ? 50 : 45;
        var heldCardio = weekFiveCardio(weekFourCardio(weekThreeCardio(key === "Wed" ? cardioOneProgressed() : cardioTwoProgressed(), workStart, workEnd, 6), workStart, workEnd), workStart, workEnd, key === "Wed" ? 1 : 2);
        var savedDay = state.data.days && state.data.days[iso];
        var savedCardio = savedDay && savedDay.cardio;
        var legacySession = savedCardio && (savedCardio.status === "active" || savedCardio.status === "complete") && typeof savedCardio.shortSpeedInclineTrial !== "boolean";
        var shortTrialAvailable = iso === SHORT_CARDIO_TRIAL_DATE && !legacySession;
        var shortTrial = shortTrialAvailable && (savedCardio && typeof savedCardio.shortSpeedInclineTrial === "boolean" ? savedCardio.shortSpeedInclineTrial : !(savedCardio && (savedCardio.status === "active" || savedCardio.status === "complete")));
        var speedTrial = key === "Sat" && !shortTrialAvailable && Boolean(savedCardio && savedCardio.workSpeedTrial);
        var reviewedCardio = shortTrial ? heldCardio.map(function (segment) {
          return segment.start === 25 && segment.end === 30 ? Object.assign({}, segment, { speed: 3.5, incline: 8, cue: "Five-minute trial: keep a smooth walk at about 6/10 effort. At minute 30 return to the standard block. This tests comfort and effort, not extra fat burn." }) : segment;
        }) : speedTrial ? weekFiveCardio(heldCardio, 15, 45, 0) : heldCardio;
        return Object.assign({}, plan, {
          subtitle: "60 minutes programmed work · 5-minute automatic cooldown · target about 6/10",
          speedTrialAvailable: key === "Sat" && !shortTrialAvailable, speedTrialEnabled: speedTrial,
          shortTrialAvailable: shortTrialAvailable, shortTrialEnabled: shortTrial,
          cardioSegments: reviewedCardio,
          sections: [{ label: "Treadmill", exercises: [Object.assign({}, plan.sections[0].exercises[0], {
            coachingNote: shortTrialAvailable ? "The October 21 review recommends changing only minutes 25–30 from 3.3 mph / setting 9 to 3.5 mph / setting 8. Resume the standard 3.3 / 9 block at minute 30 and keep all other work steady. Aim for about 6/10 with a smooth walking stride. This tests a different stride at similar intended effort; it does not promise extra fat loss. Use the standard option if readiness is poor." : key === "Wed" ? "Hold the current 65-minute plan after last week's 5.5–6/10 session. Middle blocks peak at 3.2 mph and incline setting 9. Keep a smooth walk, stay off the rails and log actual effort for Wednesday's review." : "Last week felt 5.5–6/10. Keep the current plan if already at about 6/10. After Wednesday's review, the optional +0.1 mph work-block trial peaks at 3.4 mph; incline, warmup and cooldown stay the same. Reduce speed if your walking form changes."
          })] }]
        });
      }
    }
    if (iso < WEEK_TWO_START) return plan;
    if (iso >= WEEK_FIVE_START) {
      var nextStrength = weekFiveStrengthPlan(key);
      if (nextStrength) return nextStrength;
      if (key === "Wed" || key === "Sat") {
        var firstWork = key === "Wed" ? 20 : 15, lastWork = key === "Wed" ? 50 : 45;
        var previousCardio = weekFourCardio(weekThreeCardio(key === "Wed" ? cardioOneProgressed() : cardioTwoProgressed(), firstWork, lastWork, 6), firstWork, lastWork);
        return Object.assign({}, plan, {
          subtitle: "60 minutes programmed work · 5-minute automatic cooldown · target about 6/10",
          cardioSegments: weekFiveCardio(previousCardio, firstWork, lastWork, key === "Wed" ? 1 : 2),
          sections: [{ label: "Treadmill", exercises: [Object.assign({}, plan.sections[0].exercises[0], {
            coachingNote: key === "Wed" ? "Last week felt 5–5.5/10. During minutes 20–50, try +0.1 mph and +1 incline setting; peak 3.2 mph at setting 9. Keep the warmup and cooldown. Log actual effort for Wednesday's review." : "Last week felt 4–4.5/10. During minutes 15–45, try +0.1 mph and +2 incline settings; peak 3.3 mph at setting 9. Keep the warmup and cooldown. Aim for about 6/10 with a smooth walk."
          })] }]
        });
      }
    }
    if (iso >= WEEK_FOUR_START) {
      var currentStrength = weekFourStrengthPlan(key);
      if (currentStrength) return currentStrength;
      if (key === "Wed") return Object.assign({}, plan, { subtitle: "60 minutes guided work · 5-minute automatic cooldown · target 5.5–6/10", cardioSegments: weekFourCardio(weekThreeCardio(cardioOneProgressed(), 20, 50, 6), 20, 50), sections: [{ label: "Treadmill", exercises: [Object.assign({}, plan.sections[0].exercises[0], { coachingNote: "Keep the full 65 minutes and the same speeds. Add one incline level only to the middle work intervals after last week's easy session." })] }] });
      if (key === "Sat") return Object.assign({}, plan, { subtitle: "60 minutes steady work · 5-minute automatic cooldown · target 5.5–6/10", cardioSegments: weekFourCardio(weekThreeCardio(cardioTwoProgressed(), 15, 45, "5–6"), 15, 45), sections: [{ label: "Treadmill", exercises: [Object.assign({}, plan.sections[0].exercises[0], { coachingNote: "Keep the full 65 minutes and the same speeds. Add one incline level only to the middle work intervals; stay smooth and off the rails." })] }] });
    }
    if (iso >= WEEK_THREE_START) {
      var updatedStrength = weekThreeStrengthPlan(key);
      if (updatedStrength) return updatedStrength;
      if (key === "Wed") return Object.assign({}, plan, { subtitle: "60 minutes guided work · 5-minute automatic cooldown", cardioSegments: weekThreeCardio(cardioOneProgressed(), 20, 50, 6) });
      if (key === "Sat") return Object.assign({}, plan, { subtitle: "60 minutes steady work · 5-minute automatic cooldown", cardioSegments: weekThreeCardio(cardioTwoProgressed(), 15, 45, "5–6") });
    }
    if (key === "Mon") return upperAProgressed();
    if (key === "Tue") return lowerAProgressed();
    if (key === "Wed") return Object.assign({}, plan, { subtitle: "60 minutes progressed work · 5-minute automatic cooldown", cardioSegments: cardioOneProgressed() });
    if (key === "Thu") return upperBProgressed();
    if (key === "Fri") return lowerBProgressed();
    if (key === "Sat") return Object.assign({}, plan, { subtitle: "60 minutes progressed work · 5-minute automatic cooldown", cardioSegments: cardioTwoProgressed() });
    return plan;
  }

  function exerciseId(name) { return name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }
  function exerciseGuide(exercise) {
    var url = "https://www.google.com/search?q=" + encodeURIComponent("site:acefitness.org " + exercise.name + " exercise demonstration");
    return '<details class="form-guide"><summary>Show form guide</summary><p>' + esc(exercise.tip) + '</p><a href="' + url + '" target="_blank" rel="noopener noreferrer">Find a verified ACE demonstration ↗</a></details>';
  }

  function renderExerciseCoaching(exercise, inPlan, cardioScreen) {
    var note = [exercise.coachingNote, exercise.progressionNote].filter(Boolean).join(" ");
    if (!note) return "";
    if (cardioScreen) note = note.replace(/ for this first test\b/i, "");
    return '<div class="exercise-coaching' + (inPlan ? ' in-plan' : '') + '"><strong>Coach note</strong><span>' + esc(note) + '</span></div>';
  }

  function render() {
    document.querySelectorAll(".bottom-nav button").forEach(function (button) { button.classList.toggle("active", button.dataset.view === state.view); });
    var app = document.getElementById("app");
    var oldDialog = document.getElementById("workout-area");
    var workoutScroll = oldDialog?.open ? oldDialog.scrollTop : 0;
    document.querySelectorAll("[data-form-clip][src]").forEach(function (clip) { clip.pause(); });
    if (state.view === "today") app.innerHTML = renderToday();
    if (state.view === "progress") app.innerHTML = renderProgress();
    if (state.view === "plan") app.innerHTML = renderPlan();
    if (state.view === "checkin") app.innerHTML = renderCheckin();
    bindViewEvents();
    hydratePhotos();
    if (state.view === "today" && state.workoutFocus) {
      var workoutDialog = document.getElementById("workout-area");
      openDashboardDialog(workoutDialog);
      workoutDialog.scrollTop = workoutScroll;
      highlightNextSet(false);
    }
  }

  function showFeedback(message, tone) {
    var toast = document.getElementById("toast");
    if (!toast) return;
    clearTimeout(state.toastTimer);
    toast.textContent = message;
    toast.className = "toast " + (tone || "");
    toast.hidden = false;
    state.toastTimer = setTimeout(function () { toast.hidden = true; }, 8000);
  }

  function showMealFeedback(day, name) {
    if (state.coaching) { showFeedback(name + " saved. Keep regular meals and snacks; respond to hunger. Logged nutrition is an estimate.", "success"); return; }
    var t = totals(day);
    if (t.known.protein < day.meals.length) {
      showFeedback(name + " saved. Some meals have no protein value.", "success");
      return;
    }
    var calorieTarget = number(state.data.targets.calories);
    var calorieMax = number(state.data.targets.calorieMax) || calorieTarget + 100;
    var calorieLeft = Math.round(calorieTarget - t.calories);
    var proteinLeft = Math.max(0, Math.round(number(state.data.targets.protein) - t.protein));
    var aboveZone = t.calories > calorieMax;
    var message;
    if (aboveZone) message = name + " saved. You’re about " + Math.round(t.calories - calorieMax) + " calories above today’s target zone. Logged totals are estimates; keep regular meals and snacks, and do not compensate.";
    else if (calorieLeft < 0) message = name + " saved. You’re within today’s target zone, with about " + Math.max(0, Math.round(calorieMax - t.calories)) + " calories before its upper end and " + proteinLeft + " g protein remaining.";
    else message = name + " saved. About " + calorieLeft + " calories and " + proteinLeft + " g protein remain.";
    showFeedback(message, aboveZone ? "warning" : "success");
  }

  function header(title, eyebrow) {
    var syncClass = state.sync === "Saved" ? "good" : state.sync.indexOf("failed") >= 0 ? "bad" : "";
    return '<header class="topbar"><div><div class="brand">Workout 2.0</div><p class="eyebrow">' + esc(eyebrow) + '</p><h1>' + esc(title) + '</h1></div>' +
      '<div class="sync ' + syncClass + '"><span class="sync-dot"></span><span>' + esc(state.sync) + '</span></div></header>';
  }

  function weekStrip() {
    var start = startOfWeek(state.selectedDate);
    var end = addDays(start, 6);
    var html = '<div class="week-controls"><button class="secondary" data-week-shift="-7" aria-label="Previous week">‹</button><strong>' +
      esc(formatDate(start, { month: "short", day: "numeric" })) + " to " + esc(formatDate(end, { month: "short", day: "numeric" })) +
      '</strong><button class="ghost" data-this-week>Today</button><button class="secondary" data-week-shift="7" aria-label="Next week">›</button></div><div class="week-strip">';
    for (var i = 0; i < 7; i++) {
      var iso = addDays(start, i);
      html += '<button class="day-button ' + (iso === state.selectedDate ? "active " : "") + (i === 3 ? "official" : "") + '" data-date="' + iso + '"' + (i === 3 ? ' title="Weekly progress-photo day"' : '') + '><strong>' + DAYS[i] + '</strong><span>' + Number(iso.slice(8)) + '</span></button>';
    }
    return html + '</div>';
  }

  function nextWorkoutSet(day, plan, afterId) {
    if (plan.type !== "Strength") return null;
    var exercises = exercisesForPlan(plan);
    if (afterId) {
      var previous = exercises.findIndex(function (exercise) { return exerciseId(exercise.name) === afterId; });
      exercises = exercises.slice(previous + 1).concat(exercises.slice(0, previous));
    }
    for (var exercise of exercises) {
      var id = exerciseId(exercise.name), log = day.exercises[id] || {};
      if (log.done && !log.autoCompleted) continue;
      var progress = strengthSetProgress(exercise, log), index = progress.nextIndex;
      if (index < 0 && !progress.rated) return { id: id, index: -1, label: exercise.name + ", rate effort" };
      if (index < 0) continue;
      var sidePlank = exercise.name === "Side Plank";
      var label = sidePlank ? "set " + (Math.floor(index / 2) + 1) + (index % 2 ? " right" : " left") : "set " + (index + 1);
      return { id: id, index: index, label: exercise.name + ", " + label };
    }
    return null;
  }

  function showStrengthExercise(id) {
    state.openStrengthExercise = id;
    document.querySelectorAll("[data-strength-exercise]").forEach(function (card) {
      var open = card.dataset.strengthExercise === id;
      card.querySelector("[data-open-strength-exercise]").setAttribute("aria-expanded", String(open));
      card.querySelector("[data-strength-details]").hidden = !open;
      card.querySelector("[data-strength-prescription]").hidden = !open;
      card.querySelector("[data-strength-summary]").hidden = open;
      var formPanel = !open && card.querySelector("[data-form-clip]")?.closest("details");
      if (formPanel) formPanel.open = false;
    });
  }

  function focusStrengthRow(id) {
    var button = document.querySelector('[data-open-strength-exercise="' + id + '"]');
    button?.focus({ preventScroll: true });
    button?.scrollIntoView({ block: "nearest" });
  }

  function highlightNextSet(scroll) {
    var plan = planForDate(state.selectedDate), day = getDay(state.selectedDate);
    var next = nextWorkoutSet(day, plan), target = null;
    var exercises = exercisesForPlan(plan);
    document.querySelectorAll("[data-strength-log]").forEach(function (controls) {
      var id = controls.dataset.strengthLog;
      var exercise = exercises.find(function (item) { return exerciseId(item.name) === id; });
      if (!exercise) return;
      var log = day.exercises[id] || {};
      var card = controls.closest("[data-strength-exercise]");
      var summary = card.querySelector("[data-strength-summary]");
      var progress = strengthSetProgress(exercise, log);
      var finished = Boolean(strengthRowFinished(log, progress));
      var newlyFinished = finished && !card.hasAttribute("data-strength-finished");
      card.toggleAttribute("data-strength-finished", finished);
      summary.textContent = strengthRowSummary(exercise, id, log, progress);
      var values = exercise.name === "Side Plank" ? sidePlankSets(log) : exerciseSets(log, exercise);
      var nextIndex = values.findIndex(function (value) { return !hasStrengthSet(value); });
      controls.querySelectorAll("[data-exercise-set]").forEach(function (input) {
        var index = Number(input.dataset.setIndex);
        var isNext = index === nextIndex, logged = hasStrengthSet(values[index]);
        var row = input.closest(".workout-set-row");
        row.toggleAttribute("data-next-set", isNext);
        row.toggleAttribute("data-logged-set", logged);
        row.querySelector(".set-row-status").textContent = isNext ? "Up next" : logged ? "Logged" : "";
        if (next && id === next.id && index === next.index) target = input;
      });
      controls.querySelector("[data-set-action]").disabled = nextIndex < 0;
      var showEffort = controls.dataset.effortOpened === "true" || strengthEffortVisible(exercise, log);
      controls.querySelector("[data-strength-effort]").hidden = !showEffort;
      controls.querySelector("[data-open-strength-effort]").hidden = showEffort;
      var details = card.querySelector("[data-strength-details]");
      if (newlyFinished && !details.hidden) {
        var moveFocus = details.contains(document.activeElement);
        var nextId = nextWorkoutSet(day, plan, id)?.id ?? null;
        showStrengthExercise(nextId);
        if (moveFocus) focusStrengthRow(nextId ?? id);
      }
    });
    var label = document.getElementById("next-workout-set");
    if (label) label.textContent = next ? "Up next: " + next.label : "";
    var count = document.getElementById("focused-workout-count");
    if (count) {
      var exercises = exercisesForPlan(plan);
      var done = exercises.filter(function (exercise) { return day.exercises[exerciseId(exercise.name)]?.done; }).length;
      count.textContent = done + " of " + exercises.length + " complete";
    }
    if (scroll && target) target.closest(".exercise").scrollIntoView({ block: "start" });
  }

  function renderToday() {
    var iso = state.selectedDate;
    var key = dayKey(iso);
    var plan = planForDate(iso);
    var day = getDay(iso);
    var t = totals(day);
    var next = nextWorkoutSet(day, plan);
    var started = day.cardio?.status === "active" || Object.values(day.exercises).some(function (log) { return log.done || log.reps; });
    var workoutAction = day.workout.completed ? "Review workout" : started ? "Resume workout" : "Start workout";
    var html = header("Daily", formatDate(iso));
    html += '<div class="daily-overview">' + weekStrip();
    html += '<section class="card daily-launch"><div><p class="eyebrow">Selected workout</p><h2>' + esc(plan.title) + '</h2><p class="notification-status">' + esc(next && started ? 'Up next · ' + next.label : plan.subtitle) + '</p></div><button type="button" id="open-workout" class="primary">' + workoutAction + '</button><button type="button" id="quick-log-food" class="secondary">Log food</button></section>';
    if (state.coaching && state.coaching.status === "approved" && DAYS.includes(state.coaching.dateSchedule && state.coaching.dateSchedule[iso]) && state.coaching.dateSchedule[iso] !== key) html += '<div class="notice">This week only · Adjusted workout schedule.</div>';
    html += renderTodayTotals(day, t);

    html += renderMeals(day, t) + renderPendingMeals(iso);
    if (iso <= TODAY || plan.type === "Strength") {
      var savedActivities = Domain.outdoorActivities(day.cardio).map(outdoorLabel);
      var addCardio = plan.type !== "Strength";
      if (!addCardio) savedActivities.push(...savedStrengthDayActivities(day));
      if (addCardio || savedActivities.length) {
        html += '<section class="card">' +
          (addCardio ? '<button type="button" id="log-outdoor-cardio" data-log-outdoor-cardio class="secondary">Log cardio</button>' : '') +
          savedActivities.map(function (label) { return '<p>' + esc(label) + '</p>'; }).join("") + '</section>';
      }
    }
    html += renderDailyWeight(day, iso);
    html += renderPhotos(day, iso) + '</div>';
    html += '<dialog id="workout-area"' + (plan.type === "Strength" ? ' class="strength-workout"' : "") + ' aria-labelledby="workout-dialog-title"><div class="focused-workout-nav"><div><h2 id="workout-dialog-title">' + esc(plan.title) + '</h2><span id="focused-workout-count"></span><span id="workout-sync" role="status"' + (plan.type === "Strength" ? ' class="visually-hidden"' : '') + '>' + esc(state.sync) + '</span></div><button type="button" class="secondary" id="back-to-daily" autofocus>Close</button></div><p id="next-workout-set" class="notification-status"></p>';
    if (plan.type !== "Strength" && plan.type !== "Cardio") html += '<p class="notification-status">' + esc(plan.subtitle) + '</p>';
    html += renderWorkout(day, plan, iso) + '</dialog>';
    html += '<section class="card"><div class="card-head"><div><h2>Day note</h2><p>Energy, sleep, soreness, schedule, or anything I should know</p></div></div>' +
      '<textarea id="day-note" placeholder="Optional note">' + esc(day.workout.notes) + '</textarea></section>';
    return html;
  }

  function renderDailyWeight(day, iso) {
    var helper = '<p class="notification-status">Weigh after the bathroom, before food, drinks or training.</p>';
    if (dayKey(iso) === "Wed") {
      var weekly = renderWeeklyWeighIn(iso);
      return weekly ? '<section class="card"><h2>Daily check-in</h2>' + helper + weekly + '</section>' : '';
    }
    var body = helper + '<p class="notification-status">Weekly weigh in is Wednesday.</p>' +
      '<div class="row wrap"><label class="field">Daily weight, lb<input id="weight" type="number" inputmode="decimal" min="90" max="300" step="0.1" value="' + esc(day.weight) + '"></label></div>' +
      '<label class="weight-timing"><input id="weight-standard" type="checkbox" ' + (day.weightTiming !== "other" ? 'checked' : '') + '> Taken before food, drinks, and exercise</label>';
    return '<details id="daily-weight-details" class="card daily-disclosure"' + (state.openDailyWeightDate === iso ? ' open' : '') + '><summary>Log weight (optional)</summary>' + body + '</details>';
  }

  function statCard(label, value, unit, target) {
    return '<section class="card"><p class="eyebrow">' + esc(label) + '</p><div class="stat">' + esc(value) + ' <small>/ ' + esc(target) + ' ' + esc(unit) + '</small></div>' +
      '<div class="progress-bar"><span style="width:' + pct(value, target) + '%"></span></div></section>';
  }

  function renderTodayTotals(day, t) {
    var protein = Math.round(t.protein);
    var { protein: proteinTarget, proteinMin, proteinMax } = state.data.targets;
    var mealCount = day.meals.length;
    var aboveProteinRange = t.protein > proteinMax;
    var proteinStatus = aboveProteinRange ? "" : t.protein < proteinMin ? Math.ceil(proteinMin - t.protein) + " g to good range" : "In good range";
    if (!aboveProteinRange && t.known.protein < mealCount) proteinStatus = t.known.protein ? "Some meals have no protein value" : "No protein values entered";
    if (proteinStatus) proteinStatus += " · " + proteinMin + " to " + proteinMax + " g";
    var proteinValue = aboveProteinRange ? protein + " g" : (t.known.protein || !mealCount ? protein : "Unknown") + " / " + proteinTarget + " g";

    var calories = Math.round(t.calories);
    var fiber = t.known.fiber ? t.fiber : 0;
    var fiberPartial = t.known.fiber > 0 && t.known.fiber < mealCount;
    var sugarPartial = t.known.addedSugar > 0 && t.known.addedSugar < mealCount;
    var partialNote = fiberPartial && sugarPartial ? "Fiber and added sugar include only meals where they were logged."
      : fiberPartial ? "Fiber includes only meals where it was logged."
      : sugarPartial ? "Added sugar includes only meals where it was logged." : "";
    return '<section class="card daily-nutrition" aria-labelledby="daily-totals-title"><h2 id="daily-totals-title">Today</h2>' +
      renderTodayTotalRow("Protein", proteinStatus, proteinValue, { fill: pct(protein, proteinTarget) }) +
      renderTodayTotalRow("Calories", "logged estimate", calories + " cal", { fill: pct(calories, number(state.data.targets.calories)), css: " calorie-meter" }) +
      renderDailyMeter("Fiber", fiber, 30, "g", { id: "daily-fiber-row", css: fiberNeedsNudge(state.selectedDate, fiber) ? " fiber-nudge" : "" }) +
      renderDailyMeter("Added sugar", t.known.addedSugar ? t.addedSugar : 0, 36, "g", { limit: true }) +
      renderWaterCard(day.water) +
      (partialNote ? '<p class="today-total-note">' + esc(partialNote) + '</p>' : '') + '</section>';
  }

  function renderTodayTotalRow(label, status, value, options) {
    return '<section' + (options.id ? ' id="' + options.id + '"' : '') + ' class="nutrition-stat today-total-row' + (options.css || "") + '">' +
      '<div class="today-total-heading"><p>' + esc(label) + (status ? ' <span>· ' + esc(status) + '</span>' : '') + '</p><strong>' + esc(value) + '</strong>' +
      (options.waterControls ? '<div class="today-water-controls"><button type="button" class="secondary" data-water-step="-1" aria-label="Subtract one glass">−</button><button type="button" class="secondary" data-water-step="1" aria-label="Add one glass">+</button></div>' : '') + '</div>' +
      (options.fill == null ? '' : '<div class="progress-bar"><span style="width:' + options.fill + '%"></span></div>') + '</section>';
  }

  function renderPhotos(day, iso) {
    var official = dayKey(iso) === "Wed";
    var sides = ["front", "side", "back"];
    var count = sides.filter(function (side) { return day.photos[side]; }).length;
    var html = official
      ? '<section class="card"><div class="card-head"><div><h2>Progress photos</h2><p>Optional photos. A checking break is reasonable; saved history stays available.</p></div></div>'
      : '<details id="daily-photo-details" class="card daily-disclosure"' + (state.openDailyPhotosDate === iso ? ' open' : '') + '><summary>Add photo' +
        (count ? ' <span class="notification-status">· ' + count + ' saved</span>' : '') + '</summary>';
    html += '<div class="photos">';
    sides.forEach(function (side) {
      var ref = day.photos[side];
      var revealed = state.revealedPhoto === iso + ":" + side;
      html += '<div class="photo-slot ' + (revealed ? "revealed" : "") + '" data-photo-container="' + side + '">';
      if (ref) {
        html += '<img alt="' + side + ' progress photo" data-photo-ref="' + esc(photoRefValue(ref)) + '"><button class="reveal-photo" data-reveal-photo="' + side + '" aria-pressed="' + revealed + '">' + (revealed ? "Tap to hide" : "Tap to reveal") + '</button><button class="remove-photo" data-remove-photo="' + side + '" aria-label="Remove ' + side + ' photo">×</button>';
      } else {
        html += '<span>+ ' + side + '</span><button data-add-photo="' + side + '" aria-label="Add ' + side + ' photo">Add</button>';
      }
      html += '</div>';
    });
    return html + (official ? '</div></section>' : '</div></details>');
  }

  function photoRefValue(ref) { return typeof ref === "string" ? ref : ref && ref.id ? "r2:" + ref.id : ""; }

  function renderWorkout(day, plan) {
    var todayExercises = exercisesForPlan(plan);
    var done = todayExercises.filter(function (exercise) { return day.exercises[exerciseId(exercise.name)] && day.exercises[exerciseId(exercise.name)].done; }).length;
    var total = todayExercises.length;
    var openId = state.openStrengthExercise === undefined ? nextWorkoutSet(day, plan)?.id : state.openStrengthExercise;
    var html = '<section class="card">' + (plan.type === "Strength" ? "" : '<div class="card-head workout-title"><div><p class="eyebrow">' + esc(plan.type) + '</p><h2>' + esc(plan.title) + '</h2>' + (plan.type === "Cardio" ? "" : '<p>' + esc(plan.subtitle) + '</p>') + '</div><div class="stat" aria-label="' + done + ' of ' + total + '">' + done + '<small>/' + total + '</small></div></div>');
    if (plan.type === "Strength") {
      html += renderEquipmentPrep(day, plan);
      if (/Lower/.test(plan.title)) html += '<details class="recovery-option"><summary>Still very sore? Use the recovery version</summary><p>Use bench support, keep every load the same or lighter, and complete two controlled sets per lower-body exercise. Stop if soreness changes your normal movement or becomes sharp pain.</p></details>';
    }
    if (plan.type === "Cardio") html += renderCardioGuide(day, plan);
    var exercisePosition = 0;
    plan.sections.forEach(function (section) {
      html += '<div class="section-label">' + esc(section.label) + '</div>';
      section.exercises.forEach(function (exercise) {
        exercisePosition++;
        var id = exerciseId(exercise.name);
        var log = day.exercises[id] || {};
        var strength = plan.type === "Strength";
        var name = esc(exercise.displayName || exercise.name);
        var doneCheckbox = '<input type="checkbox" data-exercise-done="' + id + '"' +
          (log.done ? " checked" : "") + ' aria-label="Complete ' + name + '">';
        var logHtml = renderExerciseLog(plan, exercise, id, log);
        if (strength) {
          var open = id === openId, progress = strengthSetProgress(exercise, log);
          html += '<div class="exercise strength-exercise" data-strength-exercise="' + id + '"' +
            (strengthRowFinished(log, progress) ? ' data-strength-finished' : '') + '><div class="exercise-main">' +
            '<label class="strength-done-target">' + doneCheckbox + '</label>' +
            '<button type="button" class="exercise-copy strength-exercise-toggle" data-open-strength-exercise="' + id +
            '" aria-expanded="' + open + '" aria-controls="strength-details-' + id + '">' +
            '<span class="exercise-name-row"><span class="exercise-name">' + name + '</span><span class="exercise-count">' +
            exercisePosition + '/' + total + '</span></span><span class="exercise-prescription" data-strength-prescription' +
            (open ? '' : ' hidden') + '>' + esc(exercise.prescription + (exercise.strengthTempo ? ' · ' + exercise.strengthTempo : '')) + '</span><span class="exercise-prescription" data-strength-summary' +
            (open ? ' hidden' : '') + '>' + esc(strengthRowSummary(exercise, id, log, progress)) + '</span></button></div>' +
            '<div id="strength-details-' + id + '" data-strength-details' + (open ? '' : ' hidden') + '>' + logHtml + '</div></div>';
        } else {
          var showPrescription = plan.type !== "Cardio" || plan.outdoorTrial;
          html += '<div class="exercise"><div class="exercise-main">' + doneCheckbox +
            '<div class="exercise-copy"><div class="exercise-name-row"><div class="exercise-name">' + name +
            equipmentBadge(exercise) + '</div></div>' + (showPrescription ? '<div class="exercise-prescription">' + esc(exercise.prescription) + '</div>' : '') + '</div></div>' +
            logHtml + exerciseGuide(exercise) + '</div>';
        }
      });
    });
    if (plan.type === "Recovery" && plan.sections.some(function (section) { return section.exercises.some(function (exercise) { return exercise.name === "Easy Walk"; }); })) html += renderTreadmillResult(day);
    html += '<label class="field">Session effort<select id="session-rating"><option value="">Choose after training</option>';
    ["Easy", "Solid", "Hard", "Brutal"].forEach(function (rating) { html += '<option ' + (day.workout.rating === rating ? "selected" : "") + '>' + rating + '</option>'; });
    html += '</select></label><p class="notification-status">Set entries are timestamped automatically when you log them.</p></section>';
    return html;
  }

  function equipmentBadge(exercise) {
    if (!exercise.equipment || exercise.equipment.type !== "dumbbell") return "";
    var count = exercise.equipment.dumbbells;
    return '<span class="equipment-badge" aria-label="' + count + ' dumbbell' + (count === 1 ? '' : 's') + '">' + (count === 1 ? '🏋️ ×1' : '🏋️ 🏋️') + '</span>';
  }

  function strengthHandleWeight(exercise) {
    return Domain.numeric(exercise.equipment.handleWeightLb) ?? DUMBBELL_HANDLE_WEIGHT;
  }

  function strengthPlateOption(exercise, weight) {
    var handle = strengthHandleWeight(exercise);
    var equivalent = number(weight) - handle + DUMBBELL_HANDLE_WEIGHT;
    return LOAD_OPTIONS.find(function (option) { return Math.abs(option.weight - equivalent) < 0.000001; });
  }

  function renderEquipmentPrep(day, plan, previewId, previewWeight) {
    var plates = {}, unavailable = [];
    exercisesForPlan(plan).forEach(function (exercise) {
      if (!exercise.equipment || exercise.equipment.type !== "dumbbell") return;
      var id = exerciseId(exercise.name), log = day.exercises[id] || {};
      var weight = id === previewId ? previewWeight : number(log.load) || recommendedLoad(exercise, id);
      var option = strengthPlateOption(exercise, weight);
      if (option) option.plates.forEach(function (plate) { plates[plate] = true; });
      else unavailable.push(exercise.displayName || exercise.name);
    });
    var plateList = Object.keys(plates).map(Number).sort(function (a, b) { return a - b; }).join(" · ");
    return '<div class="equipment-prep"><strong>Plates:</strong> <span>' + esc(plateList ? plateList + " lb" : "none") +
      '</span>' + (unavailable.length ? ' <span>Cannot build the selected weight for ' + esc(unavailable.join(", ")) + ' with your plates.</span>' : '') + '</div>';
  }

  function strengthHistoryEntries(exercise, id) {
    return Object.keys(state.data.days || {}).filter(function (date) { return date < state.selectedDate; }).sort().reverse().flatMap(function (date) {
      var logs = state.data.days[date].exercises || {};
      var log = logs[id] || logs[exercise.historyAlias];
      if (!log) return [];
      var sets = exercise.name === "Side Plank" ? sidePlankSets(log) :
        Array.isArray(log.sets) && log.sets.length ? log.sets : String(log.reps || "").split(/[,/]/);
      var entered = sets.some(function (value) { return String(value ?? "").trim() !== ""; });
      if (!entered && !log.done && !log.loadFeel) return [];
      var parts = [];
      var weighted = exercise.equipment?.type === "dumbbell" || isTotalLoad(exercise);
      var load = weighted && number(log.load) > 0 ? number(log.load) : null;
      if (weighted) parts.push(load != null ? load + " lb" : "load not logged");
      if (entered) {
        var values = sets.map(function (value) { return String(value ?? "").trim() || "blank"; });
        parts.push(values.join("/") + (/sec|second/i.test(exercise.prescription) ? " sec" : ""));
      } else parts.push("reps not logged");
      var effort = log.loadFeel === "too-light" ? "slightly-easy" : log.loadFeel === "too-heavy" ? "too-hard" : log.loadFeel;
      parts.push(strengthEffortLabel(effort) || "effort not rated");
      return [{date: date, load: load, summary: parts.join(", ")}];
    });
  }

  var STRENGTH_FORM_CHECKS = {
    "seated-dumbbell-shoulder-press": {
      avoid: "Elbows flared straight out to the sides, in line with the shoulders.",
      cue: "Elbows slightly in front of the body (about 30 degrees), dumbbells stacked over the elbows, press up and slightly in.",
      stills: "shoulder",
      alt: ["Seated press with elbows flared wide", "Seated press with elbows slightly forward and dumbbells stacked over them"]
    },
    "dumbbell-lateral-raise": {
      avoid: "Locked straight arms, shrugging the traps.",
      cue: "Soft bend in the elbows, slight forward lean, arms a little in front of the body, lead with the elbows, stop at shoulder height.",
      stills: "lateral",
      alt: ["Lateral raise with straight arms lifted above the shoulders", "Lateral raise at shoulder height with the arms slightly forward"]
    },
    "dumbbell-flat-bench-press": {
      avoid: "Elbows flared to 90 degrees from the torso.",
      cue: "Elbows tucked about 45 degrees, lower toward the lower chest, forearms vertical, shoulder blades pinned back.",
      stills: "flat",
      alt: ["Flat bench press at the bottom with elbows flared", "Flat bench press at the bottom with elbows tucked toward the torso"]
    },
    "incline-dumbbell-bench-press": {
      avoid: "Elbows flared to 90 degrees from the torso.",
      cue: "Elbows tucked about 45 degrees, lower toward the upper chest, shoulder blades pinned back.",
      stills: "incline-press",
      feel: "As you lower the dumbbells, you may feel a stretch across your upper chest, below your collarbones. As you press, feel that area tighten while your front shoulders and triceps help move the weights.",
      muscles: "Upper chest (clavicular pecs), front delts, and triceps.",
      alt: ["Incline press at the bottom with elbows flared", "Incline press at the bottom with elbows closer to the torso"]
    },
    "chest-supported-dumbbell-row": {
      avoid: "Pulling the dumbbells straight up.",
      cue: "Keep your chest on the bench and pull the dumbbells in a slight arc toward your hips.",
      stills: "chest-supported-row",
      feel: "As you drive your elbows back toward your hips, look for tension along the sides of your back, just below your armpits. Near the top, you may also feel the muscles between your shoulder blades tighten. Your biceps help, especially as your elbows bend.",
      muscles: "Lats, rhomboids, middle traps, rear delts, and biceps.",
      alt: ["Chest-supported row with a straight vertical dumbbell path", "Chest-supported row with the dumbbell path curving toward the hips"]
    },
    "incline-rear-delt-raise": {
      avoid: "Shrugging or squeezing your shoulder blades together as you raise the weights.",
      cue: "Keep your shoulders down and sweep the dumbbells out to the sides with a soft bend in your elbows.",
      stills: "rear-delt-raise",
      feel: "Look for effort at the backs of your shoulders as your arms sweep out wide. It may be clearest near the top and on the way down. Some upper-back effort is normal. If you mainly feel your neck working, check whether your shoulders are creeping toward your ears.",
      muscles: "Rear delts, with help from the middle traps and rhomboids.",
      alt: ["Rear delt raise with the upper back highlighted as the shoulders pull together", "Rear delt raise with both arms sweeping wide and elbows slightly bent"]
    },
    "dumbbell-hammer-curl": {
      avoid: "Letting your wrist bend back during the curl.",
      cue: "Keep your wrist in line with your forearm.",
      stills: "hammer-curl",
      stillSizes: [[372, 507], [372, 507]],
      clipSize: [304, 530],
      feel: "Feel the front and outer part of your upper arm tighten as you curl, with some work along the thumb side of your forearm. You can feel both on the way down as you control the weight.",
      muscles: "Biceps, brachialis, and brachioradialis.",
      alt: ["Side view of a hammer curl with the wrist bent back", "Side view of a hammer curl with the wrist in line with the forearm"]
    },
    "overhead-dumbbell-triceps-extension": {
      avoid: "Elbows drifting out wide or upper arms moving.",
      cue: "Elbows point up and stay close to your head; only the forearms move."
    },
    "lying-dumbbell-triceps-extension": {
      avoid: "Letting your upper arms swing back.",
      cue: "Keep your upper arms mostly steady and bend at the elbows.",
      stills: "triceps-extension",
      stillFormat: "png",
      stillSizes: [[1316, 736], [1308, 744]],
      clipSize: [600, 412],
      feel: "As the dumbbells lower beside your head, you may feel a gentle stretch along the backs of your upper arms. Feel that same area tighten as you straighten your elbows. Keep your upper arms mostly steady so the movement comes from bending and straightening at the elbows.",
      muscles: "Triceps brachii, including all three heads.",
      alt: ["Lying triceps extension with the upper arms swung back toward the bench", "Lying triceps extension with the upper arms held up as the elbows bend"]
    },
    "barbell-hip-thrust": {
      avoid: "Arching your lower back to finish the lift.",
      cue: "Keep your ribs down and pause with your hips lifted. The clip shows a dumbbell. For your setup, use a padded barbell across your hip crease.",
      stills: "hip-thrust",
      stillSizes: [[360, 682], [360, 682]],
      clipSize: [540, 1024],
      feel: "Feel both glutes tighten as you drive your hips up, especially during the pause at the top. Your hamstrings may help, and your abs brace to keep your ribs from lifting. If you mainly feel your lower back working, check whether you are arching to get higher.",
      muscles: "Gluteus maximus, with help from the hamstrings and abdominal muscles.",
      alt: ["Dumbbell hip thrust with the ribs lifted and the lower back arched at the top", "Dumbbell hip thrust with ribs down and hips extended at the top"]
    },
    "reverse-crunch": {
      avoid: "Swinging your legs to lift your hips.",
      cue: "Keep your knees bent at about the same angle as you curl your tailbone off the floor and lower slowly.",
      stills: "reverse-crunch",
      stillSizes: [[480, 326], [480, 326]],
      clipSize: [640, 434],
      feel: "As you breathe out and curl your pelvis toward your ribs, look for your abs to tighten below your belly button. Keep that tension as you lower your hips slowly. You may also feel the fronts of your hips working to hold your legs up.",
      muscles: "Rectus abdominis, with the obliques helping to steady your trunk and the hip flexors helping to support your legs.",
      alt: ["Reverse crunch using a leg swing to lift the hips", "Reverse crunch showing the pelvis curling off the floor"]
    },
    "farmer-s-carry": {
      avoid: "Hunching or swaying as you walk with the weights.",
      cue: "Stand tall with a dumbbell in each hand and take short, steady steps. Turn slowly on your short lane or march in place.",
      stills: "farmers-carry",
      stillSizes: [[360, 678], [360, 678]],
      clipSize: [540, 1018],
      feel: "You may notice your fingers and forearms first as you hold the dumbbells. Feel the sides of your waist brace each time a foot lifts, with your upper back helping keep the weights steady at your sides.",
      muscles: "Forearm grip muscles, upper trapezius, obliques, and spinal erectors.",
      alt: ["Farmer’s Carry with two dumbbells and a hunched upper body", "Farmer’s Carry with two dumbbells and a tall, steady posture"]
    }
  };

  function renderStrengthFormCheck(id) {
    var check = STRENGTH_FORM_CHECKS[id];
    if (!check) return "";
    var stills = check.stills ? '<div class="strength-form-stills"' + (check.feel ? ' hidden' : '') + '>' + ["avoid", "do"].map(function (kind, index) {
      var icon = index === 0 ? "❌" : "✅", label = index === 0 ? "Avoid" : "Do";
      var [width, height] = check.stillSizes?.[index] || [360, 640];
      var file = check.stills + '-' + kind + '.' + (check.stillFormat || 'jpg');
      return '<figure><figcaption><span aria-hidden="true">' + icon + '</span> ' + label +
        '</figcaption><img src="./form-check/' + file + '" alt="' + esc(check.alt[index]) +
        '" width="' + width + '" height="' + height + '" loading="lazy" decoding="async"></figure>';
    }).join("") + '</div>' : "";
    if (check.feel) {
      var [clipWidth, clipHeight] = check.clipSize || [432, 842];
      return '<details class="strength-form-check"><summary>Form check</summary><div class="strength-form-clip-body">' +
        '<video class="strength-form-clip" data-form-clip="./form-check/' + check.stills + '.mp4" width="' + clipWidth +
        '" height="' + clipHeight + '" controls muted loop playsinline preload="none" aria-label="' +
        esc("Avoid and Do form demo. Avoid: " + check.avoid) + '"></video>' + stills +
        '<p><strong>Feel it</strong> ' + esc(check.feel) + '</p>' +
        '<p><strong>Check your rep</strong> ' + esc(check.cue) + '</p>' +
        '<p><strong>Muscles worked</strong> ' + esc(check.muscles) + '</p></div></details>';
    }
    return '<details class="strength-form-check"><summary>Form check</summary><div class="strength-form-cues">' +
      '<p><span aria-hidden="true">❌</span><span><strong>Avoid:</strong> ' + esc(check.avoid) + '</span></p>' +
      '<p><span aria-hidden="true">✅</span><span><strong>Do:</strong> ' + esc(check.cue) + '</span></p>' +
      stills + '</div></details>';
  }

  function renderStrengthMore(exercise, entries, reason, setup) {
    var weightWords = /\d\s*[-–—]?\s*(?:lbs?|pounds?)\b/i;
    var note = (exercise.coachingNote || "").split(/(?<=[.!?])\s+/).map(function (sentence) {
      if (!weightWords.test(sentence)) return sentence;
      var cue = sentence.match(/(?:[,;]\s*|\s+and\s+)((?:keep|use|avoid|pause|lower|lift|stop|brace|focus|stay|finish)\b.*)$/i)?.[1];
      return cue && !weightWords.test(cue) ? cue.charAt(0).toUpperCase() + cue.slice(1) : "";
    }).filter(Boolean).join(" ").trim();
    note = [note, exercise.progressionNote].filter(Boolean).join(" ");
    var url = "https://www.google.com/search?q=" + encodeURIComponent("site:acefitness.org " + exercise.name + " exercise demonstration");
    var history = entries.length ? '<ul class="strength-history">' + entries.map(function (entry) {
      return '<li><strong>' + esc(formatDate(entry.date, {month: "short", day: "numeric", year: "numeric"})) +
        '</strong> · ' + esc(entry.summary) + '</li>';
    }).join("") + '</ul>' : '<p>No earlier result recorded.</p>';
    return '<details class="form-guide strength-more"><summary>More</summary>' +
      (reason ? '<p class="strength-reason">' + esc(reason) + '</p>' : '') +
      (setup ? '<p class="strength-setup">' + esc(setup) + '</p>' : '') +
      (note ? '<div class="exercise-coaching"><strong>Coach note</strong><span>' + esc(note) + '</span></div>' : '') +
      '<div class="strength-form-guide"><strong>Form guide</strong><p>' + esc(exercise.tip) +
      '</p><a href="' + url + '" target="_blank" rel="noopener noreferrer">Find a verified ACE demonstration ↗</a></div>' +
      '<div class="strength-form-guide"><strong>Full history</strong>' + history + '</div></details>';
  }

  function renderStrengthLoadGuide(exercise, weight, lastLoad) {
    var both = exercise.equipment.dumbbells === 2;
    var direction = lastLoad != null && weight !== lastLoad
      ? " (" + (weight > lastLoad ? "up" : "down") + " from " + lastLoad + ")" : "";
    var option = strengthPlateOption(exercise, weight);
    var plates = option ? "Plates each end: " + (option.plates.join(" + ") || "none") : "Cannot build this weight with your plates.";
    return '<div class="load-guide"><strong>' + esc(weight) + (both ? ' lb each' : ' lb, one dumbbell') +
      '<small>' + esc(direction) + '</small></strong><span>' + esc(plates) + '</span></div>';
  }

  function isTotalLoad(exercise) {
    return ["barbell", "kettlebell"].includes(exercise?.equipment?.type);
  }

  function initialExerciseLoad(exercise, id, date) {
    if (exercise?.equipment?.type === "dumbbell") return recommendedLoad(exercise, id, date);
    return isTotalLoad(exercise) ? null : exercise?.equipment?.start;
  }

  function renderStrengthLog(plan, exercise, id, log) {
    var entries = strengthHistoryEntries(exercise, id);
    var recommendation = "", picker = "", reason = null, setup = null;
    if (exercise.equipment?.type === "dumbbell") {
      var target = state.selectedDate >= "2026-11-18" ? strengthTarget(exercise, id, state.selectedDate) : null;
      var recommended = target ? target.adjustedLoadLb : recommendedLoad(exercise, id);
      var selected = number(log.load) || recommended;
      var both = exercise.equipment.dumbbells === 2;
      var lastLoad = entries[0]?.load;
      recommendation = renderStrengthLoadGuide(exercise, selected, lastLoad);
      if (selected === recommended && target) {
        reason = target.reason || (selected === lastLoad && selected !== (target.publishedLoadLb ?? exercise.equipment.start)
          ? "Carried over from your last session." : null);
      }
      var handle = strengthHandleWeight(exercise);
      setup = (both ? "Make both dumbbells identical. " : "Use one dumbbell. ") + "Handle + collars assumed approximately " + handle + " lb.";
      var weights = LOAD_OPTIONS.filter(function (option) { return option.plates.length; }).map(function (option) {
        return option.weight - DUMBBELL_HANDLE_WEIGHT + handle;
      }).filter(function (weight) { return !exercise.loadCap || weight <= exercise.loadCap; });
      if (!weights.includes(selected)) weights.push(selected);
      var options = weights.map(function (weight) {
        return '<option value="' + esc(weight) + '" ' + (weight === selected ? "selected" : "") +
          '>' + esc(weight) + ' lb</option>';
      }).join("");
      picker = '<label class="field strength-load-picker">Used:<select aria-label="Load used" data-exercise-load="' + id +
        '" data-strength-weight>' + options + '<option value="custom">Enter weight…</option></select></label>';
    } else if (isTotalLoad(exercise)) {
      var total = Domain.numeric(log.load);
      recommendation = '<div class="load-guide"><strong>' + esc(total ?? exercise.equipment.start) + ' lb total' +
        (total == null ? ' starting point' : '') + '</strong></div>';
      picker = '<label class="field strength-load-picker">Used:<input type="number" inputmode="decimal" min="0.1" step="any" max="' +
        esc(exercise.equipment.max) + '" aria-label="Total load used in pounds" data-exercise-load="' + esc(id) + '" placeholder="' + esc(exercise.equipment.start) + '" value="' + esc(total) + '"></label>';
    } else if (exercise.equipment?.type === "bodyweight" && !exercise.fixedLoad) {
      var variations = ["Floor push-up", "Incline push-up", "Knee push-up", "Weighted push-up"];
      if (exercise.tempoPushUp) variations.push("Feet on bench");
      var chosen = log.load || exercise.equipment.start;
      picker = '<label class="field strength-load-picker">Variation<select data-exercise-load="' + id + '">' + variations.map(function (variation) {
        return '<option ' + (variation === chosen ? "selected" : "") + '>' + variation + '</option>';
      }).join("") + '</select></label>';
    }
    var addSet = '<button type="button" class="ghost add-set" ' +
      (exercise.name === "Side Plank" ? "data-add-side-plank-set" : "data-add-set") + '="' + id + '">+ Add set</button>';
    var lastTime = entries.length ? '<p class="strength-last-time"><strong>Last time:</strong> ' + esc(entries[0].summary) + '</p>' : '';
    return recommendation + renderStrengthFormCheck(id) + lastTime + '<div class="strength-log-row" data-strength-log="' + id + '">' +
      renderTimedExerciseTimer(plan, exercise, id) + renderSetInputs(exercise, id, log) +
      '<div class="strength-log-meta">' + picker + addSet + '</div>' + renderEffortButtons(exercise, id, log) +
      '</div>' + renderStrengthMore(exercise, entries, reason, setup);
  }

  function editStrengthWeight(select) {
    var id = select.dataset.exerciseLoad, date = state.selectedDate;
    var plan = planForDate(date), day = getDay(date);
    var exercise = exercisesForPlan(plan).find(function (item) { return exerciseId(item.name) === id; });
    var lastLoad = strengthHistoryEntries(exercise, id)[0]?.load;
    var selected = number(day.exercises[id]?.load) || recommendedLoad(exercise, id);
    var card = select.closest(".strength-exercise");
    var dialog = card.closest("dialog");
    var input = document.createElement("input");
    input.type = "number";
    input.inputMode = "decimal";
    input.step = "any";
    input.setAttribute("aria-label", "Enter weight used in pounds");
    select.hidden = true;
    select.after(input);
    function preview(weight) {
      card.querySelector(".load-guide").outerHTML = renderStrengthLoadGuide(exercise, weight, lastLoad);
      dialog.querySelector(".equipment-prep").outerHTML = renderEquipmentPrep(day, plan, id, weight);
      var reason = card.querySelector(".strength-reason");
      if (reason) reason.hidden = weight !== selected;
    }
    input.addEventListener("input", function () {
      var weight = Domain.numeric(input.value);
      preview(weight > 0 ? weight : selected);
    });
    input.addEventListener("blur", function () {
      var weight = Domain.numeric(input.value);
      if (weight > 0 && (!exercise.loadCap || weight <= exercise.loadCap) && weight !== selected && date === state.selectedDate) {
        updateExercise(id, "load", String(weight));
      } else {
        input.remove();
        select.value = String(selected);
        select.hidden = false;
        preview(selected);
      }
    }, {once: true});
    input.addEventListener("keydown", function (event) {
      if (event.key !== "Enter" && event.key !== "Escape") return;
      event.preventDefault();
      if (event.key === "Escape") input.value = "";
      input.blur();
    });
    input.focus();
  }

  function renderExerciseLog(plan, exercise, id, log) {
    if (plan.type === "Strength") return renderStrengthLog(plan, exercise, id, log);
    var coaching = renderExerciseCoaching(exercise, false, plan.type === "Cardio");
    if (plan.type === "Recovery") return renderExerciseHistory(plan, exercise, id) + coaching + '<div class="exercise-log">' + (log.load ? '<p class="previous-load">Earlier entry: ' + esc(log.load) + '</p>' : '') + '<label class="field">' + (exercise.name === "Easy Walk" ? "Walk notes (optional)" : "Notes (optional)") + '<input data-exercise-reps="' + id + '" value="' + esc(log.reps || "") + '" placeholder="Optional"></label></div>';
    var placeholder = plan.outdoorTrial ? "Example: 4 jogs, effort 3/10" : "Example: incline 5 felt right";
    return coaching + '<div class="exercise-log"><label class="field">Adjustments made<input data-exercise-load="' + id + '" value="' + esc(log.load || "") + '" placeholder="' + placeholder + '"></label></div>';
  }

  function renderExerciseHistory(plan, exercise, id) {
    if (exercise.historyAlias && !previousExerciseLog(id, state.selectedDate)) id = exercise.historyAlias;
    var weekStart = startOfWeek(state.selectedDate), previousWeekStart = addDays(weekStart, -7);
    var previous = previousExerciseLog(id, weekStart);
    var lastWeek = previous && previous.iso >= previousWeekStart;
    if (!lastWeek) previous = previousExerciseLog(id, state.selectedDate);
    if (!previous) return '<div class="exercise-history">No entry last week · No earlier result recorded.</div>';
    var log = previous.log, parts = [];
    var previousPlan = typeof planForDate === "function" ? planForDate(previous.iso) : null;
    var previousExercise = previousPlan && typeof exercisesForPlan === "function" ? exercisesForPlan(previousPlan).find(function (item) { return exerciseId(item.name) === id; }) : null;
    var previousEquipment = previousExercise ? previousExercise.equipment : exercise.equipment;
    if (log.load) parts.push(previousEquipment && previousEquipment.type === "dumbbell" ? log.load + " lb " + (previousEquipment.dumbbells === 2 ? "each" : "on one dumbbell") : String(log.load));
    if (exercise.name === "Side Plank" && (log.reps || log.sets)) {
      parts.push(sidePlankSets(log).map(function (value, index) { return "Set " + (Math.floor(index / 2) + 1) + " " + (index % 2 ? "right" : "left") + ": " + (value || "—") + " sec"; }).join(" · "));
    } else if (plan.type === "Strength" && (log.reps || log.sets)) {
      var values = Array.isArray(log.sets) ? log.sets : String(log.reps).split(/[,/]+/);
      parts.push(values.map(function (value) { return String(value == null ? "" : value).trim() || "—"; }).join(" / ") + (/sec|second/i.test(exercise.prescription) ? " sec" : " reps"));
    } else if (log.reps) {
      if (plan.type === "Cardio" && !parts.length) return "";
      parts.push(String(log.reps) + (plan.type === "Cardio" ? " min" : ""));
    }
    if (!parts.length) parts.push(log.done ? "Completed · amounts not recorded" : "Amounts not recorded");
    return '<div class="exercise-history"><strong>' + (lastWeek ? 'Last week' : 'No entry last week · Last recorded') + ' · ' + esc(formatDate(previous.iso, { month: "short", day: "numeric" })) + '</strong><span>' + esc(parts.join(" · ")) + '</span></div>';
  }

  function sidePlankSets(log) {
    var sets;
    if (Array.isArray(log.sets)) sets = log.sets.map(function (value) { return String(value == null ? "" : value); });
    else {
      var legacy = String(log.reps || "").split(/[,/]+/).map(function (value) { return value.trim(); }).filter(Boolean);
      sets = legacy.length === 2 ? [legacy[0], legacy[0], legacy[1], legacy[1]] : legacy;
    }
    while (sets.length < 4) sets.push("");
    if (sets.length % 2) sets.push("");
    return sets;
  }

  function timedExerciseOptions(exercise) {
    if (exercise?.timerSeconds?.length) return exercise.timerSeconds;
    if (!exercise || !/sec|second/i.test(exercise.prescription || "")) return [];
    var values = (exercise.prescription.match(/\d+/g) || []).map(Number).filter(function (value) { return value >= 10 && value <= 180; });
    if (!values.length) return [30];
    var low = Math.min.apply(Math, values), high = Math.max.apply(Math, values);
    return low === high ? [low] : [low, Math.round((low + high) / 2), high].filter(function (value, index, list) { return list.indexOf(value) === index; });
  }

  function renderTimedExerciseTimer(plan, exercise, id) {
    if (plan.type !== "Strength") return "";
    var options = timedExerciseOptions(exercise);
    if (!options.length) return "";
    var timer = state.exerciseTimer?.id === id && state.exerciseTimer.date === state.selectedDate ? state.exerciseTimer : null;
    var selected = timer ? timer.duration : options[0];
    var remaining = timer ? timer.remaining : selected;
    return '<div class="exercise-timer"><div><span class="timer-label">Stopwatch</span><strong data-timer-display="' + id + '">' + formatTimer(remaining) + '</strong></div><select data-timer-duration="' + id + '" aria-label="Timer length for ' + esc(exercise.name) + '">' + options.map(function (seconds) { return '<option value="' + seconds + '" ' + (selected === seconds ? "selected" : "") + '>' + seconds + ' sec</option>'; }).join("") + '</select><button type="button" class="primary" data-timer-start="' + id + '">' + (timer && timer.running ? "Pause" : timer && timer.remaining > 0 && timer.remaining < timer.duration ? "Resume" : "Start") + '</button><button type="button" class="ghost" data-timer-reset="' + id + '">Reset</button></div>';
  }

  function formatTimer(seconds) {
    seconds = Math.max(0, Math.ceil(number(seconds)));
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
  }

  function renderCardioGuide(day, plan) {
    var duration = cardioDuration(plan);
    var active = day.cardio && day.cardio.status === "active";
    var complete = day.cardio && day.cardio.status === "complete";
    var segments = cardioSegmentsFor(plan), html = "";
    if (segments.length) {
      html += '<p class="cardio-summary">' + esc(cardioWorkoutSummary(segments, plan.outdoorTrial)) +
        '</p><details class="cardio-steps"><summary class="button secondary"><span>Show all steps</span><span>Hide all steps</span></summary>';
      if (plan.walkOnlyAvailable) html += '<p class="notice cardio-coaching">Keep full-sentence conversation, around 3–4/10 effort. Starting speeds are suggestions; slow down as needed. Stop jogging for pain or a changed stride. If unusually tired, use walking or rest.</p>';
      html += '<div class="cardio-timeline">';
      segments.forEach(function (segment) {
        html += '<div class="cardio-step' + (segment.automatic ? ' automatic' : '') + '"><time>' + cardioMinuteLabel(segment.start) + '–' + cardioMinuteLabel(segment.end) + ' min</time><div><strong>' + esc(cardioSettingLabel(segment, plan.outdoorTrial)) + '</strong><span>' + esc(plan.outdoorTrial ? "Keep full-sentence conversation; walk more slowly whenever needed." : segment.cue) + '</span></div></div>';
      });
      html += '</div></details>';
    }
    html += plan.locationChoice ? '<div class="cardio-mode" role="group" aria-label="Cardio location">' + [
      { value: "treadmill", label: "Treadmill" }, { value: "outdoors", label: "Outdoors" }
    ].map(function (choice) {
      var selected = choice.value === (plan.outdoorTrial ? "outdoors" : "treadmill");
      return '<button type="button" data-cardio-location="' + choice.value + '" aria-pressed="' + selected + '" class="' + (selected ? "active" : "") + '" ' + (cardioLocationLocked(state.selectedDate) ? "disabled" : "") + '>' + choice.label + '</button>';
    }).join("") + '</div>' : '';
    html += renderCardioStartChoices(plan, duration, active, complete);
    if (plan.outdoorTrial) {
      var result = day.cardio && day.cardio.result || {};
      var savedRoute = day.cardio?.priorOutdoorRoute;
      if (state.selectedDate >= FIRST_WEEKLY_WEIGH_IN) {
        if (Domain.cardioResultLocation(day.cardio) === "outdoors") savedRoute = day.cardio.result;
        var route = savedRoute ? '<p>Previously recorded route · ' + esc(savedRoute.durationMinutes ?? "Unknown") +
          ' min · ' + esc(savedRoute.distanceMiles ?? "Unknown") + ' mi</p>' : '';
        var logButton = state.selectedDate <= TODAY ? '<button type="button" class="secondary" data-log-outdoor-cardio>Log cardio</button>' : '';
        return html + '<p class="notice">Use your own timer outdoors and follow the times above.</p>' + route + logButton + renderRaceRunWalkCheck(day, plan);
      }
      return html + renderCardioWarnings(result) + '<p class="notice">Use your own timer outdoors and follow the times above. Choose a route you can shorten and turn back when needed.</p><div class="treadmill-result"><strong>Route result</strong><div class="treadmill-fields"><label>Recorded total, min<input data-cardio-result="durationMinutes" type="number" min="0.1" step="0.1" value="' + esc(result.durationMinutes == null ? "" : result.durationMinutes) + '"></label><label>Distance, mi<input data-cardio-result="distanceMiles" type="number" min="0" step="0.01" value="' + esc(result.distanceMiles == null ? "" : result.distanceMiles) + '"></label></div><small>Record elapsed time, including walk intervals and pauses. Keep travel to the route separate.</small></div>';
    }
    if (!complete) {
      html += '<div class="cardio-controls"><button class="primary" id="start-cardio" ' + (active ? "disabled" : "") + '>' + (active ? "Session alerts active" : "Start " + duration + "-minute session") + '</button>';
      if (active) html += '<button class="secondary" id="cancel-cardio">Cancel alerts</button>';
      html += '</div><p class="notification-status">' + (state.notificationEnabled ? "You can switch to YouTube—push alerts will tell you every incline and speed change." : "Enable notifications first so alerts can reach you while YouTube is open.") + '</p>';
    }
    if (state.cardioCountdown && state.cardioCountdown.date === state.selectedDate) html += renderCardioCountdown();
    html += renderRaceRunWalkCheck(day, plan);
    html += renderTreadmillResult(day, plan);
    return html;
  }

  function cardioChecklistRow(id, label, checked, disabled) {
    return '<label class="cardio-check-row"><input id="' + id + '" type="checkbox"' +
      (checked ? ' checked' : '') + (disabled ? ' disabled' : '') + '><span>' + label + '</span></label>';
  }

  function renderRaceRunWalkCheck(day, plan) {
    var iso = state.selectedDate;
    if (!plan.raceRunWalk || iso > TODAY || day.cardio?.status === "active" || state.cardioStartingDate === iso || state.cardioCountdown?.date === iso) return "";
    var check = day.cardio?.raceRunWalk || {};
    function choice(field, label, pairs, disabled) {
      return '<label class="field">' + esc(label) + '<select data-race-run-check="' + field + '"' + (disabled ? ' disabled' : '') + '>' +
        pairs.map(function ([value, text]) {
          return '<option value="' + value + '"' + ((check[field] || "") === value ? ' selected' : '') + '>' + esc(text) + '</option>';
        }).join("") + '</select></label>';
    }
    return '<details class="cardio-option-details"><summary>Shin check-in</summary>' +
      choice("during", "During the run", [["", "Not recorded"], ["clear", "All jogs finished, no shin pain"], ["pain", "Shin pain"], ["shortened", "Jogging shortened or skipped"]].filter(function ([value]) { return value !== "clear" || !plan.walkOnlyEnabled; })) +
      choice("morning", "The next morning", [["", "Not recorded"], ["clear", "No shin pain"], ["pain", "Shin pain"]], iso >= TODAY) +
      (iso >= TODAY ? '<p class="notification-status">Reopen this workout tomorrow morning to log how your shins feel.</p>' : '') +
      (plan.raceRunWalk.checkNewShoes ? cardioChecklistRow("race-run-new-shoes", "I wore my new running shoes", check.newShoes, false) : "") +
      '</details>';
  }

  function saveRaceRunWalkCheck(field, value) {
    var iso = state.selectedDate, plan = planForDate(iso), target = plan.raceRunWalk;
    var cardioLog = state.data.days[iso]?.cardio;
    if (!target || iso > TODAY || cardioLog?.status === "active" || state.cardioStartingDate === iso || state.cardioCountdown?.date === iso) return;
    if (field === "during" && (!["", "clear", "pain", "shortened"].includes(value) || value === "clear" && plan.walkOnlyEnabled)) return;
    if (field === "morning" && (iso >= TODAY || !["", "clear", "pain"].includes(value))) return;
    if (field === "newShoes" && !target.checkNewShoes) return;
    getDay(iso).cardio.raceRunWalk = {step: target.step, speed: target.speed, ...cardioLog?.raceRunWalk, [field]: value};
    queueSave(false);
  }

  function renderCardioStartChoices(plan, duration, active, complete) {
    var html = "", locked = cardioLocationLocked(state.selectedDate);
    if (plan.expressSegments) {
      var fullDuration = plan.cardioSegments?.at(-1)?.end ?? duration;
      var expressDuration = plan.expressSegments.at(-1)?.end ?? 0;
      html += '<div class="cardio-mode"><button type="button" data-cardio-mode="full" class="' + (state.cardioMode === "full" ? "active" : "") + '">Full · ' + fullDuration + ' min</button><button type="button" data-cardio-mode="express" class="' + (state.cardioMode === "express" ? "active" : "") + '">Express · ' + expressDuration + ' min</button></div>';
    }
    var target = plan.scheduledRunWalkTarget ? '<span class="cardio-check-target"><strong>Scheduled target:</strong> ' +
      esc(plan.scheduledRunWalkTarget.label) + ' · subject to recovery checks</span>' : "";
    if (plan.progressionConfirmation) {
      html += cardioChecklistRow("cardio-progression-ready", esc(plan.progressionConfirmation.label) + target,
        plan.progressionConfirmation.ready, locked);
    } else if (target) html += target;
    if (plan.runWalkProgression) {
      var progression = plan.runWalkProgression;
      html += '<label class="field">Confirmed run/walk step<select id="cardio-run-walk-step" ' +
        (locked ? 'disabled ' : '') + '>' + progression.options.map(function (option, index) {
          var stepLocked = index > progression.maxAvailableStep;
          return '<option value="' + index + '"' + (progression.selected === index ? ' selected' : '') + (stepLocked ? ' disabled' : '') + '>' +
            esc(option) + (stepLocked ? ' (locked)' : '') + '</option>';
        }).join("") + '</select></label><p class="notification-status">' + esc(progression.note) + '</p>';
    }
    if (plan.walkOnlyAvailable) {
      html += cardioChecklistRow("cardio-walk-only", "Walk only today", plan.walkOnlyEnabled, locked);
    }
    if (plan.raceRunWalk?.speedAvailable) {
      html += cardioChecklistRow("race-run-speed-trial", "Try 6 mph at the same jog length", plan.raceRunWalk.speedTrial, locked || plan.walkOnlyEnabled);
    }
    if (!plan.outdoorTrial && state.cardioMode !== "express") {
      var trialLocked = active || complete || Boolean(state.cardioCountdown && state.cardioCountdown.date === state.selectedDate);
      if (plan.shortTrialAvailable) {
        html += cardioChecklistRow("cardio-short-trial", "Saturday five-minute trial · " + (plan.shortTrialEnabled ? "recommended plan" : "standard plan"), plan.shortTrialEnabled, trialLocked);
        html += '<details class="cardio-option-details"><summary>Details</summary><p>October 21 review: try 3.5 mph at incline setting 8 only during minutes 25–30, then return to 3.3 mph at setting 9. All other blocks and the 65-minute duration stay steady. Aim for about 6/10 effort with a smooth walk; reduce settings if form changes. Uncheck to use the standard plan if readiness is poor. Your interval alerts will match the choice.</p></details>';
      }
      if (plan.speedTrialAvailable) {
        html += cardioChecklistRow("cardio-speed-trial", "Saturday speed option · " + (plan.speedTrialEnabled ? "+0.1 mph selected" : "standard plan"), plan.speedTrialEnabled, trialLocked);
        html += '<details class="cardio-option-details"><summary>Details</summary><p>Add 0.1 mph during minutes 15–45. Use the extra speed only after Wednesday’s review, with acceptable recovery and work blocks still below about 6/10 without holding the rails. Incline and the 65-minute duration stay the same. Your interval alerts will match.</p></details>';
      }
    }
    return html ? '<section class="cardio-before-start" aria-labelledby="cardio-before-start-title"><h3 id="cardio-before-start-title">Before you start</h3>' +
      (complete ? "" : '<p class="notification-status">Choose before starting.</p>') + html + '</section>' : "";
  }

  function cardioWorkoutSummary(segments, outdoors) {
    function kind(segment) {
      if (segment.automatic) return "automatic";
      if (/^Jog\b/i.test(segment.cue)) return "jog";
      if (/\bwarm[ -]?up\b/i.test(segment.cue)) return "warmup";
      if (/^(?:cool[ -]?down\b|walk gently for .*cooldown\b|[\w-]+ (?:easy )?walking cooldown\b)/i.test(segment.cue)) return "cooldown";
      return "walk";
    }
    function seconds(segment) { return Math.round((segment.end - segment.start) * 60); }
    function duration(totalSeconds) { return totalSeconds % 60 ? totalSeconds + " sec" : totalSeconds / 60 + " min"; }
    function sameInterval(first, next) {
      return seconds(first) === seconds(next) && (outdoors || first.speed === next.speed && first.incline === next.incline);
    }
    function settings(group) {
      if (outdoors) return "";
      function range(key) {
        var values = group.map(function (segment) { return segment[key]; }).filter(Number.isFinite);
        if (!values.length) return "";
        var min = Math.min.apply(Math, values), max = Math.max.apply(Math, values);
        return min === max ? String(min) : min + " to " + max;
      }
      var speed = range("speed"), incline = range("incline");
      return (speed ? " at " + speed + " mph" : "") + (incline && incline !== "0" ? ", incline " + incline : "");
    }
    var phases = [], types = segments.map(kind);
    for (var i = 0; i < segments.length;) {
      var first = segments[i], type = types[i], end = i + 1;
      if (type === "jog" && types[end] === "walk") {
        var recovery = segments[end++];
        while (types[end] === "jog" && types[end + 1] === "walk" &&
            sameInterval(first, segments[end]) && sameInterval(recovery, segments[end + 1])) end += 2;
        var count = (end - i) / 2;
        phases.push(count + (count === 1 ? " jog of " : " jogs of ") + duration(seconds(first)) + settings([first]) +
          " with " + duration(seconds(recovery)) + (count === 1 ? " walk" : " walks") + settings([recovery]));
      } else {
        while (type !== "jog" && types[end] === type) end++;
        var group = segments.slice(i, end), last = group[group.length - 1];
        var time = duration(group.reduce(function (sum, segment) { return sum + seconds(segment); }, 0));
        if (type === "warmup") phases.push("warm up " + time + settings(group));
        else if (type === "automatic") phases.push((outdoors ? "cool down " : "automatic cooldown ") + time);
        else if (type === "cooldown") phases.push("cool down " + time + settings(group));
        else if (type === "jog") phases.push("jog " + time + settings(group));
        else phases.push("walk " + (i ? "to " + cardioMinuteLabel(last.end) + " min" : time) + settings(group));
      }
      i = end;
    }
    var summary = phases.length > 1 ? phases[0] + ", then " + phases.slice(1).join(", ") : phases[0];
    return summary.charAt(0).toUpperCase() + summary.slice(1) + ".";
  }

  function recordedMinutesInput(value) {
    return '<label>Recorded total, min<input data-cardio-result="durationMinutes" type="number" min="0.1" step="0.1" value="' + esc(value ?? "") + '"></label>';
  }

  function renderTreadmillResult(day, plan) {
    var treadmillRef = day.photos && day.photos.treadmill;
    var html = '';
    html += '<div class="treadmill-result"><strong>Workout result</strong>';
    if (treadmillRef) html += '<div class="treadmill-photo ' + (state.revealedPhoto === state.selectedDate + ":treadmill" ? "revealed" : "") + '" data-photo-container="treadmill"><img alt="Treadmill results" data-photo-ref="' + esc(photoRefValue(treadmillRef)) + '"><span class="photo-load-status" data-photo-status>Loading photo…</span><button type="button" class="treadmill-reveal" data-reveal-photo="treadmill">' + (state.revealedPhoto === state.selectedDate + ":treadmill" ? "Hide result" : "Reveal result") + '</button><button type="button" class="photo-retry" data-retry-photo="treadmill" hidden>Retry photo</button><button type="button" class="treadmill-remove" data-remove-photo="treadmill" aria-label="Remove treadmill result">×</button></div>';
    html += '<button type="button" class="secondary" data-add-photo="treadmill">' + (treadmillRef ? 'Replace treadmill photo' : 'Upload treadmill results photo') + '</button>';
    if (day.cardio && day.cardio.result) {
      var result = day.cardio.result;
      html += renderCardioWarnings(result);
      html += '<div class="treadmill-fields">' + recordedMinutesInput(result.durationMinutes) + '<label>Distance, mi<input data-cardio-result="distanceMiles" type="number" step="0.01" value="' + esc(result.distanceMiles == null ? "" : result.distanceMiles) + '"></label><label>Screen calories<input data-cardio-result="calories" type="number" step="1" value="' + esc(result.calories == null ? "" : result.calories) + '"></label><label>Avg speed<input data-cardio-result="averageSpeedMph" type="number" step="0.1" value="' + esc(result.averageSpeedMph == null ? "" : result.averageSpeedMph) + '"></label><label>Incline shown<input data-cardio-result="incline" type="number" min="0" max="15" step="0.1" value="' + esc(result.incline == null ? "" : result.incline) + '"></label></div><small>Review and correct any saved reading.</small>';
    } else {
      if (plan) {
        var legacyMinutes = exercisesForPlan(plan).map(function (exercise) {
          return Domain.numeric(day.exercises[exerciseId(exercise.name)]?.reps);
        }).find(function (minutes) { return minutes > 0; });
        html += '<div class="treadmill-fields">' + recordedMinutesInput(legacyMinutes) + '</div>';
      }
      html += '<small>Saved privately with this workout. A clear screen photo can propose reviewable results.</small>';
    }
    html += '</div>';
    return html;
  }

  function unreadableElapsedWarning(warning) {
    return warning === "Elapsed time could not be read. Leave it blank until confirmed.";
  }

  function hasStaleElapsedWarning(result) {
    return Domain.numeric(result?.durationMinutes) > 0 &&
      Array.isArray(result.validationWarnings) && result.validationWarnings.some(unreadableElapsedWarning);
  }

  function clearStaleElapsedWarning(result) {
    if (!hasStaleElapsedWarning(result)) return;
    result.validationWarnings = result.validationWarnings.filter(function (warning) { return !unreadableElapsedWarning(warning); });
  }

  function renderCardioWarnings(result) {
    var warnings = Domain.cardioIssues(result);
    var confirmed = Domain.numeric(result?.durationMinutes) > 0;
    return warnings.length ? '<div class="notice" data-cardio-warnings role="status"' +
      (confirmed && warnings.every(unreadableElapsedWarning) ? ' hidden' : '') + '>' + warnings.map(function (warning) {
        return '<div' + (unreadableElapsedWarning(warning) ? ' data-unreadable-elapsed' + (confirmed ? ' hidden' : '') : '') + '>' + esc(warning) + '</div>';
      }).join("") + '</div>' : "";
  }

  function cardioSettingLabel(segment, outdoors) {
    if (outdoors) return segment.automatic ? "Easy cooldown walk" : /^Jog/i.test(segment.cue) ? "Comfortable jog" : "Comfortable walk";
    return segment && segment.automatic ? "Automatic treadmill cooldown" : "Incline " + segment.incline + " · speed " + segment.speed.toFixed(1) + " mph";
  }

  function cardioMinuteLabel(value) {
    return value % 1 ? Math.floor(value) + ":" + String(Math.round((value % 1) * 60)).padStart(2, "0") : String(value);
  }

  function cardioAlertTitle(segment) {
    return "Minute " + cardioMinuteLabel(segment.start) + " · " + (segment.automatic ? "Automatic treadmill cooldown" : "Incline " + segment.incline + " · Speed " + segment.speed.toFixed(1) + " mph");
  }

  function renderCardioCountdown() {
    var countdown = state.cardioCountdown;
    return '<div class="cardio-countdown-overlay" role="status" aria-live="assertive"><div class="cardio-countdown-card' + (countdown.go ? ' go' : '') + '" id="cardio-countdown-card"><span id="cardio-countdown-label">' + (countdown.go ? 'START THE TREADMILL' : 'STARTING IN') + '</span><strong id="cardio-countdown-value">' + (countdown.go ? 'GO' : esc(countdown.remaining == null ? 5 : countdown.remaining)) + '</strong><p id="cardio-countdown-cue">' + (countdown.go ? esc(cardioSettingLabel(countdown.first)) : 'At GO, start the treadmill · ' + esc(cardioSettingLabel(countdown.first))) + '</p><button type="button" class="secondary" id="cancel-cardio-countdown">Cancel</button></div></div>';
  }

  function renderMeals(day, t) {
    var isOpen = state.openMealDiaryDate === state.selectedDate;
    var count = day.meals.length;
    var html = '<section class="card meal-diary"><button type="button" id="meal-diary-toggle" aria-expanded="' + isOpen + '" aria-controls="meal-diary">' +
      '<strong>Meals</strong><span>' + count + (count === 1 ? ' entry' : ' entries') + '</span><span aria-hidden="true" class="meal-diary-chevron">⌄</span></button>' +
      '<div id="meal-diary"' + (isOpen ? '' : ' hidden') + '>';
    if (!count) html += '<div class="empty">No meals logged yet</div>';
    for (var index = count - 1; index >= 0; index--) {
      var meal = day.meals[index];
      var quantity = number(meal.quantity) || 1;
      var protein = optionalNumber(meal.protein);
      html += '<div class="meal ' + (meal.photo ? "has-photo" : "") + '">';
      if (meal.photo) html += '<div class="meal-photo ' + (state.revealedPhoto === state.selectedDate + ":meal:" + index ? "revealed" : "") + '"><img alt="Private photo for ' + esc(meal.name || "meal") + '" data-photo-ref="' + esc(photoRefValue(meal.photo)) + '"><button type="button" data-reveal-meal-photo="' + index + '">' + (state.revealedPhoto === state.selectedDate + ":meal:" + index ? "Hide" : "Reveal") + '</button></div>';
      html += '<button type="button" class="meal-summary" data-edit-meal="' + index + '"><strong>' + esc(meal.name || "Meal") + '</strong><small>' + (protein == null ? 'Protein unknown' : Math.round(protein) + ' g protein') + ' · ' + Math.round(number(meal.calories)) + ' cal</small><span>' + (meal.photo ? 'Private photo saved · ' : '') + (mealEnergyWarning(meal) ? 'Calories and macros disagree · review details' : 'Edit details') + '</span></button>' +
        '<div class="quantity-stepper" aria-label="Quantity for ' + esc(meal.name || "meal") + '"><button type="button" data-meal-quantity="-1" data-meal-index="' + index + '" aria-label="Decrease quantity">−</button><input type="number" min="0.25" max="50" step="0.25" value="' + esc(quantity) + '" data-meal-quantity-input="' + index + '" aria-label="Quantity"><button type="button" data-meal-quantity="1" data-meal-index="' + index + '" aria-label="Increase quantity">+</button></div>' +
        '<button type="button" class="remove-meal" data-remove-meal="' + index + '" aria-label="Remove ' + esc(meal.name || "meal") + '">×</button></div>';
    }
    html += renderNutritionDetails(t, day.meals.length) + '</div></section>';
    return html;
  }

  function renderDailyMeter(label, value, target, unit, options = {}) {
    var difference = Math.abs(target - value);
    var remaining = Math.round(difference * 10) / 10 || (difference > 0 ? "<0.1" : 0);
    var amount = remaining + " " + (unit === "glasses" && remaining === 1 ? "glass" : unit);
    var css = options.css || "", status;
    if (options.limit) {
      css = value > target ? " over" : value >= target * 0.8 ? " near-limit" : " below-limit";
      status = value > target ? "Over by " + amount : amount + " left";
    } else {
      status = value >= target ? "Goal met" : amount + " to go";
    }
    return renderTodayTotalRow(label, status, Math.round(value * 10) / 10 + " / " + target + " " + unit, {
      fill: pct(value, target), css: css, id: options.id, waterControls: options.waterControls
    });
  }

  function renderWaterCard(value) {
    return renderDailyMeter("Water", optionalNumber(value) ?? 0, optionalNumber(state.data.targets.water) ?? 10, "glasses", { id: "daily-water-card", waterControls: true });
  }

  function fiberNeedsNudge(iso, fiber, now = new Date()) {
    if (fiber >= 15 || iso !== chicagoToday(now)) return false;
    var hour = new Intl.DateTimeFormat("en-US", { timeZone: "America/Chicago", hour: "numeric", hourCycle: "h23" }).format(now);
    return Number(hour) >= 15;
  }

  function refreshFiberNudge() {
    var row = document.getElementById("daily-fiber-row");
    if (row) row.classList.toggle("fiber-nudge", fiberNeedsNudge(state.selectedDate, totals(getDay(state.selectedDate)).fiber));
  }

  function renderNutritionDetails(t, mealCount) {
    var known = t.known || {};
    var optional = function (field, unit) { return known[field] ? (field === "sodium" ? Math.round(t[field]) : Math.round(t[field] * 10) / 10) + " " + unit : "Not available"; };
    var missing = ["protein", "carbs", "fat", "fiber", "saturatedFat", "addedSugar", "sodium"].some(function (field) { return known[field] < mealCount; });
    function macro(field) {
      if (!known[field]) return "Not available";
      return Math.round(t[field]) + " g" + (known[field] < mealCount ? " · partial" : "");
    }
    return '<details class="nutrition-details"><summary>Nutrition details</summary><div class="nutrition-grid">' +
      nutritionItem("Carbohydrates", macro("carbs")) + nutritionItem("Total fat", macro("fat")) +
      nutritionItem("Fiber", optional("fiber", "g")) + nutritionItem("Saturated fat", optional("saturatedFat", "g")) +
      nutritionItem("Added sugar", optional("addedSugar", "g")) + nutritionItem("Sodium", optional("sodium", "mg")) +
      '</div><p class="meal-detail-note">' + (missing && mealCount ? "Totals include available values. Some logged meals are missing nutrition details." : "Detailed values come from the information available for each meal.") + '</p></details>';
  }

  function nutritionItem(label, value) { return '<div class="nutrition-item"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong></div>'; }

  function mealEnergyWarning(meal) {
    if (["calories", "protein", "carbs", "fat"].some(function (key) { return optionalNumber(meal[key]) == null; })) return false;
    var calculated = number(meal.protein) * 4 + number(meal.carbs) * 4 + number(meal.fat) * 9;
    return Math.abs(calculated - number(meal.calories)) > Math.max(100, number(meal.calories) * 0.2);
  }

  function sortedFavorites() {
    return (state.data.favorites || []).slice().sort(function (a, b) {
      return number(b.useCount) - number(a.useCount) || String(b.lastUsedAt || "").localeCompare(String(a.lastUsedAt || "")) || String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  function favoritesByRecentMeals() {
    var favorites = (state.data.favorites || []).slice();
    var byName = new Map(), byId = new Map(), usage = new Map();
    var today = chicagoToday(), start = addDays(today, -29);
    var chicagoOffset = new Intl.DateTimeFormat("en-US", {
      timeZone: "America/Chicago", timeZoneName: "longOffset"
    });
    function nameKey(name) { return String(name || "").trim().toLowerCase(); }

    function recency(meal, date) {
      var loggedAt = Date.parse(meal.logTiming?.loggedAt);
      if (Number.isFinite(loggedAt)) return loggedAt;
      var time = meal.occurredAt?.time;
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time || "")) time = "00:00";
      var local = date + "T" + time + ":00";
      var nearChicagoTime = Date.parse(local + "-06:00");
      var offset = chicagoOffset.formatToParts(nearChicagoTime).find(function (part) { return part.type === "timeZoneName"; }).value;
      return Date.parse(local + offset.slice(3));
    }

    favorites.forEach(function (favorite) {
      var key = nameKey(favorite.name);
      if (!byName.has(key)) byName.set(key, []);
      byName.get(key).push(favorite);
      if (favorite.id) byId.set(favorite.id, [favorite]);
      usage.set(favorite, { count: 0, latest: 0 });
    });

    for (var date = start; date <= today; date = addDays(date, 1)) {
      (state.data.days?.[date]?.meals || []).forEach(function (meal) {
        var matches = byId.get(meal.favoriteId) || byName.get(nameKey(meal.name));
        if (!matches) return;
        var latest = recency(meal, date);
        matches.forEach(function (favorite) {
          var stats = usage.get(favorite);
          stats.count++;
          if (latest > stats.latest) stats.latest = latest;
        });
      });
    }

    return favorites.sort(function (a, b) {
      var first = usage.get(a), second = usage.get(b);
      return second.count - first.count || second.latest - first.latest ||
        String(a.name || "").localeCompare(String(b.name || ""));
    });
  }

  function foodUiText(value) {
    return String(value == null ? "" : value).replace(/[\u2013\u2014]|--/g, ", ");
  }

  function renderFavoritePicker() {
    var tiles = favoritesByRecentMeals().map(function (favorite) {
      var protein = optionalNumber(favorite.protein), sugar = optionalNumber(favorite.addedSugar);
      var nutrients = [Math.round(number(favorite.calories)) + " cal", protein == null ? "Protein unknown" : protein + " g protein"];
      if (sugar != null) nutrients.push(sugar + " g sugar");
      return '<button type="button" class="food-favorite-tile" data-food-favorite="' + esc(favorite.id) + '"><strong>' +
        esc(foodUiText(favorite.name)) + '</strong><span class="food-favorite-nutrients">' + nutrients.map(function (nutrient, index) {
          return '<span>' + (index ? ' · ' : '') + esc(nutrient) + '</span>';
        }).join("") + '</span></button>';
    }).join("");
    return '<div class="food-favorite-grid">' + (tiles || '<p class="food-empty">No favorites here yet. Describe a food or enter it manually.</p>') + '</div>';
  }

  function renderFavoriteManager() {
    return sortedFavorites().map(function (favorite) {
      var options = MEAL_CATEGORIES.map(function (category) { return '<option value="' + category + '" ' + (favorite.category === category ? "selected" : "") + '>' + categoryLabel(category) + '</option>'; }).join("");
      return '<div class="food-favorite-edit"><label>Name<input data-favorite-name="' + esc(favorite.id) + '" value="' + esc(favorite.name) + '"></label><div><label>Category<select data-favorite-category="' + esc(favorite.id) + '">' + options + '</select></label><button type="button" class="food-neutral" data-remove-favorite="' + esc(favorite.id) + '">Delete</button></div></div>';
    }).join("") || '<p class="food-empty">No saved favorites.</p>';
  }

  function renderPendingMeals(iso) {
    var pending = (state.data.pendingMeals || []).filter(function (meal) { return meal.date === iso; });
    if (!pending.length) return "";
    var html = '<section class="card pending-meals"><div class="card-head"><div><p class="eyebrow">Saved safely</p><h2>Meal estimates</h2><p>Pending estimates for this date stay with this date until you review or discard them.</p></div></div>';
    pending.slice().sort(function (a, b) { return String(b.createdAt).localeCompare(String(a.createdAt)); }).forEach(function (meal) {
      var ready = meal.status === "ready" && meal.result;
      var label = ready ? "Ready for your review" : meal.status === "estimating" ? "Estimating now" : meal.lastError === "daily_limit" ? "Daily free limit reached. Saved for automatic retry. No charge" : "Saved. Will retry automatically";
      var description = meal.notes || "Meal photo";
      html += '<div class="pending-meal"><div><strong>' + esc(description) + '</strong><small>' + esc(formatDate(meal.date, { month: "short", day: "numeric" })) + ' · ' + esc(label) + (meal.photoId ? ' · photo saved privately' : '') + '</small></div><div class="pending-actions">';
      if (ready) html += '<button class="primary" data-review-pending="' + esc(meal.id) + '">Review</button>';
      else html += '<button class="secondary" data-retry-pending="' + esc(meal.id) + '" ' + (meal.status === "estimating" ? "disabled" : "") + '>' + (meal.status === "estimating" ? "Estimating…" : "Retry now") + '</button>';
      html += '<button class="ghost" data-discard-pending="' + esc(meal.id) + '">Discard</button></div></div>';
    });
    return html + '</section>';
  }

  function favoriteById(id) { return (state.data.favorites || []).find(function (favorite) { return favorite.id === id; }); }

  function weeklyProgressWeight(wednesday, through) {
    if (wednesday >= FIRST_WEEKLY_WEIGH_IN) {
      var weighIn = wednesday <= through ? weeklyWeighIn(wednesday) : null;
      return { iso: wednesday, value: weighIn?.weight ?? null, source: "Wednesday weigh-in", visceralFat: weighIn?.visceralFat ?? null, bodyFatPercent: weighIn?.bodyFatPercent ?? null };
    }
    var values = [];
    var saturday = addDays(wednesday, 3);
    for (var iso = addDays(wednesday, -3); iso <= saturday && iso <= through; iso = addDays(iso, 1)) {
      var value = morningWeight(state.data.days[iso]);
      if (value) values.push(value);
    }
    var average = values.length ? values.reduce(function (sum, value) { return sum + value; }, 0) / values.length : null;
    return { iso: wednesday, value: values.length > 1 ? average : null, source: "Daily average", count: values.length, average: average };
  }

  function renderProgress() {
    var currentWednesday = addDays(startOfWeek(TODAY), 3);
    var latest = weeklyProgressWeight(addDays(currentWednesday, -7), TODAY);
    var prior = weeklyProgressWeight(addDays(currentWednesday, -14), TODAY);
    var change = latest.value != null && prior.value != null ? latest.value - prior.value : null;
    var latestWeight = latest.value != null ? latest.value.toFixed(1) + ' <small>lb</small>' : latest.count === 1 ? "Limited data" : latest.source === "Daily average" ? "No data" : "Missing";
    var html = header("Progress", "Trend over noise");
    html += '<section class="card"><div class="grid two"><div><p class="eyebrow">Last full week · ' + latest.source + '</p><div class="stat">' + latestWeight + '</div></div>' +
      '<div><p class="eyebrow">Week-over-week</p><div class="stat">' + (change == null ? "No trend" : (change > 0 ? "+" : "") + change.toFixed(1) + ' <small>lb</small>') + '</div></div></div><p class="notification-status">' +
      esc(formatDate(addDays(latest.iso, -3), { month: "short", day: "numeric" })) + '–' + esc(formatDate(addDays(latest.iso, 3), { month: "short", day: "numeric" })) + esc(bodyFatLabel(latest)) + '</p></section>';
    html += '<section class="card"><div class="card-head"><div><h2>Recent morning weights</h2></div></div><ul class="waist-history">';
    var firstWeek = startOfWeek(state.data.profile.startDate || TODAY);
    for (var iso = currentWednesday; iso >= firstWeek && iso >= addDays(currentWednesday, -49); iso = addDays(iso, -7)) {
      var entry = weeklyProgressWeight(iso, TODAY);
      var reading = entry.value == null ? (entry.count === 1 ? "Limited data" : "Missing") : entry.value.toFixed(1) + " lb";
      var rating = entry.visceralFat == null ? "" : " · Visceral fat rating " + entry.visceralFat;
      html += '<li><strong>' + esc(formatDate(iso, { month: "short", day: "numeric", year: "numeric" })) + '</strong><span>' + entry.source + ' · ' + reading + rating + bodyFatLabel(entry) + '</span></li>';
    }
    html += '</ul></section>';
    var week = periodStats(startOfWeek(TODAY), TODAY);
    html += '<section class="card"><h2>Cardio this week</h2><p>' + week.cardioDone + (week.cardioDone === 1 ? ' completed cardio day' : ' completed cardio days') + '</p><p>' +
      esc(cardioTotalsLabel(week.cardioMinutes)) + '</p></section>';
    var outdoorDates = Object.keys(state.data.days).filter(function (date) {
      return date <= TODAY && Domain.outdoorActivities(state.data.days[date].cardio).length;
    }).sort().reverse();
    if (outdoorDates.length) html += '<section class="card"><h2>Outdoor cardio history</h2><ul class="waist-history">' +
      outdoorDates.map(function (date) {
        return Domain.outdoorActivities(state.data.days[date].cardio).map(function (entry) {
          return '<li><strong>' + esc(formatDate(date, {month: "short", day: "numeric", year: "numeric"})) + '</strong><span>' + esc(outdoorLabel(entry)) + '</span></li>';
        }).join("");
      }).join("") + '</ul></section>';
    html += renderProgressChart();
    html += renderWaistHistory();
    html += renderReviewCheckpoints();
    html += renderGoalProgress();
    return html;
  }

  function renderWaistHistory() {
    var dates = Object.keys(state.data.days || {}).filter(function (iso) { return iso <= TODAY && waistAverage(state.data.days[iso]) != null; }).sort();
    var latest = dates.length ? waistAverage(state.data.days[dates[dates.length - 1]]) : null;
    var first = dates.length ? waistAverage(state.data.days[dates[0]]) : null;
    var html = '<section class="card"><div class="card-head"><div><h2>Waist history</h2><p>Previously saved readings</p></div></div>';
    if (latest == null) return html + '<div class="empty">No past waist readings.</div></section>';
    html += '<div class="stat">' + latest.toFixed(2) + ' <small>in</small></div><p class="notification-status">' + esc(formatDate(dates[dates.length - 1], { month: "short", day: "numeric" })) + (dates.length > 1 ? ' · ' + (latest - first > 0 ? '+' : '') + (latest - first).toFixed(2) + ' in since ' + esc(formatDate(dates[0], { month: "short", day: "numeric" })) : ' · First baseline') + '</p><details class="form-guide"><summary>Measurement history (' + dates.length + ')</summary><ul class="waist-history">';
    dates.slice().reverse().forEach(function (iso) {
      var readings = state.data.days[iso].waist;
      html += '<li><strong>' + esc(formatDate(iso, { month: "short", day: "numeric" })) + ': ' + waistAverage(state.data.days[iso]).toFixed(2) + ' in</strong><span>' + esc(readings.first) + (String(readings.second || "").trim() ? ' / ' + esc(readings.second) + ' in · two-reading average' : ' in · one reading') + '</span></li>';
    });
    return html + '</ul></details></section>';
  }

  function renderReviewCheckpoints() {
    var goal = Domain.raceGoal(state.coaching && state.coaching.goal);
    return '<section class="card"><h2>Next checkpoints</h2><ul class="checkpoint-list"><li><strong>Wednesday evening</strong><span>Review training, shin comfort, food, energy, sleep and recovery.</span></li><li><strong>Sunday morning</strong><span>Review the completed week and confirm the next week before progressing.</span></li></ul><p>' + esc(goal.nextStep) + '</p></section>';
  }

  function progressWindow() {
    var dates = Object.keys(state.data.days || {}).sort();
    var days = state.progressRange === "all" ? Math.max(1, Math.round((new Date(TODAY) - new Date(dates[0] || state.data.profile.startDate)) / 86400000) + 1) : Number(state.progressRange);
    return { start: state.progressRange === "all" ? (dates[0] || state.data.profile.startDate) : addDays(TODAY, 1 - days), end: TODAY, days: days };
  }

  function progressExercises() {
    var seen = {}, out = [];
    DAYS.forEach(function (key) { if (PLAN[key].type !== "Strength") return; exercisesForPlan(PLAN[key]).forEach(function (exercise) {
      var id = exerciseId(exercise.name);
      if (!seen[id]) { seen[id] = true; out.push({ id: id, name: exercise.name }); }
    }); });
    return out;
  }

  function progressSeries(metric, exerciseIdValue, start, end) {
    var points = [];
    for (var iso = start; iso <= end; iso = addDays(iso, 1)) {
      var day = state.data.days[iso];
      if (metric === "weight") { if (dayKey(iso) === "Wed") points.push(weeklyProgressWeight(iso, TODAY)); continue; }
      if (metric === "waist") { var waist = waistAverage(day); if (waist != null) points.push({ iso: iso, value: waist }); continue; }
      if (metric === "exercise") {
        var log = day && day.exercises && day.exercises[exerciseIdValue];
        if (log) {
          var exerciseValue = number(log.load);
          if (!exerciseValue && Array.isArray(log.sets)) exerciseValue = log.sets.reduce(function (sum, item) { return sum + number(item); }, 0);
          if (exerciseValue) points.push({ iso: iso, value: exerciseValue });
        }
        continue;
      }
      if (!day) continue;
      if (metric === "workouts") {
        var plan = planForDate(iso);
        if (plan.type === "Strength" || plan.type === "Cardio") points.push({ iso: iso, value: sessionComplete(day, plan) ? 100 : 0 });
      } else if (metric === "water") {
        points.push({ iso: iso, value: number(day.water) });
      } else if (day.meals.length) {
        var totalsForDay = totals(day);
        if (metric === "protein" && !totalsForDay.known.protein) continue;
        points.push({ iso: iso, value: totalsForDay[metric] });
      }
    }
    return points;
  }

  function chartTarget(metric) {
    if (metric === "protein") return number(state.data.targets.protein);
    if (metric === "calories") return number(state.data.targets.calories);
    if (metric === "water") return number(state.data.targets.water);
    if (metric === "workouts") return 100;
    return 0;
  }

  function weeklyAverages(points) {
    var groups = {};
    points.forEach(function (point) { var week = startOfWeek(point.iso); if (!groups[week]) groups[week] = []; groups[week].push(point.value); });
    return Object.keys(groups).sort().map(function (week) { return { iso: week, value: groups[week].reduce(function (sum, value) { return sum + value; }, 0) / groups[week].length }; });
  }

  function metricUnit(metric) { return metric === "waist" ? "in" : metric === "weight" || metric === "exercise" ? "lb" : metric === "protein" ? "g" : metric === "calories" ? "cal" : metric === "water" ? "glasses" : "%"; }

  function formatMetricValue(metric, value) {
    var rounded = metric === "waist" ? Math.round(value * 100) / 100 : metric === "weight" || metric === "exercise" ? Math.round(value * 10) / 10 : Math.round(value);
    return rounded + " " + metricUnit(metric);
  }

  function renderSvgChart(points, target, metric) {
    if (!points.length) return '<div class="empty chart-empty">No data in this timeframe yet.</div>';
    var width = 640, height = 250, padLeft = 58, padRight = 34, padY = 24;
    var values = points.flatMap(function (point) { return point.value == null ? [] : [point.value]; });
    if (!values.length) return '<div class="empty chart-empty">Missing weekly weight data in this timeframe.</div>';
    var min = Math.min.apply(Math, values.concat(target ? [target] : []));
    var max = Math.max.apply(Math, values.concat(target ? [target] : []));
    if (min === max) { min = Math.max(0, min - 1); max += 1; }
    var x = function (index) { return padLeft + (points.length === 1 ? (width - padLeft - padRight) / 2 : index * (width - padLeft - padRight) / (points.length - 1)); };
    var y = function (value) { return padY + (max - value) * (height - padY * 2) / (max - min); };
    var path = points.map(function (point, index) { return point.value == null ? "" : (index && points[index - 1].value != null ? "L" : "M") + x(index).toFixed(1) + " " + y(point.value).toFixed(1); }).join(" ");
    var grid = "";
    for (var tick = 0; tick <= 4; tick++) {
      var tickValue = min + (max - min) * tick / 4, tickY = y(tickValue);
      grid += '<line class="chart-grid" x1="' + padLeft + '" x2="' + (width - padRight) + '" y1="' + tickY.toFixed(1) + '" y2="' + tickY.toFixed(1) + '"></line><text class="chart-label chart-y-label" x="' + (padLeft - 8) + '" y="' + (tickY + 4).toFixed(1) + '" text-anchor="end">' + esc(metric === "waist" ? tickValue.toFixed(2) : metric === "weight" || metric === "exercise" ? tickValue.toFixed(1) : Math.round(tickValue)) + '</text>';
    }
    var targetLine = target ? '<line class="chart-target" x1="' + padLeft + '" x2="' + (width - padRight) + '" y1="' + y(target).toFixed(1) + '" y2="' + y(target).toFixed(1) + '"></line><text class="chart-label" x="' + (width - padRight) + '" y="' + (y(target) - 7).toFixed(1) + '" text-anchor="end">target ' + esc(target) + '</text>' : '';
    var dots = points.map(function (point, index) {
      if (point.value == null) return '<text class="chart-label" x="' + x(index).toFixed(1) + '" y="' + (height - 22) + '" text-anchor="middle"><title>' + esc(formatDate(point.iso, { month: "short", day: "numeric" })) + '</title>Missing</text>';
      return '<circle cx="' + x(index).toFixed(1) + '" cy="' + y(point.value).toFixed(1) + '" r="5" tabindex="0"><title>' + esc(formatDate(point.iso, { month: "short", day: "numeric" })) + ': ' + esc(formatMetricValue(metric, point.value)) + (point.source ? ' · ' + point.source : '') + esc(bodyFatLabel(point)) + '</title></circle>'; }).join("");
    return '<div class="chart-wrap"><svg class="progress-chart" viewBox="0 0 ' + width + ' ' + height + '" role="img" aria-label="Progress chart with numeric scale in ' + esc(metricUnit(metric)) + '">' + grid + targetLine + '<path d="' + path + '"></path>' + dots + '<text class="chart-label" x="' + padLeft + '" y="' + (height - 3) + '">' + esc(formatDate(points[0].iso, { month: "short", day: "numeric" })) + '</text><text class="chart-label" x="' + (width - padRight) + '" y="' + (height - 3) + '" text-anchor="end">' + esc(formatDate(points[points.length - 1].iso, { month: "short", day: "numeric" })) + '</text></svg></div>';
  }

  function renderProgressChart() {
    var windowRange = progressWindow();
    var exercises = progressExercises();
    var options = [{ value: "weight", label: "Weekly weight" }, { value: "waist", label: "Waist" }, { value: "exercise", label: "Exercise performance" }, { value: "workouts", label: "Workout completion" }, { value: "protein", label: "Protein" }, { value: "calories", label: "Calories" }, { value: "water", label: "Water" }];
    var points = progressSeries(state.progressMetric, state.progressExercise, windowRange.start, windowRange.end);
    var previous = state.progressRange === "all" ? [] : progressSeries(state.progressMetric, state.progressExercise, addDays(windowRange.start, -windowRange.days), addDays(windowRange.start, -1));
    if (state.progressMetric !== "weight" && (state.progressRange === "all" || Number(state.progressRange) >= 90)) { points = weeklyAverages(points); previous = weeklyAverages(previous); }
    var recorded = points.filter(function (point) { return point.value != null; });
    previous = previous.filter(function (point) { return point.value != null; });
    var average = recorded.length ? recorded.reduce(function (sum, point) { return sum + point.value; }, 0) / recorded.length : 0;
    var previousAverage = previous.length ? previous.reduce(function (sum, point) { return sum + point.value; }, 0) / previous.length : 0;
    var difference = average - previousAverage;
    var summary = recorded.length ? '<div class="chart-summary"><div><span>Latest</span><strong>' + (points.at(-1).value == null ? "Missing" : esc(formatMetricValue(state.progressMetric, points.at(-1).value))) + '</strong></div><div><span>Average</span><strong>' + esc(formatMetricValue(state.progressMetric, average)) + '</strong></div><div><span>Low</span><strong>' + esc(formatMetricValue(state.progressMetric, Math.min.apply(Math, recorded.map(function (point) { return point.value; })))) + '</strong></div><div><span>High</span><strong>' + esc(formatMetricValue(state.progressMetric, Math.max.apply(Math, recorded.map(function (point) { return point.value; })))) + '</strong></div></div>' : '';
    return '<section class="card progress-visual"><div class="card-head"><div><p class="eyebrow">Explore your data</p><h2>Progress graph</h2><p>' + (previousAverage ? (difference >= 0 ? "+" : "") + difference.toFixed(1) + ' versus the preceding period' : 'Choose a metric and timeframe') + '</p></div></div>' +
      '<div class="range-tabs">' + PROGRESS_RANGES.map(function (range) { var label = range === "all" ? "All" : range === 30 ? "1 mo" : range === 90 ? "3 mo" : range + " d"; return '<button type="button" data-progress-range="' + range + '" class="' + (String(state.progressRange) === String(range) ? "active" : "") + '">' + label + '</button>'; }).join("") + '</div>' +
      '<div class="progress-filters"><label class="field">Metric<select id="progress-metric">' + options.map(function (option) { return '<option value="' + option.value + '" ' + (state.progressMetric === option.value ? "selected" : "") + '>' + option.label + '</option>'; }).join("") + '</select></label>' +
      (state.progressMetric === "exercise" ? '<label class="field">Exercise<select id="progress-exercise">' + exercises.map(function (exercise) { return '<option value="' + exercise.id + '" ' + (state.progressExercise === exercise.id ? "selected" : "") + '>' + esc(exercise.name) + '</option>'; }).join("") + '</select></label>' : '') + '</div>' + summary + renderSvgChart(points, chartTarget(state.progressMetric), state.progressMetric) + (state.progressMetric === "protein" ? '<p class="notification-status">Protein totals use known values and may be partial. Days without meals or known protein are skipped.</p>' : '') + '</section>';
  }

  function renderGoalProgress() {
    var stats = periodStats(state.data.profile.startDate || "2026-09-10", TODAY);
    var goal = Domain.raceGoal(state.coaching && state.coaching.goal);
    return '<section class="card"><p class="eyebrow">Race goal</p><h2>' + esc(goal.name) + '</h2><p>' + esc(goal.dateLabel) + ' · ' + esc(goal.location) +
      '</p><p>Time limit ' + esc(goal.timeLimit) + ' · ' + esc(goal.paceLimit) + '</p><p>' + esc(goal.objective) + '</p><p>' + esc(goal.nextStep) + '</p>' +
      metric("Strength sessions through today", pct(stats.strengthDone, stats.strengthPlanned), stats.strengthDone + " of " + stats.strengthPlanned + " planned") +
      '<p>Completed cardio days through today: ' + stats.cardioDone + '</p>' + '</section>';
  }

  function metric(label, percentage, copy) {
    return '<div class="metric"><div class="metric-copy"><strong>' + esc(label) + '</strong><span>' + esc(copy) + '</span></div><div class="progress-bar"><span style="width:' + percentage + '%"></span></div></div>';
  }

  function renderPlan() {
    var html = header("The Plan", state.coaching ? "Repeatable training · building toward the March 8K" : "September 10 to December 31");
    html += '<section class="card"><div class="notice">Four strength days, two cardio days, and one active recovery day. Progress reps before load; clean form and repeatability matter more than adding exercises.</div></section>';
    if (TODAY >= WEEK_SIX_START) html += state.coaching ? renderPlanFoodGuidance() : renderWeekSixGuidance();
    else html += '<section class="card"><details class="form-guide"><summary>Why this week’s progression supports fat loss</summary><p>Your logged cardio effort was about 5–5.5/10 Wednesday and 4–4.5/10 Saturday. Try the increased work blocks at about 6/10, with a smooth walk and no leaning on the rails. The 65-minute duration stays the same.</p><p>At about 153 lb, the proposed full-session changes add roughly 20 calories Wednesday and 40 Saturday in a walking-equation estimate. These are estimates from the prescribed settings, not measured burn or a promise of weight loss. Keep the saved ' + esc(state.data.targets.calories) + '-calorie target; do not eat back treadmill calories.</p><p>Research across 116 trials links greater weekly moderate-to-vigorous aerobic duration with lower weight, waist, and body fat. It does not establish that a specific higher incline guarantees better fat loss. Strength training during dietary weight loss helps preserve lean tissue. We will judge this plan using actual effort, recovery, weight averages, waist, and standardized photos.</p><p><a href="https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2828487" target="_blank" rel="noopener noreferrer">Cardio and fat-loss research ↗</a> · <a href="https://eprints.gla.ac.uk/361857/2/361857.pdf" target="_blank" rel="noopener noreferrer">Strength and muscle-preservation research ↗</a></p></details></section>';
    DAYS.forEach(function (key) {
      var planDate = addDays(startOfWeek(TODAY), DAYS.indexOf(key));
      var plan = planForDate(planDate);
      var dayLabel = DAY_NAMES[DAYS.indexOf(key)];
      if (plan.type === "Strength" && planDate < TODAY && TODAY >= Domain.sessionRepTargetsFrom) {
        planDate = addDays(planDate, 7);
        plan = planForDate(planDate);
        dayLabel = formatDate(planDate, { weekday: "long", month: "short", day: "numeric" });
      }
      html += '<section class="card"><div class="card-head"><div><p class="eyebrow">' + esc(dayLabel) + ' · ' + plan.type + '</p><h2>' + esc(plan.title) + '</h2><p>' + esc(plan.subtitle) + '</p></div></div>';
      plan.sections.forEach(function (section) {
        html += '<div class="section-label">' + esc(section.label) + '</div>';
        section.exercises.forEach(function (exercise) {
          html += '<div class="exercise"><div class="exercise-name">' + esc(exercise.displayName || exercise.name) + equipmentBadge(exercise) + '</div><div class="exercise-prescription">' + esc(exercise.prescription + (exercise.strengthTempo ? ' · ' + exercise.strengthTempo : '')) + '</div>';
          if (exercise.equipment && exercise.equipment.type === "dumbbell") {
            var suggestedLoad = planDate >= "2026-11-18"
              ? strengthTarget(exercise, exerciseId(exercise.name), planDate).adjustedLoadLb
              : exercise.weeklyLoad || exercise.equipment.start;
            html += '<p class="exercise-tip">Starting point: ≈ ' + suggestedLoad + ' lb ' + (exercise.equipment.dumbbells === 2 ? "per dumbbell. " : "on one dumbbell. ") + esc(plateText(suggestedLoad, exercise.equipment.dumbbells)) + '</p>';
          }
          if (isTotalLoad(exercise)) html += '<p class="exercise-tip">' + esc(exercise.equipment.start) + ' lb total starting point</p>';
          html += renderExerciseCoaching(exercise, true);
          html += '</div>';
        });
      });
      if (plan.cardioSegments) html += '<div class="cardio-timeline">' + plan.cardioSegments.map(function (segment) { return '<div class="cardio-step' + (segment.automatic ? ' automatic' : '') + '"><time>' + cardioMinuteLabel(segment.start) + '–' + cardioMinuteLabel(segment.end) + ' min</time><div><strong>' + esc(cardioSettingLabel(segment, plan.outdoorTrial)) + '</strong><span>' + esc(plan.outdoorTrial ? "Keep full-sentence conversation; slow down whenever needed." : segment.cue) + '</span></div></div>'; }).join("") + '</div>';
      html += '</section>';
    });
    return html;
  }

  function renderWeekSixGuidance() {
    if (state.coaching) return renderWeeklyCoach(false);
    return '<section class="card"><details class="form-guide"><summary>This week’s focus · food, recovery and progression</summary><p>Aim near the saved ' + esc(state.data.targets.calories) + '-calorie target within the ' + esc(state.data.targets.calorieMin) + ' to ' + esc(state.data.targets.calorieMax) + ' range, with a protein target of ' + esc(state.data.targets.protein) + ' g and a good range of ' + esc(state.data.targets.proteinMin) + ' to ' + esc(state.data.targets.proteinMax) + ' g. Plan protein into regular meals; three meals around 40 g plus a 15–25 g protein snack is one way to reach the minimum. Keep lobby-machine coffee explicitly estimated and do not subtract treadmill calories.</p><p><strong>Verified shake:</strong> one 32 g scoop of your whey powder provides 120 calories and 24 g protein. Your saved 1.5-scoop portion provides 180 calories and 36 g protein. Use the corrected favorites for new logs.</p><p>Give bedtime 30 minutes more room where feasible, working toward seven or more hours. Tuesday’s missed session needs no catch-up workout.</p><p>Bench and row use a 26 lb trial with fewer reps and a 23 lb fallback. Shoulder press builds reps at 17 lb. For October 24, the recommended full-session trial changes only minutes 25–30 to 3.5 mph at incline setting 8, then returns to the standard plan. Keep all other work steady while prioritizing food consistency and sleep. Use the standard fallback before starting if readiness is poor. The express plan stays the same.</p><p>Strength training during dietary weight loss supports lean-tissue preservation. Research supports regular aerobic activity, but does not establish that continually raising intensity guarantees better fat loss. Judge the plan using weight averages, waist, photos and recovery.</p><p><a href="https://jamanetwork.com/journals/jamanetworkopen/fullarticle/2828487" target="_blank" rel="noopener noreferrer">Cardio research ↗</a> · <a href="https://bmjopensem.bmj.com/content/11/3/e002363" target="_blank" rel="noopener noreferrer">Strength research ↗</a> · <a href="https://jamanetwork.com/journals/jamainternalmedicine/fullarticle/2788694" target="_blank" rel="noopener noreferrer">Sleep research ↗</a></p></details></section>';
  }

  function renderCheckin() {
    var range = selectedCheckinRange(), summary = buildCheckin(range.start, range.end, range.inProgress), checkin = readWeeklyCheckin(range.start);
    return header("Check-Ins", "Wednesday review · Sunday full review") +
      '<section class="card"><h2>Copy a check-in</h2><div class="grid two"><div><button id="copy-midweek" class="primary">Copy midweek check-in</button><p id="midweek-copy-status" class="notification-status" aria-live="polite">Current week through today.</p></div><div><label class="field">Weekly check-in date<select id="checkin-week">' + renderCheckinWeekOptions(range.start) + '</select></label><button id="copy-checkin" class="primary">Copy weekly check-in</button></div></div></section>' + renderMidweekCard() + (TODAY >= WEEK_SIX_START ? renderWeekSixGuidance() : "") +
      '<section class="card goals-card"><div class="card-head"><div><h2>Nutrition settings</h2><p>These saved settings are under review. Keep regular adequate meals and snacks; the weekly coaching guidance takes priority.</p></div></div><div class="grid two"><label class="field">Daily calories<input id="calorie-target" type="number" inputmode="numeric" min="1200" max="4000" step="25" value="' + esc(state.data.targets.calories) + '"></label><label class="field">Daily protein, g<input id="protein-target" type="number" inputmode="numeric" min="50" max="300" step="5" value="' + esc(state.data.targets.protein) + '"></label></div><p class="notification-status">Calorie zone: ' + esc(state.data.targets.calorieMin) + '–' + esc(state.data.targets.calorieMax) + ' · ' + (state.coaching ? 'Previous weekly setting: ' : 'Aim near ') + esc((number(state.data.targets.calories) * 7).toLocaleString()) + (state.coaching ? ' calories; review with the current coaching plan' : ' calories for the full week') + ' · Protein zone: ' + esc(state.data.targets.proteinMin) + '–' + esc(state.data.targets.proteinMax) + ' g · Do not subtract treadmill calories.</p></section>' +
      '<section class="card"><div class="card-head"><div><h2>Weekly recovery</h2><p>' + esc(formatDate(range.start, { month: "short", day: "numeric" })) + ' to ' + esc(formatDate(range.end, { month: "short", day: "numeric" })) + (range.inProgress ? ' · In progress' : '') + '</p></div></div><div class="notice">Complete all four recovery fields before exporting so next week can be adjusted safely.</div><div class="grid two"><label class="field">Hunger, 1–10<input data-weekly-checkin="hunger" type="number" min="1" max="10" value="' + esc(checkin.hunger || "") + '"></label><label class="field">Energy, 1–10<input data-weekly-checkin="energy" type="number" min="1" max="10" value="' + esc(checkin.energy || "") + '"></label><label class="field">Average sleep, hours<input data-weekly-checkin="sleep" type="number" min="0" max="14" step="0.25" value="' + esc(checkin.sleep || "") + '"></label><label class="field">Soreness, 1–10<input data-weekly-checkin="soreness" type="number" min="1" max="10" value="' + esc(checkin.soreness || "") + '"></label></div><label class="field">Recovery notes<textarea data-weekly-checkin="recoveryNotes" placeholder="Include leg soreness before Tuesday and Friday, plus any back tightness">' + esc(checkin.recoveryNotes || "") + '</textarea></label></section>' +
      '<section class="card"><div class="card-head"><div><h2>Export selected week</h2><p>' + (range.inProgress ? 'Includes Sunday through today. Future days are left out.' : 'Includes the full Sunday–Saturday week.') + '</p></div></div>' +
      '<textarea id="checkin-output" class="checkin-output" readonly>' + esc(summary) + '</textarea>' +
      '<div class="row wrap"><button id="download-backup" class="secondary">Download private backup</button><button id="lock-tracker" class="secondary">Lock this device</button></div></section>' +
      renderNotificationCard() +
      '<section class="card"><div class="notice">Your weekly summary is only copied when you tap the button. Meal analysis sends only the meal photo and notes you choose, and does not expose your dashboard access code.</div></section>';
  }

  function selectedCheckinRange() {
    var currentStart = startOfWeek(TODAY);
    var selectedStart = state.checkinWeekStart && state.checkinWeekStart <= currentStart ? state.checkinWeekStart : currentStart;
    var inProgress = selectedStart === currentStart;
    return { start: selectedStart, end: inProgress ? TODAY : addDays(selectedStart, 6), inProgress: inProgress };
  }

  function checkinWeekStarts() {
    var currentStart = startOfWeek(TODAY);
    var dates = Object.keys(state.data.days || {}).concat(Object.keys(state.data.weeklyCheckins || {}), [state.data.profile.startDate || TODAY]);
    var earliest = dates.filter(Boolean).sort()[0] || TODAY;
    var firstStart = startOfWeek(earliest > TODAY ? TODAY : earliest);
    var starts = [];
    for (var iso = currentStart; iso >= firstStart; iso = addDays(iso, -7)) starts.push(iso);
    return starts;
  }

  function renderCheckinWeekOptions(selectedStart) {
    var currentStart = startOfWeek(TODAY);
    return checkinWeekStarts().map(function (start) {
      var current = start === currentStart;
      var end = current ? TODAY : addDays(start, 6);
      var label = formatDate(start, { month: "short", day: "numeric" }) + "–" + formatDate(end, { month: "short", day: "numeric" });
      if (current) label += " · In progress";
      return '<option value="' + start + '" ' + (start === selectedStart ? "selected" : "") + '>' + esc(label) + '</option>';
    }).join("");
  }

  function weeklyCheckin(startIso) {
    state.data.weeklyCheckins = state.data.weeklyCheckins || {};
    if (!state.data.weeklyCheckins[startIso]) state.data.weeklyCheckins[startIso] = {};
    return state.data.weeklyCheckins[startIso];
  }

  function readWeeklyCheckin(startIso) {
    return state.data.weeklyCheckins && state.data.weeklyCheckins[startIso] || {};
  }

  function readMidweekCheckin(startIso) {
    return state.data.midweekCheckins && state.data.midweekCheckins[startIso] || {};
  }

  function renderMidweekCard() {
    var start = startOfWeek(TODAY), checkin = readMidweekCheckin(start);
    return '<section class="card midweek-card"><div class="card-head"><div><p class="eyebrow">Wednesday · 8 pm Chicago</p><h2>Midweek check-in</h2><p>Review Mon–Wed before the rest of the week. Sunday remains the full review.</p></div></div><p class="notification-status">Review regular meals, hunger, energy, sleep, actual cardio effort and form. Photos are optional while taking a checking break.</p><details class="form-guide" ' + (dayKey(TODAY) === "Wed" ? 'open' : '') + '><summary>Midweek recovery</summary><div class="grid two">' + [
      { key: "hunger", label: "Hunger, 1–10", min: 1, max: 10, step: 1 },
      { key: "energy", label: "Energy, 1–10", min: 1, max: 10, step: 1 },
      { key: "sleep", label: "Average sleep so far, hours", min: 0, max: 14, step: 0.25 },
      { key: "soreness", label: "Soreness, 0–10", min: 0, max: 10, step: 1 }
    ].map(function (field) { return '<label class="field">' + field.label + '<input data-midweek-checkin="' + field.key + '" type="number" min="' + field.min + '" max="' + field.max + '" step="' + field.step + '" value="' + esc(checkin[field.key] == null ? "" : checkin[field.key]) + '"></label>'; }).join("") + '</div><label class="field">What needs adjusting?<textarea data-midweek-checkin="recoveryNotes" placeholder="Actual cardio effort, form, hunger, sleep, or schedule">' + esc(checkin.recoveryNotes || "") + '</textarea></label><p class="notification-status">Saved separately from Sunday’s recovery fields' + (checkin.asOf ? ' · last updated ' + esc(formatDate(checkin.asOf, { month: "short", day: "numeric" })) : '') + '</p></details></section>';
  }

  function reminderSettings() { return state.data.preferences.reminders; }

  function renderNotificationCard() {
    var reminders = reminderSettings();
    var paused = reminders.pausedDate === TODAY;
    return '<section class="card notification-card"><div><p class="eyebrow">Smart phone alerts</p><h2>Only nudge me when I’m behind</h2><p class="notification-status">Water and protein reminders compare your logged progress with the time of day. Completed targets stay quiet. Cardio alerts continue while another app is open.</p></div>' +
      (state.coaching && state.coaching.pausePacingReminders ? '<p class="notice">Calorie and protein pacing alerts are paused under your current coaching plan. Water, workout, cardio and review alerts remain available.</p>' : '') + '<button id="enable-notifications" class="' + (state.notificationEnabled ? "secondary" : "primary") + '">' + (state.notificationEnabled ? "Notifications enabled" : "Enable notifications") + '</button><p id="notification-message" class="notification-status"></p>' +
      '<div class="reminder-types"><label><input type="checkbox" data-reminder-toggle="workout" ' + (reminders.workout ? "checked" : "") + '> Workout</label><label><input type="checkbox" data-reminder-toggle="water" ' + (reminders.water ? "checked" : "") + '> Water</label><label><input type="checkbox" data-reminder-toggle="protein" ' + (reminders.protein ? "checked" : "") + '> Protein</label><label><input type="checkbox" data-reminder-toggle="calories" ' + (reminders.calories ? "checked" : "") + '> Calories</label><label><input type="checkbox" data-reminder-toggle="midweek" ' + (reminders.midweek ? "checked" : "") + '> Wednesday check-in</label></div>' +
      '<details class="reminder-settings"><summary>Reminder schedule</summary><div class="grid two"><label class="field">Wednesday check-in (Chicago)<input type="time" step="600" data-reminder-time="midweekTime" value="' + esc(reminders.midweekTime) + '"></label><label class="field">Workout<input type="time" step="600" data-reminder-time="workoutTime" value="' + esc(reminders.workoutTime) + '"></label><label class="field">Morning water<input type="time" step="600" data-reminder-time="waterTimes.0" value="' + esc(reminders.waterTimes[0]) + '"></label><label class="field">Afternoon water<input type="time" step="600" data-reminder-time="waterTimes.1" value="' + esc(reminders.waterTimes[1]) + '"></label><label class="field">Midday protein<input type="time" step="600" data-reminder-time="proteinTimes.0" value="' + esc(reminders.proteinTimes[0]) + '"></label><label class="field">Evening protein<input type="time" step="600" data-reminder-time="proteinTimes.1" value="' + esc(reminders.proteinTimes[1]) + '"></label><label class="field">Calorie pace 1<input type="time" step="600" data-reminder-time="calorieTimes.0" value="' + esc(reminders.calorieTimes[0]) + '"></label><label class="field">Calorie pace 2<input type="time" step="600" data-reminder-time="calorieTimes.1" value="' + esc(reminders.calorieTimes[1]) + '"></label><label class="field">Calorie pace 3<input type="time" step="600" data-reminder-time="calorieTimes.2" value="' + esc(reminders.calorieTimes[2]) + '"></label><label class="field">Calories to reserve for dinner<input type="number" min="300" max="1200" step="50" data-reminder-number="dinnerReserve" value="' + esc(reminders.dinnerReserve) + '"></label><label class="field">Quiet hours start<input type="time" step="600" data-reminder-time="quietStart" value="' + esc(reminders.quietStart) + '"></label><label class="field">Quiet hours end<input type="time" step="600" data-reminder-time="quietEnd" value="' + esc(reminders.quietEnd) + '"></label></div></details>' +
      '<button type="button" id="pause-reminders" class="ghost">' + (paused ? "Resume today’s reminders" : "Pause reminders for today") + '</button></section>';
  }

  function periodStats(startIso, endIso) {
    var result = { loggedDays: 0, strengthDone: 0, strengthPlanned: 0, cardioDone: 0, proteinDays: 0, calorieDays: 0, weights: [], latestWeight: 0, cardioMinutes: {treadmill: 0, outdoors: 0, unknown: 0} };
    for (var iso = startIso; iso <= endIso; iso = addDays(iso, 1)) {
      var day = state.data.days[iso];
      var plan = planForDate(iso);
      if (plan.type === "Strength") result.strengthPlanned++;
      if (!day) continue;
      var t = totals(day);
      var hasLog = number(day.weight) || day.meals.length || Object.keys(day.exercises || {}).length || day.workout.notes || day.steps;
      if (hasLog) result.loggedDays++;
      if (t.protein >= state.data.targets.proteinMin) result.proteinDays++;
      if (t.calories >= state.data.targets.calorieMin && t.calories <= state.data.targets.calorieMax) result.calorieDays++;
      if (morningWeight(day)) { result.weights.push(morningWeight(day)); result.latestWeight = morningWeight(day); }
      var minutes = Domain.recordedCardio(day.cardio);
      Object.keys(minutes).forEach(function (location) { result.cardioMinutes[location] += minutes[location]; });
      if (plan.type === "Strength" && sessionComplete(day, plan)) result.strengthDone++;
      if (Domain.cardioComplete(day.cardio)) result.cardioDone++;
    }
    return result;
  }

  function sessionComplete(day, plan) {
    if (!day) return false;
    if (plan.type === "Cardio") return Domain.cardioComplete(day.cardio);
    if (day.workout?.completed) return true;
    var planned = exercisesForPlan(plan);
    var completed = planned.filter(function (exercise) { return day.exercises && day.exercises[exerciseId(exercise.name)] && day.exercises[exerciseId(exercise.name)].done; }).length;
    return planned.length > 0 && completed / planned.length >= 0.5;
  }

  function buildCheckin(startIso, endIso, inProgress, midweek) {
    var stats = periodStats(startIso, endIso);
    var weighInDate = addDays(startIso, 3);
    var weighIn = weighInDate <= endIso ? weeklyWeighIn(weighInDate) : null;
    var priorWeighIn = weeklyWeighIn(addDays(weighInDate, -7));
    var change = weighIn?.weight != null && priorWeighIn?.weight != null ? weighIn.weight - priorWeighIn.weight : null;
    var notes = [], nutrition = [], calorieTotal = 0, proteinTotal = 0, nutritionDays = 0, proteinDays = 0, partialProtein = false;
    var training = [];
    var extraNutrients = midweek ? [] : [["fiber", "fiber"], ["addedSugar", "added sugar"]].map(function ([key, label]) {
      return {key: key, label: label, total: 0, days: 0, partial: false};
    });
    function nutrientText(label, amount, partial) {
      return amount == null ? label + " unknown" : Math.round(amount * 10) / 10 + " g " + label + (partial ? " (partial)" : "");
    }
    for (var iso = startIso; iso <= endIso; iso = addDays(iso, 1)) {
      var day = state.data.days[iso];
      var t = day ? totals(day) : { calories: 0, protein: 0 };
      var hasNutrition = Boolean(day && day.meals && day.meals.length);
      var hasProtein = hasNutrition && t.known.protein > 0;
      var proteinMissing = hasNutrition && t.known.protein < day.meals.length;
      if (hasNutrition) { calorieTotal += t.calories; nutritionDays++; }
      if (hasProtein) { proteinTotal += t.protein; proteinDays++; }
      if (proteinMissing) partialProtein = true;
      var proteinText = hasProtein ? Math.round(t.protein) + " g protein" + (proteinMissing ? " (partial)" : "") : "protein unknown";
      var extraText = hasNutrition ? extraNutrients.map(function (metric) {
        var known = t.known[metric.key];
        var value = known ? t[metric.key] : null;
        if (known) { metric.total += value; metric.days++; }
        if (known < day.meals.length) metric.partial = true;
        return " · " + nutrientText(metric.label, value, known < day.meals.length);
      }).join("") : "";
      nutrition.push(formatDate(iso, { weekday: "short", month: "short", day: "numeric" }) + ": " + (hasNutrition ? Math.round(t.calories) + " calories · " + proteinText + extraText : "No nutrition data logged") + " · weight " + (day && number(day.weight) ? number(day.weight).toFixed(1) + " lb" : "not logged") + " · water " + (day ? number(day.water) : 0) + " glasses");
      if (!day) continue;
      if (day.workout && day.workout.notes) notes.push(formatDate(iso, { weekday: "short" }) + ": " + day.workout.notes);
      var exerciseLines = Domain.outdoorActivities(day.cardio).map(function (entry) { return "  " + outdoorLabel(entry); });
      var priorRoute = day.cardio?.priorOutdoorRoute;
      if (priorRoute) exerciseLines.push("  Previously recorded route: " + (priorRoute.durationMinutes ?? "unknown") +
        " min · " + (priorRoute.distanceMiles ?? "unknown") + " mi");
      var plan = planForDate(iso);
      exercisesForPlan(plan).forEach(function (exercise) {
        var log = day.exercises && day.exercises[exerciseId(exercise.name)];
        if (!log || (!log.done && !log.load && !log.reps)) return;
        exerciseLines.push("  " + (log.done ? "✓ " : "• ") + (exercise.displayName || exercise.name) + (log.load ? " | " + log.load : "") + (log.reps ? " | " + log.reps : ""));
      });
      if (exerciseLines.length || (day.workout && day.workout.rating) || day.cardio?.result || plan.type === "Cardio" && day.cardio && (day.cardio.mode || plan.outdoorTrial && day.cardio.result)) {
        var cardioResult = day.cardio && day.cardio.result;
        var resultLine = cardioResult ? (Domain.cardioResultLocation(day.cardio) === "outdoors" || (Domain.cardioResultLocation(day.cardio) === "unknown" && plan.outdoorTrial) ? "\n  Route result: " : "\n  Treadmill result: ") + [cardioResult.durationMinutes != null ? cardioResult.durationMinutes + " min" : "", cardioResult.distanceMiles != null ? cardioResult.distanceMiles + " mi" : "", cardioResult.calories != null ? cardioResult.calories + " screen cal" : "", cardioResult.averageSpeedMph != null ? cardioResult.averageSpeedMph + " mph avg" : ""].filter(Boolean).join(" · ") : "";
        var durationInfo = Domain.cardioDurations(cardioSegmentsFor(plan), cardioResult);
        if (plan.type === "Cardio") resultLine += "\n  Planned work: " + (durationInfo.plannedWorkMinutes ?? "unknown") + " min · Cooldown: " + (durationInfo.plannedCooldownMinutes ?? "unknown") + " min · Recorded total: " + (durationInfo.recordedTotalMinutes ?? "unknown") + " min";
        if (cardioResult) resultLine += Domain.cardioIssues(cardioResult).map(function (warning) { return "\n  Check result: " + warning; }).join("");
        var cardioChoiceLine = (plan.speedTrialAvailable || plan.shortTrialAvailable) && day.cardio && (day.cardio.mode || day.cardio.workSpeedTrial || typeof day.cardio.shortSpeedInclineTrial === "boolean") ? "\n  Cardio plan selected: " + (day.cardio.mode === "express" ? plan.shortTrialAvailable ? "Express · five-minute trial not used" : "Express · full-session speed option not used" : plan.shortTrialAvailable ? day.cardio.shortSpeedInclineTrial ? "Full · five-minute trial at minutes 25–30: 3.5 mph / incline setting 8; other blocks standard" : "Full · standard work-block speeds" : day.cardio.workSpeedTrial ? "Full · optional +0.1 mph during minutes 15–45; incline unchanged" : "Full · standard work-block speeds") : "";
        training.push(formatDate(iso, { weekday: "short", month: "short", day: "numeric" }) + " · " + plan.title + (day.workout.rating ? " · " + day.workout.rating : "") + (day.cardio && day.cardio.location ? "\n  Location: " + (day.cardio.location === "outdoors" ? "Outdoors" : "Treadmill") : "") + "\n" + exerciseLines.join("\n") + resultLine + cardioChoiceLine);
      }
    }
    function extraTotals(average) {
      return extraNutrients.map(function (metric) {
        var amount = metric.days ? (average ? metric.total / metric.days : metric.total) : null;
        return " · " + nutrientText(metric.label, amount, metric.partial) +
          (average && metric.days ? " (known values across " + metric.days + " " + (metric.days === 1 ? "day" : "days") + ")" : "");
      }).join("");
    }
    var checkin = midweek ? readMidweekCheckin(startIso) : readWeeklyCheckin(startIso);
    return [
      "VINNY WORKOUT 2.0 " + (midweek ? "MIDWEEK CHECK-IN" : "WEEKLY CHECK-IN") + (inProgress ? " · IN PROGRESS" : ""),
      formatDate(startIso, { month: "short", day: "numeric" }) + " to " + formatDate(endIso, { month: "short", day: "numeric", year: "numeric" }),
      "",
      "Race goal: " + Domain.raceGoal().name + " · " + Domain.raceGoal().dateLabel + " · " + Domain.raceGoal().location + " · Time limit " + Domain.raceGoal().timeLimit + " (" + Domain.raceGoal().paceLimit + "). " + Domain.raceGoal().objective,
      "Morning weights: " + (stats.weights.length ? stats.weights.map(function (w) { return w.toFixed(1); }).join(", ") + " lb" : "none logged"),
      "Weekly weigh-in: " + (weighIn ? weighInDate + " · " + (weighIn.weight == null ? "weight missing" : weighIn.weight.toFixed(1) + " lb") + " · visceral fat rating " + (weighIn.visceralFat ?? "missing") + bodyFatLabel(weighIn) : "missing"),
      "Week-over-week weigh-in change: " + (change == null ? "not available" : (change > 0 ? "+" : "") + change.toFixed(1) + " lb"),
      "Strength sessions: " + stats.strengthDone + " completed",
      "Cardio sessions: " + stats.cardioDone + " completed",
      "Recorded cardio: " + cardioTotalsLabel(stats.cardioMinutes),
      "Protein target days (at least " + state.data.targets.proteinMin + " g): " + stats.proteinDays,
      "Calorie target days: " + stats.calorieDays,
      "",
      "Daily summary:",
      nutrition.join("\n"),
      "Weekly nutrition totals: " + (nutritionDays ? Math.round(calorieTotal) + " calories · " + (proteinDays ? Math.round(proteinTotal) + " g protein" + (partialProtein ? " (partial)" : "") : "protein unknown") + extraTotals(false) : "not available"),
      "Logged-day averages: " + (nutritionDays ? Math.round(calorieTotal / nutritionDays) + " calories · " + (proteinDays ? Math.round(proteinTotal / proteinDays) + " g protein" + (partialProtein ? " (known values across " + proteinDays + " days)" : "") : "protein unknown") + extraTotals(true) : "not available"),
      "Current target zones: " + state.data.targets.calorieMin + " to " + state.data.targets.calorieMax + " calories (target " + state.data.targets.calories + ") · " + state.data.targets.proteinMin + " to " + state.data.targets.proteinMax + " g protein (target " + state.data.targets.protein + " g)",
      "",
      measurementCheckin(startIso, endIso),
      "",
      midweek ? "Midweek recovery (last updated " + (checkin.asOf || "not entered") + "):" : "Recovery check-in:",
      "Hunger: " + (checkin.hunger || "not entered") + (checkin.hunger ? "/10" : ""),
      "Energy: " + (checkin.energy || "not entered") + (checkin.energy ? "/10" : ""),
      "Average sleep: " + (checkin.sleep || "not entered") + (checkin.sleep ? " hours" : ""),
      "Soreness: " + (optionalNumber(checkin.soreness) == null ? "not entered" : checkin.soreness + "/10"),
      "Recovery notes: " + (checkin.recoveryNotes || "none entered"),
      "",
      "Training details:",
      training.length ? training.join("\n") : "No exercise details entered.",
      "",
      "Cardio notification timing:",
      cardioTimingForWeek(startIso, endIso),
      "",
      "Notes:",
      notes.length ? notes.join("\n") : "No notes entered.",
      "",
      midweek ? "Please retrieve and visually review every available saved progress photo for this week plus baseline and prior comparisons. Review actual Mon–Wed training, cardio effort, weekly weigh-in, nutrition, and recovery. Propose any Thu–Sat changes with reasons; use a Friday follow-up if an adjustment needs checking." : "Please retrieve and visually review every available saved progress photo for this week plus baseline and prior comparisons. Review my weekly weigh-ins, saved waist history, adherence, recovery, and exercise logs, then give me justified changes for next week."
    ].join("\n");
  }

  function measurementCheckin(startIso, endIso) {
    var waistLines = [], photoLines = [], excludedWeights = [];
    for (var iso = startIso; iso <= endIso; iso = addDays(iso, 1)) {
      var day = state.data.days[iso];
      if (!day) continue;
      var waist = waistAverage(day), label = formatDate(iso, { weekday: "short", month: "short", day: "numeric" });
      if (number(day.weight) && day.weightTiming === "other") excludedWeights.push(label + ": " + number(day.weight).toFixed(1) + " lb · after food/drinks/exercise; retained in daily log, excluded from morning average");
      if (waist != null) waistLines.push(label + ": " + waist.toFixed(2) + " in · readings " + day.waist.first + (String(day.waist.second || "").trim() ? " / " + day.waist.second : " (one reading)"));
      var views = ["front", "side", "back"].filter(function (view) { return day.photos && day.photos[view]; });
      if (views.length) photoLines.push(label + ": " + views.join(", "));
    }
    var prior = Object.keys(state.data.days || {}).filter(function (iso) { return iso < startIso && waistAverage(state.data.days[iso]) != null; }).sort().pop();
    return "Morning-trend exclusions:\n" + (excludedWeights.length ? excludedWeights.join("\n") : "None marked.") + "\n\nSaved waist readings (inches):\n" + (waistLines.length ? waistLines.join("\n") : "None logged in this period.") + (prior ? "\nPrevious reading: " + formatDate(prior, { month: "short", day: "numeric" }) + " · " + waistAverage(state.data.days[prior]).toFixed(2) + " in" : "") + "\n\nSaved progress photos:\n" + (photoLines.length ? photoLines.join("\n") : "None saved in this period.") + "\nPhoto originals are stored privately in the dashboard. This text export lists available views, not image attachments; retrieve originals for visual analysis.";
  }

  function summarizeCardioTiming(day) {
    var alerts = day.alerts || [], receipts = day.receipts || [];
    if (!alerts.length) return "";
    var sessions = Array.from(new Set(alerts.map(function (alert) { return alert.sessionId; })));
    return sessions.map(function (sessionId) {
      var scheduled = alerts.filter(function (alert) { return alert.sessionId === sessionId; }).sort(function (a, b) { return a.dueAt - b.dueAt; });
      var firstReceipts = new Map();
      receipts.filter(function (receipt) { return receipt.sessionId === sessionId; }).sort(function (a, b) { return a.receivedAt - b.receivedAt; }).forEach(function (receipt) { if (!firstReceipts.has(receipt.index)) firstReceipts.set(receipt.index, receipt); });
      var attempted = scheduled.filter(function (alert) { return Number.isFinite(alert.sentAt); });
      var accepted = scheduled.filter(function (alert) { return alert.acceptedCount > 0; });
      var device = Array.from(firstReceipts.values());
      var serverDelays = attempted.map(function (alert) { return (alert.sentAt - alert.dueAt) / 1000; });
      var phoneDelays = device.map(function (receipt) { return (receipt.receivedAt - receipt.dueAt) / 1000; });
      function delayStats(values) { return values.length ? "average " + (values.reduce(function (sum, value) { return sum + value; }, 0) / values.length).toFixed(1) + "s, range " + Math.min.apply(Math, values).toFixed(1) + " to " + Math.max.apply(Math, values).toFixed(1) + "s" : "not captured"; }
      var lines = [formatDate(day.date, { weekday: "short", month: "short", day: "numeric" }) + ": " + scheduled.length + " alerts scheduled; " + accepted.length + " accepted by push service; " + device.length + " device receipts captured.",
        "  Server send delay: " + delayStats(serverDelays) + ". Device receipt delay: " + delayStats(phoneDelays) + "."];
      var go = firstReceipts.get("start");
      if (go) lines.push("  GO reached a device " + ((go.receivedAt - go.dueAt) / 1000).toFixed(1) + "s after the scheduled start.");
      var retried = scheduled.filter(function (alert) { return alert.attempts > 1; });
      if (retried.length) lines.push("  " + retried.length + " alerts needed more than one send attempt.");
      var issues = scheduled.filter(function (alert) { return alert.status === "expired" || alert.status === "retrying" || alert.status === "no-subscriber" || alert.failedCount > 0; });
      if (issues.length) lines.push("  Delivery issues: " + issues.map(function (alert) { return (alert.index === "start" ? "GO" : "alert " + (alert.index + 1)) + " " + alert.status; }).join("; ") + ".");
      var outliers = device.filter(function (receipt) { var delay = (receipt.receivedAt - receipt.dueAt) / 1000; return delay > 10 || delay < -1; });
      if (outliers.length) lines.push("  Device timing outliers: " + outliers.map(function (receipt) { var minute = Math.round((receipt.dueAt - scheduled[0].dueAt) / 60000); return (receipt.index === "start" ? "GO" : "minute " + minute) + " " + ((receipt.receivedAt - receipt.dueAt) / 1000).toFixed(1) + "s"; }).join("; ") + ".");
      return lines.join("\n");
    }).join("\n");
  }

  function cardioTimingForWeek(startIso, endIso) {
    var saved = state.data.cardioTimingReports || {}, lines = [];
    for (var iso = startIso; iso <= endIso; iso = addDays(iso, 1)) if (saved[iso]) lines.push(saved[iso]);
    return (lines.length ? lines.join("\n") : "No timing records captured for this week.") + "\nDevice receipt means the notification handler received the push, not that it was read. Delay uses the device clock and first captured receipt per alert; missing receipts do not prove a missed notification. Raw timing records are retained for 30 days; saved weekly summaries remain available.";
  }

  async function serviceWorkerReceipts(type, ids) {
    var registration = state.serviceWorker;
    var worker = registration && registration.active;
    if (!worker) return { receipts: [] };
    return await new Promise(function (resolve) {
      var channel = new MessageChannel();
      var timeout = setTimeout(function () { channel.port1.close(); resolve({ receipts: [] }); }, 3000);
      channel.port1.onmessage = function (event) { clearTimeout(timeout); channel.port1.close(); resolve(event.data || { receipts: [] }); };
      worker.postMessage({ type: type, ids: ids || [] }, [channel.port2]);
    });
  }

  async function diagnosticFetch(path, options) {
    var controller = new AbortController();
    var timeout = setTimeout(function () { controller.abort(); }, 8000);
    try { return await apiFetch(path, Object.assign({}, options, { signal: controller.signal })); }
    finally { clearTimeout(timeout); }
  }

  async function syncCardioReceipts() {
    if (localMode || !localStorage.getItem(TOKEN_KEY)) return;
    if (state.receiptSyncPromise) return state.receiptSyncPromise;
    state.receiptSyncPromise = (async function () {
      var stored = await serviceWorkerReceipts("cardio-receipts-get");
      for (var index = 0; index < (stored.receipts || []).length; index += 100) {
        var receipts = stored.receipts.slice(index, index + 100);
        var response = await diagnosticFetch("/notifications/cardio-receipts", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ receipts: receipts }) });
        var result = await response.json();
        await serviceWorkerReceipts("cardio-receipts-delete", result.acknowledged || []);
      }
    })();
    try { await state.receiptSyncPromise; } catch (ignore) {} finally { state.receiptSyncPromise = null; }
  }

  async function refreshCardioTiming(force, requestedRange) {
    if (localMode || !localStorage.getItem(TOKEN_KEY)) return;
    var range = requestedRange || selectedCheckinRange(), key = range.start + ":" + range.end;
    var fetched = state.timingFetched || (state.timingFetched = {});
    var requests = state.timingRequests || (state.timingRequests = {});
    if (requests[key]) return requests[key];
    if (!force && Date.now() - (fetched[key] || 0) < 60000) return;
    fetched[key] = Date.now();
    requests[key] = (async function () {
      try {
        await syncCardioReceipts();
        var response = await diagnosticFetch("/notifications/cardio-timing?start=" + encodeURIComponent(range.start) + "&end=" + encodeURIComponent(range.end), { method: "GET" });
        var result = await response.json();
        var reports = state.data.cardioTimingReports || (state.data.cardioTimingReports = {});
        var changed = false;
        (result.days || []).forEach(function (day) { var summary = summarizeCardioTiming(day); if (summary && summary !== reports[day.date]) { reports[day.date] = summary; changed = true; } });
        if (changed) queueSave(false);
        var selected = selectedCheckinRange(), output = document.getElementById("checkin-output");
        if (output) output.value = buildCheckin(selected.start, selected.end, selected.inProgress);
      } catch (ignore) { delete fetched[key]; }
    })();
    try { await requests[key]; } finally { delete requests[key]; }
  }

  function bindViewEvents() {
    var openGuide = document.getElementById("open-food-guide");
    if (openGuide) openGuide.addEventListener("click", openFoodGuide);
    document.querySelectorAll("[data-date]").forEach(function (button) { button.addEventListener("click", function () { state.revealedPhoto = null; state.selectedDate = button.dataset.date; render(); }); });
    document.querySelectorAll("[data-week-shift]").forEach(function (button) { button.addEventListener("click", function () { state.revealedPhoto = null; state.selectedDate = addDays(state.selectedDate, Number(button.dataset.weekShift)); render(); }); });
    document.querySelectorAll("[data-this-week]").forEach(function (button) { button.addEventListener("click", function () { state.revealedPhoto = null; state.selectedDate = TODAY; render(); }); });
    document.querySelectorAll("[data-progress-range]").forEach(function (button) { button.addEventListener("click", function () { state.progressRange = button.dataset.progressRange === "all" ? "all" : Number(button.dataset.progressRange); render(); }); });
    var progressMetric = document.getElementById("progress-metric");
    if (progressMetric) progressMetric.addEventListener("change", function () { state.progressMetric = progressMetric.value; render(); });
    var progressExercise = document.getElementById("progress-exercise");
    if (progressExercise) progressExercise.addEventListener("change", function () { state.progressExercise = progressExercise.value; render(); });
    var calorieTarget = document.getElementById("calorie-target");
    if (calorieTarget) calorieTarget.addEventListener("change", function () { var value = clamp(number(calorieTarget.value), 1200, 4000); state.data.targets.calories = value; state.data.targets.calorieMin = value - 100; state.data.targets.calorieMax = value + 100; queueSave(true); });
    var proteinTarget = document.getElementById("protein-target");
    if (proteinTarget) proteinTarget.addEventListener("change", function () { var value = clamp(number(proteinTarget.value), 50, 300); state.data.targets.protein = value; state.data.targets.proteinMin = value - 10; state.data.targets.proteinMax = value + 10; queueSave(true); });
    if (state.view !== "today") {
      var checkinWeek = document.getElementById("checkin-week");
      if (checkinWeek) { refreshCardioTiming(); checkinWeek.addEventListener("change", function () { state.checkinWeekStart = checkinWeek.value; render(); }); }
      var copy = document.getElementById("copy-checkin");
      if (copy) copy.addEventListener("click", copyCheckin);
      var midweekCopy = document.getElementById("copy-midweek");
      if (midweekCopy) midweekCopy.addEventListener("click", copyMidweekCheckin);
      var backup = document.getElementById("download-backup");
      if (backup) backup.addEventListener("click", downloadBackup);
      var lock = document.getElementById("lock-tracker");
      if (lock) lock.addEventListener("click", lockTracker);
      var enableNotifications = document.getElementById("enable-notifications");
      if (enableNotifications) enableNotifications.addEventListener("click", enablePushNotifications);
      document.querySelectorAll("[data-reminder-toggle]").forEach(function (input) { input.addEventListener("change", function () { reminderSettings()[input.dataset.reminderToggle] = input.checked; queueSave(false); }); });
      document.querySelectorAll("[data-reminder-time]").forEach(function (input) { input.addEventListener("change", function () {
        var parts = input.dataset.reminderTime.split(".");
        var value = normalizedReminderTime(input.value);
        input.value = value;
        if (parts.length === 2) reminderSettings()[parts[0]][Number(parts[1])] = value;
        else reminderSettings()[parts[0]] = value;
        queueSave(false);
      }); });
      document.querySelectorAll("[data-reminder-number]").forEach(function (input) { input.addEventListener("change", function () { reminderSettings()[input.dataset.reminderNumber] = clamp(number(input.value), 300, 1200); queueSave(false); }); });
      var pauseReminders = document.getElementById("pause-reminders");
      if (pauseReminders) pauseReminders.addEventListener("click", function () { reminderSettings().pausedDate = reminderSettings().pausedDate === TODAY ? "" : TODAY; queueSave(true); });
      document.querySelectorAll("[data-weekly-checkin]").forEach(function (input) { input.addEventListener("change", function () { var range = selectedCheckinRange(); weeklyCheckin(range.start)[input.dataset.weeklyCheckin] = input.value.trim(); queueSave(true); }); });
      document.querySelectorAll("[data-midweek-checkin]").forEach(function (input) { input.addEventListener("change", function () {
        if (input.reportValidity && !input.reportValidity()) return;
        var start = startOfWeek(TODAY);
        state.data.midweekCheckins = state.data.midweekCheckins || {};
        if (!state.data.midweekCheckins[start]) state.data.midweekCheckins[start] = {};
        state.data.midweekCheckins[start][input.dataset.midweekCheckin] = input.value.trim();
        state.data.midweekCheckins[start].asOf = TODAY;
        queueSave(false);
      }); });
      return;
    }

    document.getElementById("open-workout").addEventListener("click", function (event) {
      var resume = event.currentTarget.textContent === "Resume workout";
      state.workoutFocus = true;
      state.openStrengthExercise = nextWorkoutSet(getDay(state.selectedDate), planForDate(state.selectedDate))?.id ?? null;
      render();
      if (resume) highlightNextSet(true);
    });
    function closeWorkout() {
      var dialog = document.getElementById("workout-area");
      if (dialog.contains(document.activeElement)) document.activeElement.blur();
      state.workoutFocus = false;
      dialog.close();
      releaseDialogScrollLock();
      render();
      document.getElementById("open-workout").focus({ preventScroll: true });
    }
    document.getElementById("back-to-daily").addEventListener("click", closeWorkout);
    document.getElementById("workout-area").addEventListener("cancel", function (event) {
      event.preventDefault();
      closeWorkout();
    });
    document.getElementById("meal-diary-toggle").addEventListener("click", function (event) {
      var panel = document.getElementById("meal-diary");
      var open = panel.hidden;
      state.openMealDiaryDate = open ? state.selectedDate : null;
      panel.hidden = !open;
      event.currentTarget.setAttribute("aria-expanded", String(open));
    });
    document.getElementById("quick-log-food").addEventListener("click", function () { openMealDialog(false); });
    var dailyDate = state.selectedDate;
    var weightDetails = document.getElementById("daily-weight-details");
    var photoDetails = document.getElementById("daily-photo-details");
    weightDetails?.addEventListener("toggle", function () {
      if (weightDetails.isConnected) state.openDailyWeightDate = weightDetails.open ? dailyDate : null;
    });
    photoDetails?.addEventListener("toggle", function () {
      if (!photoDetails.isConnected) return;
      state.openDailyPhotosDate = photoDetails.open ? dailyDate : null;
      if (!photoDetails.open && /:(front|side|back)$/.test(state.revealedPhoto)) {
        state.revealedPhoto = null;
        render();
      }
    });
    document.getElementById("weight")?.addEventListener("change", function (event) {
      getDay(dailyDate).weight = event.target.value;
      queueSave();
    });
    document.getElementById("weight-standard")?.addEventListener("change", function (event) {
      getDay(dailyDate).weightTiming = event.target.checked ? "morning" : "other";
      queueSave(false);
    });
    document.querySelectorAll("[data-weekly-weigh-in]").forEach(function (input) {
      var iso = state.selectedDate;
      input.addEventListener("change", function () {
        if (iso < FIRST_WEEKLY_WEIGH_IN || dayKey(iso) !== "Wed" || iso > TODAY) return;
        var field = input.dataset.weeklyWeighIn;
        var value = optionalNumber(input.value);
        if (field === "bodyFatPercent") {
          value = Domain.bodyFatEstimate(input.value);
          var invalid = input.validity?.badInput || (input.value !== "" && value == null);
          input.setCustomValidity(invalid ? "Enter a body fat percentage from 3 to 60, with up to one decimal place." : "");
          if (invalid) { input.reportValidity(); return; }
        } else if (input.validity?.valid === false) return;
        if (value != null && value < (field === "weight" ? 0.1 : 0)) return;
        var day = getDay(iso);
        day.weeklyWeighIn = Object.assign({ weight: null, visceralFat: null }, day.weeklyWeighIn, { [field]: value });
        queueSave(false);
      });
    });
    document.querySelectorAll("[data-water-step]").forEach(function (button) {
      button.addEventListener("click", function () {
        var step = Number(button.dataset.waterStep);
        var day = getDay(dailyDate);
        day.water = clamp(number(day.water) + step, 0, 30);
        var restoreFocus = document.activeElement === button;
        queueSave(true);
        if (restoreFocus) document.querySelector('[data-water-step="' + step + '"]')?.focus({ preventScroll: true });
      });
    });
    document.getElementById("day-note").addEventListener("change", function (event) { getDay(state.selectedDate).workout.notes = event.target.value; queueSave(); });
    document.getElementById("session-rating").addEventListener("change", function (event) { getDay(state.selectedDate).workout.rating = event.target.value; queueSave(); });
    document.querySelectorAll("[data-exercise-done]").forEach(function (input) {
      input.addEventListener("change", function () {
        var id = input.dataset.exerciseDone;
        var advance = input.checked && id === state.openStrengthExercise && Boolean(input.closest("[data-strength-exercise]"));
        if (advance) {
          var day = getDay(state.selectedDate), plan = planForDate(state.selectedDate);
          state.openStrengthExercise = nextWorkoutSet(day, plan, id)?.id ?? null;
        }
        updateExercise(id, "done", input.checked);
        if (advance) focusStrengthRow(state.openStrengthExercise ?? id);
      });
    });
    document.querySelectorAll("[data-exercise-load]").forEach(function (input) {
      input.addEventListener("change", function () {
        if (input.dataset.strengthWeight !== undefined && input.value === "custom") editStrengthWeight(input);
        else if (input.type !== "number" || Number(input.value) > 0 && input.reportValidity()) {
          updateExercise(input.dataset.exerciseLoad, "load", input.value);
        }
      });
    });
    document.querySelectorAll("[data-exercise-reps]").forEach(function (input) { input.addEventListener("change", function () { updateExercise(input.dataset.exerciseReps, "reps", input.value); }); });
    document.querySelectorAll("[data-exercise-set]").forEach(function (input) { input.addEventListener("change", function () { updateExerciseSet(input.dataset.exerciseSet, Number(input.dataset.setIndex), input.value); }); });
    document.querySelectorAll("[data-open-strength-exercise]").forEach(function (button) {
      button.addEventListener("click", function () {
        if (document.activeElement?.matches("[data-exercise-set]")) document.activeElement.blur();
        showStrengthExercise(button.dataset.openStrengthExercise);
      });
    });
    document.querySelectorAll("[data-form-clip]").forEach(function (clip) {
      var panel = clip.closest("details");
      clip.addEventListener("error", function () {
        clip.hidden = true;
        panel.querySelector(".strength-form-stills").hidden = false;
      });
      panel.addEventListener("toggle", function () {
        if (!panel.open) { clip.pause(); return; }
        if (!panel.isConnected || clip.hidden) return;
        if (!clip.hasAttribute("src")) clip.src = clip.dataset.formClip;
        if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) clip.play().catch(function () {});
      });
    });
    document.querySelectorAll("[data-set-action]").forEach(function (button) {
      var controls = button.closest("[data-strength-log]");
      var nextInput = function () { return controls.querySelector("[data-next-set] [data-exercise-set]"); };
      button.addEventListener("pointerdown", function (event) {
        if (document.activeElement === nextInput()) event.preventDefault();
      });
      button.addEventListener("click", function () {
        var input = nextInput();
        if (!input) return;
        if (!hasStrengthSet(input.value)) { input.focus(); return; }
        updateExerciseSet(input.dataset.exerciseSet, Number(input.dataset.setIndex), input.value);
      });
    });
    document.querySelectorAll("[data-open-strength-effort]").forEach(function (button) {
      button.addEventListener("click", function () {
        var controls = button.closest("[data-strength-log]");
        controls.dataset.effortOpened = "true";
        var panel = controls.querySelector("[data-strength-effort]");
        panel.hidden = false;
        button.hidden = true;
        panel.querySelector("button")?.focus({preventScroll: true});
      });
    });
    document.querySelectorAll("[data-add-set]").forEach(function (button) { button.addEventListener("click", function () { addExerciseSet(button.dataset.addSet); }); });
    document.querySelectorAll("[data-add-side-plank-set]").forEach(function (button) { button.addEventListener("click", function () { addSidePlankSet(button.dataset.addSidePlankSet); }); });
    document.querySelectorAll("[data-load-feel]").forEach(function (button) {
      button.addEventListener("click", function () {
        var id = button.dataset.loadFeel, day = getDay(state.selectedDate), plan = planForDate(state.selectedDate);
        var card = button.closest("[data-strength-exercise]");
        var advance = false;
        if (card && !card.hasAttribute("data-strength-finished") && !card.querySelector("[data-strength-details]").hidden) {
          var exercise = exercisesForPlan(plan).find(function (item) { return exerciseId(item.name) === id; });
          var progress = strengthSetProgress(exercise, day.exercises[id] || {});
          advance = progress.logged === progress.required;
          if (advance) state.openStrengthExercise = nextWorkoutSet(day, plan, id)?.id ?? null;
        }
        updateExercise(id, "loadFeel", button.dataset.feel);
        if (advance) focusStrengthRow(state.openStrengthExercise ?? id);
      });
    });
    document.querySelectorAll("[data-timer-start]").forEach(function (button) { button.addEventListener("click", function () { toggleExerciseTimer(button.dataset.timerStart); }); });
    document.querySelectorAll("[data-timer-reset]").forEach(function (button) { button.addEventListener("click", function () { resetExerciseTimer(button.dataset.timerReset); }); });
    document.querySelectorAll("[data-timer-duration]").forEach(function (select) { select.addEventListener("change", function () { setExerciseTimerDuration(select.dataset.timerDuration, Number(select.value)); }); });
    document.querySelectorAll("[data-log-outdoor-cardio]").forEach(function (button) {
      button.addEventListener("click", openOutdoorCardio);
    });
    document.querySelectorAll("[data-add-photo]").forEach(function (button) { button.addEventListener("click", function () { openPhotoDialog(button.dataset.addPhoto); }); });
    document.querySelectorAll("[data-reveal-photo]").forEach(function (button) { button.addEventListener("click", function () { togglePhotoReveal(button.dataset.revealPhoto); }); });
    document.querySelectorAll("[data-remove-photo]").forEach(function (button) { button.addEventListener("click", function () { removePhoto(button.dataset.removePhoto); }); });
    document.querySelectorAll("[data-retry-photo]").forEach(function (button) { button.addEventListener("click", function () { retryPhoto(button); }); });
    document.querySelectorAll("[data-remove-meal]").forEach(function (button) { button.addEventListener("click", function () { getDay(state.selectedDate).meals.splice(Number(button.dataset.removeMeal), 1); queueSave(true); }); });
    document.querySelectorAll("[data-edit-meal]").forEach(function (button) { button.addEventListener("click", function () { var index = Number(button.dataset.editMeal); openMealDialog(true, getDay(state.selectedDate).meals[index], { date: state.selectedDate, index: index }); }); });
    document.querySelectorAll("[data-meal-quantity]").forEach(function (button) { button.addEventListener("click", function () { var index = Number(button.dataset.mealIndex), meal = getDay(state.selectedDate).meals[index]; setMealQuantity(index, (number(meal.quantity) || 1) + Number(button.dataset.mealQuantity)); }); });
    document.querySelectorAll("[data-meal-quantity-input]").forEach(function (input) { input.addEventListener("change", function () { setMealQuantity(Number(input.dataset.mealQuantityInput), input.value); }); });
    document.querySelectorAll("[data-reveal-meal-photo]").forEach(function (button) { button.addEventListener("click", function () { var key = state.selectedDate + ":meal:" + button.dataset.revealMealPhoto; state.revealedPhoto = state.revealedPhoto === key ? null : key; render(); }); });
    document.querySelectorAll("[data-review-pending]").forEach(function (button) { button.addEventListener("click", function () { reviewPendingMeal(button.dataset.reviewPending); }); });
    document.querySelectorAll("[data-retry-pending]").forEach(function (button) { button.addEventListener("click", function () { retryPendingMeal(button.dataset.retryPending, true); }); });
    document.querySelectorAll("[data-discard-pending]").forEach(function (button) { button.addEventListener("click", function () { discardPendingMeal(button.dataset.discardPending); }); });
    var startCardioButton = document.getElementById("start-cardio");
    if (startCardioButton) startCardioButton.addEventListener("click", startCardioSession);
    var cancelCardioButton = document.getElementById("cancel-cardio");
    if (cancelCardioButton) cancelCardioButton.addEventListener("click", cancelCardioSession);
    var cancelCardioCountdown = document.getElementById("cancel-cardio-countdown");
    if (cancelCardioCountdown) cancelCardioCountdown.addEventListener("click", cancelCardioSession);
    document.querySelectorAll("[data-cardio-mode]").forEach(function (button) { button.addEventListener("click", function () { state.cardioMode = button.dataset.cardioMode; render(); }); });
    document.querySelectorAll("[data-cardio-location]").forEach(function (button) {
      button.addEventListener("click", function () {
        var locationChoice = button.dataset.cardioLocation;
        if (!["treadmill", "outdoors"].includes(locationChoice) || !planForDate(state.selectedDate).locationChoice || cardioLocationLocked(state.selectedDate)) return;
        var day = getDay(state.selectedDate);
        if (day.cardio.result) day.cardio.resultLocation = Domain.cardioResultLocation(day.cardio);
        day.cardio.location = locationChoice;
        queueSave(true);
      });
    });
    var walkOnlyChoice = document.getElementById("cardio-walk-only");
    if (walkOnlyChoice) walkOnlyChoice.addEventListener("change", function () {
      var plan = planForDate(state.selectedDate), day = getDay(state.selectedDate);
      if (!plan.walkOnlyAvailable || cardioLocationLocked(state.selectedDate)) { render(); return; }
      day.cardio.walkOnly = walkOnlyChoice.checked;
      queueSave(true);
    });
    var speedTrial = document.getElementById("cardio-speed-trial");
    if (speedTrial) speedTrial.addEventListener("change", function () {
      var plan = planForDate(state.selectedDate), day = state.data.days[state.selectedDate];
      if (!plan.speedTrialAvailable || state.cardioMode === "express" || day && day.cardio && (day.cardio.status === "active" || day.cardio.status === "complete") || state.cardioCountdown && state.cardioCountdown.date === state.selectedDate) { render(); return; }
      day = getDay(state.selectedDate);
      day.cardio.workSpeedTrial = speedTrial.checked;
      queueSave(true);
    });
    var shortTrial = document.getElementById("cardio-short-trial");
    if (shortTrial) shortTrial.addEventListener("change", function () {
      var plan = planForDate(state.selectedDate), day = state.data.days[state.selectedDate];
      if (!plan.shortTrialAvailable || state.cardioMode === "express" || day && day.cardio && (day.cardio.status === "active" || day.cardio.status === "complete") || state.cardioCountdown && state.cardioCountdown.date === state.selectedDate) { render(); return; }
      day = getDay(state.selectedDate);
      day.cardio.shortSpeedInclineTrial = shortTrial.checked;
      day.cardio.workSpeedTrial = false;
      queueSave(true);
    });
    var runWalkStep = document.getElementById("cardio-run-walk-step");
    if (runWalkStep) runWalkStep.addEventListener("change", function () {
      var progression = planForDate(state.selectedDate).runWalkProgression;
      var step = Number(runWalkStep.value);
      if (cardioLocationLocked(state.selectedDate) || !progression?.options[step] || step > progression.maxAvailableStep) return;
      getDay(state.selectedDate).cardio.runWalkStep = step;
      queueSave(true);
    });
    var progressionReady = document.getElementById("cardio-progression-ready");
    if (progressionReady) progressionReady.addEventListener("change", function () {
      if (cardioLocationLocked(state.selectedDate)) return;
      getDay(state.selectedDate).cardio.progressionReady = progressionReady.checked;
      queueSave(true);
    });
    var raceSpeedTrial = document.getElementById("race-run-speed-trial");
    if (raceSpeedTrial) raceSpeedTrial.addEventListener("change", function () {
      var plan = planForDate(state.selectedDate);
      if (cardioLocationLocked(state.selectedDate) || !plan.raceRunWalk?.speedAvailable || plan.walkOnlyEnabled) return;
      getDay(state.selectedDate).cardio.raceSpeedTrial = raceSpeedTrial.checked;
      queueSave(true);
    });
    document.querySelectorAll("[data-race-run-check]").forEach(function (input) {
      input.addEventListener("change", function () { saveRaceRunWalkCheck(input.dataset.raceRunCheck, input.value); });
    });
    var raceNewShoes = document.getElementById("race-run-new-shoes");
    if (raceNewShoes) raceNewShoes.addEventListener("change", function () { saveRaceRunWalkCheck("newShoes", raceNewShoes.checked); });
    document.querySelectorAll("[data-cardio-result]").forEach(function (input) {
      if (input.dataset.cardioResult === "durationMinutes") input.addEventListener("input", function () {
        var warnings = document.querySelector("#workout-area [data-cardio-warnings]");
        var unreadable = warnings?.querySelector("[data-unreadable-elapsed]");
        if (!unreadable) return;
        unreadable.hidden = Domain.numeric(input.value) > 0;
        warnings.hidden = !warnings.querySelector(":scope > :not([hidden])");
      });
      input.addEventListener("change", function () {
        var field = input.dataset.cardioResult, value = optionalNumber(input.value);
        var error = field === "incline" && !Domain.inclineValid(input.value) ? "Incline must be 0 to 15."
          : field === "durationMinutes" && value != null && value <= 0 ? "Enter positive elapsed minutes or leave blank." : "";
        input.setCustomValidity(error);
        if (error) { input.reportValidity(); return; }
        var day = getDay(state.selectedDate);
        day.cardio.result = day.cardio.result || {};
        day.cardio.result[field] = value;
        if (field === "durationMinutes" && hasStaleElapsedWarning(day.cardio.result)) {
          clearStaleElapsedWarning(day.cardio.result);
          var warnings = document.querySelector("#workout-area [data-cardio-warnings]");
          warnings?.querySelector("[data-unreadable-elapsed]")?.remove();
          if (warnings && !warnings.children.length) warnings.hidden = true;
        }
        day.cardio.resultLocation = planForDate(state.selectedDate).outdoorTrial ? "outdoors" : "treadmill";
        queueSave(false);
      });
    });
  }

  function updateExercise(id, field, value) {
    var day = getDay(state.selectedDate);
    if (!day.exercises[id]) day.exercises[id] = {};
    var log = day.exercises[id];
    var targetLoadChanged = field === "load" && log.repTarget != null &&
      (Domain.numeric(log.load) ?? log.load) !== (Domain.numeric(value) ?? value);
    if (targetLoadChanged) delete log.repTarget;
    log[field] = value;
    if (field === "done") delete log.autoCompleted;
    var planned = exercisesForPlan(planForDate(state.selectedDate));
    var exercise = planned.find(function (item) { return exerciseId(item.name) === id; });
    if (targetLoadChanged && exercise?.repTarget != null) log.repTarget = exercise.repTarget;
    if ((field === "done" || field === "loadFeel" && state.selectedDate >= "2026-11-18") && value && !day.exercises[id].load) {
      var initialLoad = initialExerciseLoad(exercise, id, state.selectedDate);
      if (initialLoad != null) day.exercises[id].load = initialLoad;
    }
    var wasComplete = day.workout.completed;
    day.workout.completed = planned.every(function (exercise) { return day.exercises[exerciseId(exercise.name)] && day.exercises[exerciseId(exercise.name)].done; });
    if (field === "done" && value) showExerciseFeedback(id, planned, day, wasComplete);
    queueSave(field === "done" || field === "load" || field === "loadFeel");
  }

  function updateExerciseSet(id, index, value, date) {
    date = date || state.selectedDate;
    var day = getDay(date);
    if (!day.exercises[id]) day.exercises[id] = {};
    var exercise = exercisesForPlan(planForDate(date)).find(function (item) { return exerciseId(item.name) === id; });
    var sets = exercise && exercise.name === "Side Plank" ? sidePlankSets(day.exercises[id]) : exerciseSets(day.exercises[id], exercise || { prescription: "1 set" });
    if (String(sets[index] ?? "") === String(value)) return;
    if (exercise?.repTarget != null && Domain.numeric(value) > 0) day.exercises[id].repTarget = exercise.repTarget;
    sets[index] = value;
    day.exercises[id].sets = sets;
    if (date >= "2026-11-18" && number(value) > 0 && !day.exercises[id].load &&
      (exercise?.equipment?.type === "dumbbell" || exercise?.tempoPushUp)) {
      day.exercises[id].load = initialExerciseLoad(exercise, id, date);
    }
    day.exercises[id].reps = sets.filter(function (item) { return item !== ""; }).join(", ");
    var requiredEntries = exercise && exercise.name === "Side Plank" ? 4 : prescribedSetCount(exercise || { prescription: "1 set" });
    var prescribedSetsComplete = sets.slice(0, requiredEntries).length === requiredEntries && sets.slice(0, requiredEntries).every(function (item) {
      return String(item == null ? "" : item).trim() !== "" && number(item) > 0;
    });
    var completionChanged = false;
    if (prescribedSetsComplete && !day.exercises[id].done) {
      day.exercises[id].done = true;
      day.exercises[id].autoCompleted = true;
      if (!day.exercises[id].load) {
        var initialLoad = initialExerciseLoad(exercise, id, date);
        if (initialLoad != null) day.exercises[id].load = initialLoad;
      }
      completionChanged = true;
    } else if (!prescribedSetsComplete && day.exercises[id].done && day.exercises[id].autoCompleted) {
      day.exercises[id].done = false;
      delete day.exercises[id].autoCompleted;
      completionChanged = true;
    }
    var planned = exercisesForPlan(planForDate(date));
    var wasWorkoutComplete = day.workout.completed;
    day.workout.completed = planned.every(function (plannedExercise) { return day.exercises[exerciseId(plannedExercise.name)] && day.exercises[exerciseId(plannedExercise.name)].done; });
    if (completionChanged && day.exercises[id].done) showExerciseFeedback(id, planned, day, wasWorkoutComplete);
    if (date !== state.selectedDate || state.view !== "today") {
      queueSave(false);
    } else if (state.workoutFocus) {
      var checkbox = Array.from(document.querySelectorAll("[data-exercise-done]")).find(function (input) { return input.dataset.exerciseDone === id; });
      if (checkbox) checkbox.checked = day.exercises[id].done;
      highlightNextSet(false);
      queueSave(false);
    } else queueSave(completionChanged);
  }

  function showExerciseFeedback(id, planned, day, wasWorkoutComplete) {
    var done = planned.filter(function (exercise) { return day.exercises[exerciseId(exercise.name)] && day.exercises[exerciseId(exercise.name)].done; }).length;
    if (day.workout.completed && !wasWorkoutComplete) showFeedback("Workout complete—great job. You finished all " + planned.length + " exercises.", "success");
    else showFeedback("Exercise " + done + " of " + planned.length + " complete—keep going.", "success");
  }

  function setExerciseTimerDuration(id, seconds) {
    stopExerciseTimerInterval();
    releaseTimerWakeLock();
    state.exerciseTimer = { id: id, date: state.selectedDate, duration: seconds, remaining: seconds, endAt: 0, running: false, interval: null };
    render();
  }

  function toggleExerciseTimer(id) {
    var select = document.querySelector('[data-timer-duration="' + id + '"]');
    var seconds = select ? Number(select.value) : 30;
    if (state.exerciseTimer?.id !== id || state.exerciseTimer.date !== state.selectedDate) {
      stopExerciseTimerInterval();
      releaseTimerWakeLock();
      state.exerciseTimer = { id: id, date: state.selectedDate, duration: seconds, remaining: seconds, endAt: 0, running: false, interval: null };
    }
    var timer = state.exerciseTimer;
    if (timer.running) {
      if (timer.endAt <= Date.now()) { tickExerciseTimer(); return; }
      timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
      stopExerciseTimerInterval();
      timer.running = false;
      releaseTimerWakeLock();
      render();
      return;
    }
    if (timer.remaining <= 0) timer.remaining = timer.duration;
    timer.running = true;
    timer.endAt = Date.now() + timer.remaining * 1000;
    timer.interval = setInterval(tickExerciseTimer, 250);
    acquireTimerWakeLock();
    render();
  }

  function tickExerciseTimer() {
    var timer = state.exerciseTimer;
    if (!timer || !timer.running) return;
    timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
    var onTimerDate = timer.date === state.selectedDate && state.view === "today";
    var display = onTimerDate && document.querySelector('[data-timer-display="' + timer.id + '"]');
    if (display) display.textContent = formatTimer(timer.remaining);
    if (timer.remaining > 0) return;
    var id = timer.id, duration = timer.duration;
    stopExerciseTimerInterval();
    timer.running = false;
    releaseTimerWakeLock();
    if (navigator.vibrate) navigator.vibrate([180, 80, 180]);
    logCompletedTimedSet(id, duration, timer.date);
    if (onTimerDate) {
      var start = document.querySelector('[data-timer-start="' + id + '"]');
      if (start) start.textContent = "Start";
    }
  }

  function logCompletedTimedSet(id, seconds, date) {
    var day = getDay(date);
    var exercise = exercisesForPlan(planForDate(date)).find(function (item) { return exerciseId(item.name) === id; });
    if (!exercise) return;
    var log = day.exercises[id] || {};
    var sets = exercise.name === "Side Plank" ? sidePlankSets(log) : exerciseSets(log, exercise);
    var index = sets.findIndex(function (value) { return number(value) <= 0; });
    if (index < 0) {
      showFeedback("Timer complete—this exercise is already fully logged.", "success");
      return;
    }
    updateExerciseSet(id, index, String(seconds), date);
    if (date === state.selectedDate && state.view === "today") {
      var input = document.getElementById("set-" + id + "-" + index);
      if (input) input.value = String(seconds);
    }
  }

  function resetExerciseTimer(id) {
    var timer = state.exerciseTimer;
    if (!timer || timer.id !== id || timer.date !== state.selectedDate) return;
    stopExerciseTimerInterval();
    timer.running = false;
    timer.remaining = timer.duration;
    releaseTimerWakeLock();
    render();
  }

  function stopExerciseTimerInterval() {
    if (state.exerciseTimer && state.exerciseTimer.interval) clearInterval(state.exerciseTimer.interval);
    if (state.exerciseTimer) state.exerciseTimer.interval = null;
  }

  async function acquireTimerWakeLock() {
    if (!state.exerciseTimer || !state.exerciseTimer.running || document.hidden || state.timerWakeLock) return;
    if (!("wakeLock" in navigator)) { showFeedback("Your phone does not support keeping the screen awake automatically. Keep the dashboard visible during the timer.", "warning"); return; }
    try {
      state.timerWakeLock = await navigator.wakeLock.request("screen");
      state.timerWakeLock.addEventListener("release", function () { state.timerWakeLock = null; });
    } catch (error) { showFeedback("Screen wake protection could not start. Keep the dashboard visible during the timer.", "warning"); }
  }

  async function releaseTimerWakeLock() {
    var lock = state.timerWakeLock;
    state.timerWakeLock = null;
    if (lock) try { await lock.release(); } catch (ignore) {}
  }

  function addExerciseSet(id) {
    var day = getDay(state.selectedDate);
    if (!day.exercises[id]) day.exercises[id] = {};
    var exercise = exercisesForPlan(planForDate(state.selectedDate)).find(function (item) { return exerciseId(item.name) === id; });
    var sets = exerciseSets(day.exercises[id], exercise || { prescription: "1 set" });
    sets.push("");
    day.exercises[id].sets = sets;
    queueSave(true);
  }

  function addSidePlankSet(id) {
    var day = getDay(state.selectedDate);
    if (!day.exercises[id]) day.exercises[id] = {};
    var sets = sidePlankSets(day.exercises[id]);
    sets.push("", "");
    day.exercises[id].sets = sets;
    day.exercises[id].reps = sets.filter(function (item) { return item !== ""; }).join(", ");
    queueSave(true);
  }

  function togglePhotoReveal(side) {
    var key = state.selectedDate + ":" + side;
    if (document.getElementById("daily-photo-details")?.open) state.openDailyPhotosDate = state.selectedDate;
    state.revealedPhoto = state.revealedPhoto === key ? null : key;
    render();
  }

  function mealFromNutrition(source, fallbackNotes) {
    var meal = {
      name: source.name || "Meal", protein: optionalNumber(source.protein), calories: number(source.calories), carbs: optionalNumber(source.carbs), fat: optionalNumber(source.fat),
      fiber: optionalNumber(source.fiber), saturatedFat: optionalNumber(source.saturatedFat), addedSugar: optionalNumber(source.addedSugar), sodium: optionalNumber(source.sodium),
      notes: source.notes || fallbackNotes || "", category: MEAL_CATEGORIES.includes(source.category) ? source.category : "",
      estimateConfidence: source.estimateConfidence || source.confidence || "saved favorite", estimateAssumptions: source.estimateAssumptions || source.assumptions || "",
      nutritionBasis: source.nutritionBasis || "Saved favorite", includedItems: source.includedItems || "", quantity: 1
    };
    meal.perServing = nutritionSnapshot(meal, 1);
    return meal;
  }

  function nutritionSnapshot(meal, divisor) {
    var result = {}, amount = Math.max(0.25, number(divisor) || 1);
    NUTRITION_FIELDS.forEach(function (field) {
      var value = optionalNumber(meal[field]);
      result[field] = value == null ? null : value / amount;
    });
    return result;
  }

  function setMealQuantity(index, quantity) {
    var day = getDay(state.selectedDate), meal = day.meals[index];
    if (!meal) return;
    var oldQuantity = Math.max(0.25, number(meal.quantity) || 1);
    var next = clamp(Math.round(number(quantity) * 4) / 4, 0.25, 50);
    meal.perServing = meal.perServing || nutritionSnapshot(meal, oldQuantity);
    meal.quantity = next;
    NUTRITION_FIELDS.forEach(function (field) {
      var value = optionalNumber(meal.perServing[field]);
      meal[field] = value == null ? null : Math.round(value * next * 10) / 10;
    });
    queueSave(true);
  }

  function useSelectedFavorite(id) {
    var favorite = favoriteById(id);
    if (!favorite) return;
    state.selectedFavoriteId = favorite.id;
    state.adjustingFavoriteId = favorite.id;
    openMealDialog(true, favorite);
  }

  function collapseFavoritePicker() {
    state.favoritesOpen = false;
    state.favoriteManagerOpen = false;
  }

  function clearFavoriteAdjustment() {
    state.adjustingFavoriteId = null;
    state.adjustingFavoriteQuantity = 1;
    state.mealReviewQuantity = null;
  }

  function updateFavoriteAdjustment(quantity) {
    var old = state.mealReviewQuantity || 1;
    var next = clamp(Math.round(number(quantity) * 2) / 2, 0.5, 50);
    NUTRITION_FIELDS.forEach(function (field) {
      var input = document.getElementById("meal-result-" + field.replace(/[A-Z]/g, function (letter) { return "-" + letter.toLowerCase(); }));
      var value = optionalNumber(input.value);
      input.value = value == null ? "" : Math.round(value / old * next * 10) / 10;
    });
    state.mealReviewQuantity = next;
    state.adjustingFavoriteQuantity = next;
    document.getElementById("favorite-portion-quantity").value = next;
  }

  function bindFavoritePickerEvents() {
    document.querySelectorAll("[data-food-favorite]").forEach(function (button) {
      button.addEventListener("click", function () { useSelectedFavorite(button.dataset.foodFavorite); });
    });
  }

  function openFavoriteManager() {
    document.getElementById("food-favorite-manager").innerHTML = renderFavoriteManager();
    document.querySelectorAll("#food-favorite-manager [data-favorite-name]").forEach(function (input) {
      input.addEventListener("change", function () { updateFavorite(input.dataset.favoriteName, "name", input.value.trim() || "Favorite meal"); });
    });
    document.querySelectorAll("#food-favorite-manager [data-favorite-category]").forEach(function (select) {
      select.addEventListener("change", function () { updateFavorite(select.dataset.favoriteCategory, "category", select.value); });
    });
    document.querySelectorAll("#food-favorite-manager [data-remove-favorite]").forEach(function (button) {
      button.addEventListener("click", function () { removeFavorite(button.dataset.removeFavorite); openFavoriteManager(); });
    });
    showMealSheet("manage");
  }

  function syncFoodSheetViewport() {
    var dialog = document.getElementById("meal-dialog");
    if (!dialog?.open) return;
    var viewport = window.visualViewport;
    var available = viewport ? viewport.height : window.innerHeight;
    var height = Math.min(680, Math.max(180, available - 16));
    dialog.style.setProperty("--food-sheet-height", height + "px");
    dialog.style.setProperty("--food-sheet-top", ((viewport?.offsetTop || 0) + available - height - 8) + "px");
  }

  function showMealSheet(view) {
    state.mealSheetView = view;
    if (["favorites", "describe", "manual"].includes(view)) state.mealSheetTab = view;
    document.querySelectorAll("[data-food-panel]").forEach(function (panel) { panel.hidden = panel.dataset.foodPanel !== view; });
    document.getElementById("food-tabs").hidden = view === "review" || view === "manage";
    document.getElementById("food-sheet-back").hidden = view !== "review" && view !== "manage";
    document.getElementById("food-sheet-title").textContent = view === "review" ? "Review" : view === "manage" ? "Manage favorites" : "Log food";
    document.querySelectorAll("[data-food-tab]").forEach(function (button) {
      var active = button.dataset.foodTab === view;
      button.setAttribute("aria-selected", String(active));
      button.tabIndex = active ? 0 : -1;
    });
    var fields = document.getElementById("meal-fields");
    var host = document.getElementById(view === "manual" ? "meal-manual-fields" : "meal-review-fields");
    if (fields && host) host.append(fields);
    document.getElementById("favorite-portion-adjustment").hidden = view !== "review";
    document.getElementById("food-manage-favorites").hidden = view !== "favorites";
    document.getElementById("analyze-meal").hidden = view !== "describe";
    document.getElementById("manual-meal").hidden = view !== "manual";
    document.getElementById("save-meal").hidden = view !== "review";
    document.getElementById("meal-dialog").dataset.view = view;
    document.getElementById("meal-error").textContent = "";
    syncFoodSheetViewport();
  }

  function chicagoMealTime() {
    return new Intl.DateTimeFormat("en-GB", { timeZone: "America/Chicago", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date());
  }

  function syncMealTimeLabel() {
    var date = document.getElementById("meal-date").value;
    var time = document.getElementById("meal-time").value;
    document.getElementById("meal-when-label").textContent = (date === chicagoToday() ? "Today" : formatDate(date, { month: "short", day: "numeric" })) + ", " + (state.mealTimeIsNow ? "now" : time || "time unknown");
  }

  function updateFavorite(id, field, value) {
    var favorite = favoriteById(id);
    if (!favorite) return;
    favorite[field] = field === "category" ? validCategory(value) : value;
    favorite.updatedAt = new Date().toISOString();
    queueSave(false);
  }

  function removeFavorite(id) {
    var favorite = favoriteById(id);
    if (!favorite || !confirm("Remove " + favorite.name + " from favorites?")) return;
    state.data.favorites = state.data.favorites.filter(function (item) { return item.id !== id; });
    if (state.selectedFavoriteId === id) state.selectedFavoriteId = null;
    queueSave(true);
  }

  function openMealDialog(manual, source, editing) {
    var favoriteId = !editing && source && source.id && favoriteById(source.id) ? source.id : null;
    clearFavoriteAdjustment();
    state.adjustingFavoriteId = favoriteId;
    state.mealReviewQuantity = editing ? Math.max(0.25, number(source?.quantity) || 1) : 1;
    state.adjustingFavoriteQuantity = state.mealReviewQuantity;
    state.mealSheetTab = favoriteId ? "favorites" : manual ? "manual" : "favorites";
    state.mealEstimate = null;
    state.activePendingMealId = null;
    state.editingMeal = editing || null;
    clearMealPhotoPreview();
    document.getElementById("meal-favorites-slot").innerHTML = renderFavoritePicker();
    bindFavoritePickerEvents();
    document.getElementById("meal-notes").value = source?.notes || "";
    clearPhotoInputs("meal-photo", "meal-photo-camera");
    document.getElementById("keep-meal-photo").checked = Boolean(source?.photo);
    var existingPhoto = document.getElementById("meal-existing-photo");
    existingPhoto.hidden = !source?.photo;
    existingPhoto.innerHTML = source?.photo ? '<img alt="Saved private meal photo" data-photo-ref="' + esc(photoRefValue(source.photo)) + '"><span>Saved private photo</span>' : '';
    document.getElementById("duplicate-meal-edit").hidden = !editing;
    document.getElementById("meal-date").value = editing?.date || state.selectedDate;
    document.getElementById("meal-time").value = editing ? source?.occurredAt?.time || "" : chicagoMealTime();
    state.mealTimeIsNow = !editing;
    document.getElementById("meal-when").hidden = true;
    document.getElementById("meal-when-toggle").setAttribute("aria-expanded", "false");
    document.querySelector("#meal-result .food-more-options").open = false;
    document.getElementById("save-meal-favorite").checked = false;
    document.getElementById("favorite-category-wrap").hidden = true;
    document.getElementById("favorite-portion-quantity").value = state.mealReviewQuantity;
    showMealResult(source || { name: "", calories: null, protein: null, carbs: null, fat: null, fiber: null, saturatedFat: null, addedSugar: null, sodium: null, category: defaultMealCategory(), confidence: "Manual entry", nutritionBasis: "Manual" }, false);
    showMealSheet(source ? "review" : manual ? "manual" : "favorites");
    syncMealTimeLabel();
    openDashboardDialog(document.getElementById("meal-dialog"));
    syncFoodSheetViewport();
    document.getElementById("meal-close").focus({ preventScroll: true });
    hydratePhotos();
  }

  function duplicateEditingMeal() {
    var editing = state.editingMeal;
    if (!editing) return;
    var source = state.data.days[editing.date] && state.data.days[editing.date].meals[editing.index];
    if (!source) return;
    var copy = JSON.parse(JSON.stringify(source));
    copy.name = (copy.name || "Meal") + " copy";
    delete copy.photo;
    delete copy.logTiming;
    delete copy.occurredAt;
    getDay(editing.date).meals.push(copy);
    document.getElementById("meal-dialog").close();
    state.editingMeal = null;
    queueSave(true);
  }

  function showMealResult(result, review = true) {
    state.mealEstimate = result;

    document.getElementById("meal-result-name").value = result.name || (review ? "Meal" : "");
    document.getElementById("meal-result-calories").value = result.calories == null ? "" : result.calories;
    document.getElementById("meal-result-protein").value = result.protein == null ? "" : result.protein;
    document.getElementById("meal-result-carbs").value = result.carbs == null ? "" : result.carbs;
    document.getElementById("meal-result-fat").value = result.fat == null ? "" : result.fat;
    document.getElementById("meal-result-fiber").value = result.fiber == null ? "" : result.fiber;
    document.getElementById("meal-result-saturated-fat").value = result.saturatedFat == null ? "" : result.saturatedFat;
    document.getElementById("meal-result-added-sugar").value = result.addedSugar == null ? "" : result.addedSugar;
    document.getElementById("meal-result-sodium").value = result.sodium == null ? "" : result.sodium;
    document.getElementById("meal-confidence").textContent = foodUiText((result.confidence || "Estimate") + " · Review before saving" + (mealEnergyWarning(result) ? " · Calories and macros differ; check the source." : ""));
    document.getElementById("meal-included-items").textContent = result.includedItems ? "Included: " + foodUiText(result.includedItems) : "";
    document.getElementById("meal-nutrition-basis").textContent = foodUiText((result.nutritionBasis ? "Reported nutrition basis: " + result.nutritionBasis + ". " : "") + "AI confidence is not independent label/menu verification. " + (mealEnergyWarning(result) ? "Calories and macros disagree substantially; review the original source before saving. Neither total is automatically corrected." : "Check the portion and source before relying on the estimate."));
    document.getElementById("meal-assumptions").textContent = foodUiText(result.assumptions || "Nutrition values are estimates.");
    setFavoriteCategory(result.category || defaultMealCategory(), Boolean(result.category));
    if (review) {
      state.mealReviewQuantity = state.mealReviewQuantity || 1;
      document.getElementById("favorite-portion-quantity").value = state.mealReviewQuantity;
      showMealSheet("review");
      document.getElementById("meal-close").focus({ preventScroll: true });
    }
  }

  function setFavoriteCategory(category, recommended) {
    category = validCategory(category);
    document.querySelectorAll('input[name="favorite-category"]').forEach(function (input) { input.checked = input.value === category; });
    document.getElementById("favorite-category-note").textContent = recommended ? "Suggested from this meal. You can change it." : "Choose where you want this favorite to live.";
  }

  async function analyzeMeal() {
    var notes = document.getElementById("meal-notes").value.trim();
    var file = selectedPhotoFile("meal-photo", "meal-photo-camera");
    if (!notes && !file) { document.getElementById("meal-error").textContent = "Add a photo, notes, or both."; return; }
    var button = document.getElementById("analyze-meal");
    button.disabled = true;
    button.textContent = "Estimating…";
    if (file) document.getElementById("meal-photo-status").textContent = "Photo received. Uploading and estimating.";
    document.getElementById("meal-error").textContent = "";
    try {
      var pending = {
        id: crypto.randomUUID(), date: state.selectedDate, createdAt: new Date().toISOString(), notes: notes,
        photoId: "", localImage: "", keepPhoto: document.getElementById("keep-meal-photo").checked,
        status: "pending", result: null, retryAt: "", lastError: ""
      };
      if (file) {
        var blob = await compressImage(file, 900, 900, 0.72);
        if (localMode) pending.localImage = await blobToDataUrl(blob);
        else {
          pending.photoId = state.selectedDate + "-meal-pending-" + pending.id + ".jpg";
          await uploadPhoto(pending.photoId, blob);
        }
      }
      state.data.pendingMeals.push(pending);
      state.activePendingMealId = pending.id;
      queueSave(false);
      await saveData();
      await runPendingEstimate(pending, true);
    } catch (error) {
      document.getElementById("meal-error").textContent = error.message || "That meal could not be saved.";
    } finally {
      button.disabled = false;
      button.textContent = "Estimate for me";
    }
  }

  function findPendingMeal(id) {
    return (state.data.pendingMeals || []).find(function (meal) { return meal.id === id; });
  }

  async function runPendingEstimate(pending, reviewOnSuccess) {
    if (!pending || pending.status === "estimating") return false;
    pending.status = "estimating";
    pending.lastError = "";
    queueSave(true);
    try {
      var response = await apiFetch("/meals/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ notes: pending.notes, photoId: pending.photoId, image: pending.localImage }) });
      pending.result = await response.json();
      pending.status = "ready";
      pending.retryAt = "";
      queueSave(false);
      if (reviewOnSuccess) {
        state.activePendingMealId = pending.id;
        showMealResult(pending.result);

        var photoStatus = document.getElementById("meal-photo-status");
        if (photoStatus && (pending.photoId || pending.localImage)) photoStatus.textContent = "Photo uploaded and analyzed successfully.";
      } else {
        if (pending.date && pending.date !== state.selectedDate) showFeedback("Meal estimate ready for " + formatDate(pending.date, { month: "short", day: "numeric" }) + ".", "success");
        render();
      }
      return true;
    } catch (error) {
      pending.status = "waiting";
      pending.lastError = error.code || "temporary";
      pending.retryAt = error.retryAt || new Date(Date.now() + 30 * 60 * 1000).toISOString();
      state.activePendingMealId = null;
      queueSave(false);
      await saveData();
      if (document.getElementById("meal-dialog").open) document.getElementById("meal-dialog").close();
      showFeedback("Your meal photo was saved safely and will be analyzed automatically.", "warning");
      render();
      schedulePendingRetry();
      return false;
    }
  }

  async function retryPendingMeal(id, manual) {
    var pending = findPendingMeal(id);
    if (!pending || pending.status === "ready") return;
    if (!manual && pending.retryAt && new Date(pending.retryAt).getTime() > Date.now()) return;
    await runPendingEstimate(pending, false);
  }

  async function retryDuePendingMeals() {
    var due = (state.data.pendingMeals || []).filter(function (meal) {
      return meal.status !== "ready" && meal.status !== "estimating" && (!meal.retryAt || new Date(meal.retryAt).getTime() <= Date.now());
    });
    for (var i = 0; i < due.length; i++) {
      await retryPendingMeal(due[i].id, false);
      if (due[i].lastError === "daily_limit") break;
    }
    schedulePendingRetry();
  }

  function schedulePendingRetry() {
    clearTimeout(state.pendingRetryTimer);
    var times = (state.data.pendingMeals || []).filter(function (meal) { return meal.status !== "ready" && meal.retryAt; }).map(function (meal) { return new Date(meal.retryAt).getTime(); }).filter(Number.isFinite);
    if (!times.length) return;
    var wait = Math.max(1000, Math.min.apply(Math, times) - Date.now());
    state.pendingRetryTimer = setTimeout(retryDuePendingMeals, Math.min(wait, 2147483647));
  }

  function startPendingRetry() {
    if (state.pendingRetryStarted) return;
    state.pendingRetryStarted = true;
    setTimeout(retryDuePendingMeals, 750);
  }

  function reviewPendingMeal(id) {
    var pending = findPendingMeal(id);
    if (!pending || !pending.result) return;
    state.activePendingMealId = id;
    state.editingMeal = null;
    state.mealEstimate = pending.result;
    clearMealPhotoPreview();
    document.getElementById("meal-favorites-slot").innerHTML = renderFavoritePicker();
    bindFavoritePickerEvents();
    document.getElementById("meal-notes").value = pending.notes || "";
    clearPhotoInputs("meal-photo", "meal-photo-camera");
    document.getElementById("meal-date").value = pending.date || state.selectedDate;
    document.getElementById("meal-time").value = chicagoMealTime();
    state.mealTimeIsNow = true;
    state.mealReviewQuantity = 1;
    state.mealSheetTab = "describe";
    document.getElementById("meal-when").hidden = true;
    document.getElementById("meal-when-toggle").setAttribute("aria-expanded", "false");
    syncMealTimeLabel();
    document.getElementById("keep-meal-photo").checked = Boolean(pending.keepPhoto);
    document.getElementById("save-meal-favorite").checked = false;
    document.getElementById("favorite-category-wrap").hidden = true;
    document.getElementById("meal-error").textContent = "";
    if (pending.photoId || pending.localImage) {
      document.getElementById("meal-photo-preview").hidden = false;
      document.getElementById("meal-photo-preview").classList.add("status-only");
      document.getElementById("meal-photo-status").textContent = "Photo uploaded and analyzed successfully.";
    }
    state.adjustingFavoriteId = null;
    showMealResult(pending.result);
    openDashboardDialog(document.getElementById("meal-dialog"));
    document.getElementById("meal-close").focus({ preventScroll: true });
  }

  async function discardPendingMeal(id) {
    var pending = findPendingMeal(id);
    if (!pending || !confirm("Discard this saved meal entry?")) return;
    if (pending.photoId && !localMode) {
      try { await apiFetch("/photos/" + encodeURIComponent(pending.photoId), { method: "DELETE" }); } catch (ignore) {}
    }
    state.data.pendingMeals = state.data.pendingMeals.filter(function (meal) { return meal.id !== id; });
    queueSave(true);
  }

  async function saveMeal() {
    var pending = state.activePendingMealId && findPendingMeal(state.activePendingMealId);
    var editing = state.editingMeal;
    var existingMeal = editing && state.data.days[editing.date] && state.data.days[editing.date].meals[editing.index];
    var meal = {
      name: document.getElementById("meal-result-name").value.trim() || "Meal",
      calories: number(document.getElementById("meal-result-calories").value),
      protein: optionalNumber(document.getElementById("meal-result-protein").value),
      carbs: optionalNumber(document.getElementById("meal-result-carbs").value),
      fat: optionalNumber(document.getElementById("meal-result-fat").value),
      fiber: optionalNumber(document.getElementById("meal-result-fiber").value),
      saturatedFat: optionalNumber(document.getElementById("meal-result-saturated-fat").value),
      addedSugar: optionalNumber(document.getElementById("meal-result-added-sugar").value),
      sodium: optionalNumber(document.getElementById("meal-result-sodium").value),
      notes: document.getElementById("meal-notes").value.trim(),
      category: state.mealEstimate && MEAL_CATEGORIES.includes(state.mealEstimate.category) ? state.mealEstimate.category : "",
      estimateConfidence: state.mealEstimate && state.mealEstimate.confidence || "manual",
      estimateAssumptions: state.mealEstimate && state.mealEstimate.assumptions || "",
      includedItems: state.mealEstimate && state.mealEstimate.includedItems || "",
      nutritionBasis: state.mealEstimate && state.mealEstimate.nutritionBasis || "Manual"
    };
    meal.quantity = Math.max(0.25, number(state.mealReviewQuantity) || number(existingMeal && existingMeal.quantity) || 1);
    meal.perServing = nutritionSnapshot(meal, meal.quantity);
    var file = selectedPhotoFile("meal-photo", "meal-photo-camera");
    if (pending && pending.photoId && document.getElementById("keep-meal-photo").checked) {
      meal.photo = { id: pending.photoId };
    } else if (pending && pending.localImage && document.getElementById("keep-meal-photo").checked) {
      meal.photo = pending.localImage;
    } else if (file && document.getElementById("keep-meal-photo").checked) {
      try {
        var blob = await compressImage(file, 720, 960, 0.72);
        if (localMode) meal.photo = await blobToDataUrl(blob);
        else { var id = state.selectedDate + "-meal-" + crypto.randomUUID() + ".jpg"; await uploadPhoto(id, blob); meal.photo = { id: id }; }
      } catch (error) { document.getElementById("meal-error").textContent = "The macros are ready, but the optional photo could not be saved."; return; }
    } else if (existingMeal && existingMeal.photo && document.getElementById("keep-meal-photo").checked) {
      meal.photo = existingMeal.photo;
    }
    var mealDate = document.getElementById("meal-date").value || (pending ? pending.date : state.selectedDate);
    entryTimingTracker.inherit(existingMeal, meal);
    if (state.mealTimeIsNow && state.mealReviewQuantity != null) document.getElementById("meal-time").value = chicagoMealTime();
    meal.occurredAt = WorkoutEntryTiming.occurred(mealDate, document.getElementById("meal-time").value);
    var wantsFavorite = document.getElementById("save-meal-favorite").checked;
    var selectedCategory = wantsFavorite && document.querySelector('input[name="favorite-category"]:checked');
    if (wantsFavorite && !selectedCategory) { document.getElementById("meal-error").textContent = "Choose a favorite category before saving."; return; }
    if (editing && existingMeal) {
      if (editing.date === mealDate) state.data.days[editing.date].meals.splice(editing.index, 1, meal);
      else { state.data.days[editing.date].meals.splice(editing.index, 1); getDay(mealDate).meals.push(meal); }
    } else {
      getDay(mealDate).meals.push(meal);
    }
    if (wantsFavorite) {
      meal.category = selectedCategory.value;
      saveFavoriteFromMeal(meal, selectedCategory.value);
    } else if (state.adjustingFavoriteId) {
      var adjustedFavorite = favoriteById(state.adjustingFavoriteId);
      if (adjustedFavorite) { adjustedFavorite.useCount = number(adjustedFavorite.useCount) + 1; adjustedFavorite.lastUsedAt = new Date().toISOString(); }
    }
    if (pending) {
      state.data.pendingMeals = state.data.pendingMeals.filter(function (item) { return item.id !== pending.id; });
      if (pending.photoId && !meal.photo && !localMode) {
        try { await apiFetch("/photos/" + encodeURIComponent(pending.photoId), { method: "DELETE" }); } catch (ignore) {}
      }
    }
    if (existingMeal && existingMeal.photo && existingMeal.photo !== meal.photo && typeof existingMeal.photo === "object" && existingMeal.photo.id && !localMode) {
      try { await apiFetch("/photos/" + encodeURIComponent(existingMeal.photo.id), { method: "DELETE" }); } catch (ignore) {}
    }
    state.activePendingMealId = null;
    state.editingMeal = null;
    clearFavoriteAdjustment();
    document.getElementById("meal-dialog").close();
    collapseFavoritePicker();
    clearMealPhotoPreview();
    showMealFeedback(getDay(mealDate), meal.name);
    queueSave(true);
  }

  function saveFavoriteFromMeal(meal, category) {
    var key = String(meal.name || "").trim().toLowerCase();
    var existing = (state.data.favorites || []).find(function (favorite) { return String(favorite.name || "").trim().toLowerCase() === key; });
    var snapshot = mealFromNutrition(meal);
    delete snapshot.photo;
    if (existing) {
      Object.assign(existing, snapshot, { category: validCategory(category), useCount: number(existing.useCount) + 1, lastUsedAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
      return;
    }
    state.data.favorites.push(Object.assign(snapshot, { id: crypto.randomUUID(), category: validCategory(category), useCount: 1, lastUsedAt: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
  }

  function openPhotoDialog(side) {
    state.pendingPhotoSide = side;
    state.photoRequest = {};
    document.getElementById("photo-submit").textContent = side === "treadmill" ? "Analyze photo" : "Save photo";
    document.getElementById("photo-title").textContent = side === "treadmill" ? "Add treadmill results photo" : "Add " + side + " photo";
    document.getElementById("photo-help").textContent = side === "treadmill" ? "Photograph the full treadmill screen. Keep every extracted value reviewable before adding it to your notes." : "Use the same lighting, distance, posture, and clothing each time.";
    document.getElementById("photo-error").textContent = "";
    clearPhotoInputs("photo-input", "photo-camera-input");
    document.getElementById("photo-camera-input").setAttribute("capture", side === "back" ? "user" : "environment");
    document.getElementById("photo-selection").textContent = side === "back" ? "Take photo opens the selfie camera" : "Take photo opens the rear camera";
    openDashboardDialog(document.getElementById("photo-dialog"));
  }

  async function savePhoto() {
    var file = selectedPhotoFile("photo-input", "photo-camera-input");
    if (!file) { document.getElementById("photo-error").textContent = "Take a photo or choose one from your library."; return; }
    var button = document.getElementById("photo-submit");
    button.disabled = true;
    var side = state.pendingPhotoSide, date = state.selectedDate, request = state.photoRequest;
    var picker = document.getElementById("photo-dialog");
    button.textContent = side === "treadmill" ? "Reading photo..." : "Saving...";
    try {
      if (side === "treadmill") {
        var photo = await blobToDataUrl(await compressImage(file, 720, 960, 0.65));
        if (photo.length > 350000) throw new Error("Choose a smaller treadmill photo.");
        if (request !== state.photoRequest || !picker.open) return;
        var response = await apiFetch("/treadmill/analyze", { method: "POST", headers: {"Content-Type": "application/json"}, body: JSON.stringify({image: photo}) });
        var result = await response.json();
        if (request !== state.photoRequest || !picker.open) return;
        openTreadmillReview(date, photo, result);
        return;
      }
      var blob = await compressImage(file);
      var ref;
      if (localMode) {
        ref = await blobToDataUrl(blob);
      } else {
        var id = state.selectedDate + "-" + state.pendingPhotoSide + "-" + crypto.randomUUID() + ".jpg";
        await uploadPhoto(id, blob);
        ref = { id: id };
      }
      getDay(state.selectedDate).photos[state.pendingPhotoSide] = ref;
      document.getElementById("photo-dialog").close();
      queueSave(true);
    } catch (error) {
      if (request === state.photoRequest && picker.open) document.getElementById("photo-error").textContent = error.message || "Photo could not be saved.";
    } finally {
      button.disabled = false;
      button.textContent = state.pendingPhotoSide === "treadmill" ? "Analyze photo" : "Save photo";
    }
  }

  function openTreadmillReview(date, photo, result) {
    var form = document.getElementById("treadmill-review-form");
    form.reset();
    state.treadmillDraft = {date: date, photo: photo};
    document.getElementById("treadmill-review-photo").src = photo;
    var warnings = Domain.cardioIssues(result);
    if (result.durationMinutes == null && !warnings.some(function (warning) { return /time/i.test(warning); })) {
      warnings.push("Elapsed time could not be read.");
    }
    document.getElementById("treadmill-review-warnings").innerHTML = warnings.map(function (warning) { return "<li>" + esc(warning) + "</li>"; }).join("");
    ["durationMinutes", "distanceMiles", "calories", "averageSpeedMph", "incline"].forEach(function (field) {
      form.elements[field].value = result[field] ?? "";
    });
    document.getElementById("photo-dialog").close();
    openDashboardDialog(document.getElementById("treadmill-review"));
  }

  function confirmTreadmillReview(form) {
    var draft = state.treadmillDraft;
    if (!draft || !form.reportValidity()) return;
    var result = {};
    ["durationMinutes", "distanceMiles", "calories", "averageSpeedMph", "incline"].forEach(function (field) {
      result[field] = Domain.numeric(form.elements[field].value);
    });
    var day = getDay(draft.date);
    // One private snapshot write commits the compressed image and result as a pair.
    if (day.cardio.result && Domain.cardioResultLocation(day.cardio) === "outdoors") {
      day.cardio.priorOutdoorRoute = day.cardio.result;
    }
    day.photos.treadmill = draft.photo;
    day.cardio.result = result;
    day.cardio.resultLocation = "treadmill";
    state.treadmillDraft = null;
    document.getElementById("treadmill-review").close();
    queueSave(true);
  }

  function bodyFatLabel(entry) {
    return entry.bodyFatPercent == null ? "" : " · Body fat " + entry.bodyFatPercent.toFixed(1) + "% (scale estimate)";
  }

  function outdoorPaceLabel(seconds) {
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + " / mi";
  }

  function outdoorLabel(entry) {
    var activity = entry.activity === "run" ? "Outdoor run" : "Outdoor walk";
    return activity + " · " + entry.time + " Chicago · " + entry.distanceMiles + " mi · " + entry.durationMinutes +
      " min · " + outdoorPaceLabel(entry.paceSecondsPerMile) + (entry.notes ? " · " + entry.notes : "");
  }

  function savedStrengthDayActivities(day) {
    var cardio = day.cardio, labels = [];
    var result = cardio?.result;
    if (result || cardio?.status === "complete") {
      var location = Domain.cardioResultLocation(cardio);
      var label = location === "outdoors" ? "Outdoor cardio" : location === "treadmill" ? "Treadmill result" : "Saved cardio";
      var minutes = Domain.numeric(result?.durationMinutes);
      labels.push([label, minutes != null ? minutes + " min" : "",
        result?.distanceMiles != null ? result.distanceMiles + " mi" : "",
        result?.calories != null ? result.calories + " screen cal" : "",
        result?.averageSpeedMph != null ? result.averageSpeedMph + " mph avg" : "",
        !result && cardio.durationMinutes > 0 ? cardio.durationMinutes + " min (timer)" : ""
      ].filter(Boolean).join(" · "));
    }
    if (cardio?.priorOutdoorRoute) {
      var route = cardio.priorOutdoorRoute;
      labels.push("Previously recorded route · " + (route.durationMinutes ?? "Unknown") + " min · " + (route.distanceMiles ?? "Unknown") + " mi");
    }
    return labels.concat((day.extraActivities || []).filter(Boolean).map(function (entry) {
      return [entry.label || entry.name || entry.type || "Extra activity",
        entry.durationMinutes != null ? entry.durationMinutes + " min" : "", entry.rating, entry.note || entry.notes
      ].filter(Boolean).join(" · ");
    }));
  }

  function cardioTotalsLabel(minutes) {
    function format(value) { return Number(value.toFixed(2)) + " min"; }
    return "Outdoors " + format(minutes.outdoors) + " · Treadmill " + format(minutes.treadmill) +
      (minutes.unknown ? " · Location unknown " + format(minutes.unknown) : "") +
      " · Total " + format(minutes.outdoors + minutes.treadmill + minutes.unknown);
  }

  function outdoorFormEntry(form) {
    return Domain.outdoorActivity(Object.fromEntries(new FormData(form)));
  }

  function openOutdoorCardio() {
    var form = document.getElementById("outdoor-cardio-form");
    form.reset();
    form.elements.date.value = state.selectedDate;
    form.elements.date.max = TODAY;
    document.getElementById("outdoor-cardio-pace").textContent = "";
    document.getElementById("outdoor-cardio-error").textContent = "";
    openDashboardDialog(document.getElementById("outdoor-cardio"));
  }

  function saveOutdoorCardio(form) {
    var date = form.elements.date.value;
    var entry = outdoorFormEntry(form);
    if (!form.reportValidity() || !entry || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > TODAY) {
      document.getElementById("outdoor-cardio-error").textContent = "Enter a past or current date, a time, and positive distance and duration.";
      return;
    }
    var cardio = getDay(date).cardio;
    cardio.outdoorEntries = (cardio.outdoorEntries || []).concat(entry);
    document.getElementById("outdoor-cardio").close();
    queueSave(true);
  }

  async function removePhoto(side) {
    var day = getDay(state.selectedDate);
    var ref = day.photos[side];
    if (ref && typeof ref === "object" && ref.id && !localMode) {
      try { await apiFetch("/photos/" + encodeURIComponent(ref.id), { method: "DELETE" }); } catch (error) { state.sync = "Delete failed"; render(); return; }
    }
    day.photos[side] = null;
    queueSave(true);
  }

  function compressImage(file, requestedWidth, requestedHeight, quality) {
    return new Promise(function (resolve, reject) {
      var img = new Image();
      var url = URL.createObjectURL(file);
      img.onload = function () {
        URL.revokeObjectURL(url);
        var maxWidth = requestedWidth || 720, maxHeight = requestedHeight || 960;
        var ratio = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        var canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * ratio);
        canvas.height = Math.round(img.height * ratio);
        canvas.getContext("2d").drawImage(img, 0, 0, canvas.width, canvas.height);
        canvas.toBlob(function (blob) { blob ? resolve(blob) : reject(new Error("Photo conversion failed.")); }, "image/jpeg", quality || 0.72);
      };
      img.onerror = function () { URL.revokeObjectURL(url); reject(new Error("That image could not be opened.")); };
      img.src = url;
    });
  }

  function blobToDataUrl(blob) {
    return new Promise(function (resolve, reject) { var reader = new FileReader(); reader.onload = function () { resolve(reader.result); }; reader.onerror = reject; reader.readAsDataURL(blob); });
  }

  async function hydratePhotos() {
    var images = Array.from(document.querySelectorAll("img[data-photo-ref]"));
    await Promise.all(images.map(async function (img) {
      var ref = img.dataset.photoRef;
      var container = img.closest("[data-photo-container]");
      var markLoaded = function () { if (container) { container.classList.add("photo-loaded"); container.classList.remove("photo-failed"); var status = container.querySelector("[data-photo-status]"); if (status) status.textContent = "Photo ready"; } };
      if (ref.indexOf("data:") === 0) { img.src = ref; markLoaded(); return; }
      if (ref.indexOf("r2:") === 0) {
        if (state.photoUrls.has(ref)) { img.src = state.photoUrls.get(ref); markLoaded(); return; }
        try {
          var pending = state.photoRequests.get(ref);
          if (!pending) {
            pending = (async function () {
              var response = await apiFetch("/photos/" + encodeURIComponent(ref.slice(3)), { method: "GET" }, true);
              var blob = await response.blob();
              var url = URL.createObjectURL(blob);
              state.photoUrls.set(ref, url);
              return url;
            })();
            state.photoRequests.set(ref, pending);
            pending.then(function () { state.photoRequests.delete(ref); }, function () { state.photoRequests.delete(ref); });
          }
          img.src = await pending;
          markLoaded();
        } catch (error) {
          img.alt = "Photo unavailable";
          if (container) { container.classList.add("photo-failed"); var status = container.querySelector("[data-photo-status]"); if (status) status.textContent = "Photo could not load."; var retry = container.querySelector("[data-retry-photo]"); if (retry) retry.hidden = false; }
        }
      }
    }));
  }

  function retryPhoto(button) {
    var container = button.closest("[data-photo-container]");
    var img = container && container.querySelector("img[data-photo-ref]");
    if (!img) return;
    var ref = img.dataset.photoRef;
    if (state.photoUrls.has(ref)) URL.revokeObjectURL(state.photoUrls.get(ref));
    state.photoUrls.delete(ref);
    state.photoRequests.delete(ref);
    container.classList.remove("photo-failed", "photo-loaded");
    button.hidden = true;
    container.querySelector("[data-photo-status]").textContent = "Loading photo…";
    hydratePhotos();
  }

  function clearPhotoUrls() {
    state.photoUrls.forEach(function (url) { URL.revokeObjectURL(url); });
    state.photoUrls.clear();
    state.photoRequests.clear();
  }

  async function uploadPhoto(id, blob) {
    await apiFetch("/photos/" + encodeURIComponent(id), { method: "PUT", headers: { "Content-Type": "image/jpeg" }, body: blob }, true);
  }

  function urlBase64ToUint8Array(value) {
    var padding = "=".repeat((4 - value.length % 4) % 4);
    var raw = atob((value + padding).replace(/-/g, "+").replace(/_/g, "/"));
    return Uint8Array.from(raw, function (char) { return char.charCodeAt(0); });
  }

  async function refreshNotificationState() {
    if (!state.serviceWorker || !("PushManager" in window) || !("Notification" in window) || Notification.permission !== "granted") { state.notificationEnabled = false; return; }
    state.notificationEnabled = Boolean(await state.serviceWorker.pushManager.getSubscription());
  }

  async function enablePushNotifications() {
    var message = document.getElementById("notification-message");
    try {
      if (!state.serviceWorker || !("PushManager" in window) || !("Notification" in window)) throw new Error("Install this dashboard on your Home Screen to enable iPhone notifications.");
      var permission = await Notification.requestPermission();
      if (permission !== "granted") throw new Error("Notifications are blocked. Allow them in iPhone Settings, then try again.");
      var statusResponse = await apiFetch("/notifications/status", { method: "GET" });
      var status = await statusResponse.json();
      if (!status.publicKey) throw new Error("Notification setup is not finished yet.");
      var subscription = await state.serviceWorker.pushManager.getSubscription();
      if (!subscription) subscription = await state.serviceWorker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(status.publicKey) });
      var response = await apiFetch("/notifications/subscribe", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ subscription: subscription.toJSON(), timezone: "America/Chicago" }) });
      var saved = await response.json();
      localStorage.setItem(NOTIFICATION_DEVICE_KEY, saved.id);
      state.notificationEnabled = true;
      await apiFetch("/notifications/test", { method: "POST" });
      if (message) message.textContent = "Enabled. A test alert is on its way now.";
      else render();
    } catch (error) {
      if (message) message.textContent = error.message;
      else alert(error.message);
    }
  }

  async function startCardioSession() {
    if (planForDate(state.selectedDate).outdoorTrial || state.cardioStartingDate) return;
    state.cardioStartingDate = state.selectedDate;
    var startButton = document.getElementById("start-cardio");
    if (startButton) { startButton.disabled = true; startButton.textContent = "Preparing countdown…"; }
    try {
      if (!state.notificationEnabled) {
        await enablePushNotifications();
        await refreshNotificationState();
        if (!state.notificationEnabled) return;
      }
      var plan = planForDate(state.selectedDate);
      if (plan.outdoorTrial) return;
      var duration = cardioDuration(plan);
      var segments = cardioSegmentsFor(plan);
      var alerts = segments.slice(1).map(function (segment) {
        return { atMinutes: segment.start, title: cardioAlertTitle(segment), body: segment.cue };
      });
      alerts.push({ atMinutes: duration, title: duration + " minutes complete", body: plan.completionMessage || "Nice work, Vinny. The programmed walk and automatic cooldown are complete." });
      var first = segments[0];
      var startAlert = { title: "GO · Time to rock 🤘🏻", body: cardioSettingLabel(first) };
      var response = await apiFetch("/notifications/cardio/start", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ date: state.selectedDate, title: plan.title, durationMinutes: duration, countdownSeconds: 5, alerts: alerts, startAlert: startAlert }) });
      var result = await response.json();
      var day = getDay(state.selectedDate);
      var previousCardio = day.cardio;
      day.cardio = { ...day.cardio, resultLocation: day.cardio.result ? Domain.cardioResultLocation(day.cardio) : undefined, sessionId: result.id, startedAt: result.startedAt, status: "active", durationMinutes: duration, completedAt: "", result: day.cardio && day.cardio.result || null, workSpeedTrial: Boolean(plan.speedTrialAvailable && day.cardio && day.cardio.workSpeedTrial), shortSpeedInclineTrial: Boolean(plan.shortTrialAvailable && plan.shortTrialEnabled && state.cardioMode !== "express"), mode: state.cardioMode, location: "treadmill", walkOnly: Boolean(plan.walkOnlyAvailable && plan.walkOnlyEnabled) };
      if (plan.raceRunWalk) {
        day.cardio.raceRunWalk = {step: plan.raceRunWalk.step, speed: plan.raceRunWalk.speed, ...previousCardio.raceRunWalk};
      }
      entryTimingTracker.inherit(previousCardio, day.cardio);
      state.cardioCountdown = { date: state.selectedDate, startedAt: result.startedAt, first: first, remaining: number(result.countdownSeconds) || 5, go: false };
      startCardioStatusPolling();
      queueSave(true);
      startCardioCountdownClock();
    } catch (error) { alert(error.message || "Cardio alerts could not be started."); }
    finally { state.cardioStartingDate = null; render(); }
  }

  function startCardioCountdownClock() {
    clearInterval(state.cardioCountdownTimer);
    clearTimeout(state.cardioCountdownHideTimer);
    var countdown = state.cardioCountdown;
    if (!countdown) return;
    var startAt = new Date(countdown.startedAt).getTime();
    var tick = function () {
      if (!state.cardioCountdown || state.cardioCountdown.startedAt !== countdown.startedAt) return;
      var remaining = Math.max(0, Math.ceil((startAt - Date.now()) / 1000));
      state.cardioCountdown.remaining = remaining;
      var value = document.getElementById("cardio-countdown-value");
      if (value) value.textContent = remaining || "GO";
      if (remaining > 0) return;
      clearInterval(state.cardioCountdownTimer);
      state.cardioCountdownTimer = null;
      state.cardioCountdown.go = true;
      var card = document.getElementById("cardio-countdown-card");
      var label = document.getElementById("cardio-countdown-label");
      var cue = document.getElementById("cardio-countdown-cue");
      if (card) card.classList.add("go");
      if (label) label.textContent = "START THE TREADMILL";
      if (cue) cue.textContent = cardioSettingLabel(countdown.first);
      if (navigator.vibrate) navigator.vibrate([180, 80, 180]);
      state.cardioCountdownHideTimer = setTimeout(function () {
        if (state.cardioCountdown && state.cardioCountdown.startedAt === countdown.startedAt) {
          state.cardioCountdown = null;
          render();
        }
      }, 4000);
    };
    tick();
    if (state.cardioCountdown && !state.cardioCountdown.go) state.cardioCountdownTimer = setInterval(tick, 100);
  }

  function clearCardioCountdown() {
    clearInterval(state.cardioCountdownTimer);
    clearTimeout(state.cardioCountdownHideTimer);
    state.cardioCountdownTimer = null;
    state.cardioCountdownHideTimer = null;
    state.cardioCountdown = null;
  }

  async function cancelCardioSession() {
    var day = getDay(state.selectedDate);
    try { if (day.cardio && day.cardio.sessionId) await apiFetch("/notifications/cardio/" + encodeURIComponent(day.cardio.sessionId), { method: "DELETE" }); } catch (ignore) {}
    clearCardioCountdown();
    var previousCardio = day.cardio;
    day.cardio = { ...day.cardio, sessionId: "", startedAt: "", status: "cancelled", durationMinutes: 0, completedAt: "", result: day.cardio && day.cardio.result || null, workSpeedTrial: Boolean(day.cardio && day.cardio.workSpeedTrial), shortSpeedInclineTrial: Boolean(day.cardio && day.cardio.shortSpeedInclineTrial), mode: day.cardio && day.cardio.mode || state.cardioMode };
    entryTimingTracker.inherit(previousCardio, day.cardio);
    queueSave(true);
  }

  function completeCardioSession(date, sessionId, durationMinutes) {
    date = date || state.selectedDate;
    var day = getDay(date);
    if (sessionId && day.cardio && day.cardio.sessionId && day.cardio.sessionId !== sessionId) return false;
    if (day.cardio && day.cardio.status === "complete") return true;
    var plan = planForDate(date);
    if (!plan || plan.type !== "Cardio") return false;
    clearCardioCountdown();
    var duration = number(durationMinutes) || number(day.cardio && day.cardio.durationMinutes) || cardioDuration(plan);
    exercisesForPlan(plan).forEach(function (exercise) {
      var id = exerciseId(exercise.name);
      day.exercises[id] = Object.assign({}, day.exercises[id] || {}, { reps: duration, done: true, autoCompleted: true });
    });
    day.workout.completed = true;
    day.cardio = Object.assign({}, day.cardio || {}, { status: "complete", durationMinutes: duration, completedAt: new Date().toISOString() });
    clearInterval(state.cardioPollTimer);
    state.cardioPollTimer = null;
    showFeedback("Cardio complete—" + duration + " minutes logged automatically. Great work.", "success");
    queueSave(date === state.selectedDate);
    return true;
  }

  async function syncCardioCompletion() {
    var activeDates = Object.keys(state.data.days || {}).filter(function (date) { var day = state.data.days[date]; return day && day.cardio && day.cardio.status === "active"; });
    for (var i = 0; i < activeDates.length; i++) {
      var date = activeDates[i], day = state.data.days[date];
      var elapsed = Date.now() - new Date(day.cardio.startedAt).getTime();
      var duration = number(day.cardio.durationMinutes) || cardioDuration(planForDate(date));
      if (Number.isFinite(elapsed) && elapsed >= duration * 60 * 1000) { completeCardioSession(date, day.cardio.sessionId, duration); continue; }
      if (!day.cardio.sessionId || localMode) continue;
      try {
        var response = await apiFetch("/notifications/cardio/" + encodeURIComponent(day.cardio.sessionId), { method: "GET" });
        var result = await response.json();
        if (result.status === "complete") completeCardioSession(date, result.id, result.durationMinutes);
      } catch (ignore) {}
    }
  }

  function startCardioStatusPolling() {
    clearInterval(state.cardioPollTimer);
    state.cardioPollTimer = setInterval(function () { if (!document.hidden) syncCardioCompletion(); }, 15000);
    syncCardioCompletion();
  }

  function queueSave(redraw) {
    var day = state.data.days[state.selectedDate];
    if (hasStaleElapsedWarning(day?.cardio?.result)) {
      var cachedDay;
      try { cachedDay = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null")?.days?.[state.selectedDate]; } catch (_) {}
      if (JSON.stringify(day) !== JSON.stringify(cachedDay)) clearStaleElapsedWarning(day.cardio.result);
    }
    entryTimingTracker.stamp(state.data);
    state.sync = "Saving";
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    state.saveDirty = true;
    if (redraw) render(); else updateSyncLabel();
    clearTimeout(state.saveTimer);
    state.saveTimer = setTimeout(saveData, 1500);
  }

  function updateSyncLabel() {
    var label = document.querySelector(".sync span:last-child");
    if (label) label.textContent = state.sync;
    var workoutLabel = document.getElementById("workout-sync");
    if (workoutLabel) workoutLabel.textContent = state.sync;
  }

  async function saveData() {
    clearTimeout(state.saveTimer);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
    if (localMode) { state.saveDirty = false; state.sync = "Saved locally"; if (state.workoutFocus) updateSyncLabel(); else render(); return true; }
    if (state.saveInFlight) {
      state.saveDirty = true;
      await state.savePromise;
      return state.saveDirty ? saveData() : true;
    }
    state.saveInFlight = true;
    state.saveDirty = false;
    var snapshot = JSON.parse(JSON.stringify(state.data));
    state.savePromise = (async function () {
      try {
        var response = await apiFetch("/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payload: snapshot, expectedVersion: state.version }) });
        var result = await response.json();
        state.version = result.version;
        state.sync = "Saved";
        return true;
      } catch (error) {
        state.sync = error.message === "conflict" ? "Newer data found. Reload." : "Save failed";
        if (error.message === "conflict") state.saveDirty = false;
        return false;
      }
    })();
    var saved = await state.savePromise;
    state.saveInFlight = false;
    state.savePromise = null;
    if (state.saveDirty) state.saveTimer = setTimeout(saveData, 1000);
    else if (state.workoutFocus) updateSyncLabel();
    else render();
    return saved;
  }

  async function loadData() {
    state.sync = "Loading";
    if (localMode) {
      var local = localStorage.getItem(STORAGE_KEY);
      if (local) state.data = migrateData(JSON.parse(local));
      state.sync = "Saved locally";
      render();
      return;
    }
    if (!localStorage.getItem(TOKEN_KEY)) { showAccessDialog(); return; }
    try {
      var response = await apiFetch("/data", { method: "GET" });
      var result = await response.json();
      try {
        result = await updateSavedNutritionTargets(result);
      } catch (error) {
        if (error.message !== "conflict") throw error;
        result = await updateSavedNutritionTargets(await (await apiFetch("/data", { method: "GET" })).json());
      }
      var raw = result.payload || defaultData();
      var migrated = raw.schemaVersion !== 2;
      state.data = migrateData(raw);
      state.version = number(result.version);
      state.sync = "Saved";
      await loadCoaching();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.data));
      render();
      if (migrated) queueSave(false);
      startPendingRetry();
      startCardioStatusPolling();
      syncCardioReceipts();
    } catch (error) {
      if (error.message === "unauthorized") { localStorage.removeItem(TOKEN_KEY); showAccessDialog("That access code did not work."); return; }
      var cached = localStorage.getItem(STORAGE_KEY);
      if (cached) { state.data = migrateData(JSON.parse(cached)); state.sync = "Offline copy"; render(); }
      else { state.sync = "Load failed"; render(); }
    }
  }

  function migrateData(raw) {
    return ensureDataShape(WorkoutMigration.migrateData(raw, { defaultData: defaultData, defaultDay: defaultDay, addDays: addDays }));
  }

  function hasPreviousProteinTargets(targets) {
    return number(targets?.protein) === 140 && number(targets?.proteinMin) === 135 && number(targets?.proteinMax) === 150;
  }

  async function updateSavedNutritionTargets(result) {
    var raw = result.payload;
    if (raw?.schemaVersion !== 2) return result;
    var targets = Domain.migrateNutritionTargets(raw.targets);
    if (targets === raw.targets) return result;
    var payload = Object.assign({}, raw, { targets: targets });
    var response = await apiFetch("/data", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ payload: payload, expectedVersion: result.version }) });
    return Object.assign({ payload: payload }, await response.json());
  }

  function ensureDataShape(data) {
    data.profile = Object.assign(defaultData().profile, data.profile || {});
    if (data.profile.startDate === "2026-09-09") data.profile.startDate = "2026-09-10";
    var savedTargets = Domain.migrateNutritionTargets(data.targets || {});
    var defaults = defaultData().targets;
    if (hasPreviousProteinTargets(savedTargets)) {
      savedTargets = Object.assign({}, savedTargets, DEFAULT_PROTEIN_TARGETS);
    }
    data.targets = Object.assign({}, defaults, savedTargets);
    data.targets.calorieMin = number(data.targets.calorieMin) || data.targets.calories - 100;
    data.targets.calorieMax = number(data.targets.calorieMax) || data.targets.calories + 100;
    data.targets.protein = number(data.targets.protein) || defaults.protein;
    data.targets.proteinMin = number(savedTargets.proteinMin) || data.targets.protein - 10;
    data.targets.proteinMax = number(savedTargets.proteinMax) || data.targets.protein + 10;
    data.days = data.days || {};
    data.pendingMeals = Array.isArray(data.pendingMeals) ? data.pendingMeals : [];
    data.pendingMeals.forEach(function (meal) {
      if (meal.status === "estimating") { meal.status = "waiting"; meal.retryAt = ""; }
    });
    data.favorites = Array.isArray(data.favorites) ? data.favorites.filter(function (favorite) { return favorite && favorite.name; }).map(function (favorite) {
      favorite.id = favorite.id || crypto.randomUUID();
      favorite.category = validCategory(favorite.category);
      favorite.useCount = number(favorite.useCount);
      return favorite;
    }) : [];
    data.weeklyCheckins = data.weeklyCheckins || {};
    data.midweekCheckins = data.midweekCheckins || {};
    delete data.targets.steps;
    data.preferences = Object.assign({ notifications: true }, data.preferences || {});
    data.preferences.reminders = Object.assign({}, defaultData().preferences.reminders, data.preferences.reminders || {});
    data.preferences.reminders.waterTimes = Array.isArray(data.preferences.reminders.waterTimes) ? data.preferences.reminders.waterTimes.slice(0, 2) : defaultData().preferences.reminders.waterTimes.slice();
    data.preferences.reminders.proteinTimes = Array.isArray(data.preferences.reminders.proteinTimes) ? data.preferences.reminders.proteinTimes.slice(0, 2) : defaultData().preferences.reminders.proteinTimes.slice();
    data.preferences.reminders.calorieTimes = Array.isArray(data.preferences.reminders.calorieTimes) ? data.preferences.reminders.calorieTimes.slice(0, 3) : defaultData().preferences.reminders.calorieTimes.slice();
    while (data.preferences.reminders.waterTimes.length < 2) data.preferences.reminders.waterTimes.push(defaultData().preferences.reminders.waterTimes[data.preferences.reminders.waterTimes.length]);
    while (data.preferences.reminders.proteinTimes.length < 2) data.preferences.reminders.proteinTimes.push(defaultData().preferences.reminders.proteinTimes[data.preferences.reminders.proteinTimes.length]);
    while (data.preferences.reminders.calorieTimes.length < 3) data.preferences.reminders.calorieTimes.push(defaultData().preferences.reminders.calorieTimes[data.preferences.reminders.calorieTimes.length]);
    delete data.reward;
    data.meta = Object.assign({}, data.meta || {}, { planVersion: "workout-2.15-2026-10-25" });
    Object.keys(data.days || {}).forEach(function (iso) {
      var day = data.days[iso];
      day.waist = Object.assign({ first: "", second: "" }, day.waist || {});
      day.meals = Array.isArray(day.meals) ? day.meals : [];
      day.meals.forEach(function (meal) { meal.quantity = Math.max(0.25, number(meal.quantity) || 1); meal.perServing = meal.perServing || nutritionSnapshot(meal, meal.quantity); });
      day.exercises = day.exercises || {};
      if (day.exercises["single-leg-romanian-deadlift"] && !day.exercises["supported-kickstand-romanian-deadlift"]) day.exercises["supported-kickstand-romanian-deadlift"] = day.exercises["single-leg-romanian-deadlift"];
      Object.keys(day.exercises).forEach(function (id) {
        var log = day.exercises[id];
        if (!Array.isArray(log.sets) && log.reps) log.sets = String(log.reps).split(/[,/]+/).map(function (value) { return value.trim(); }).filter(Boolean);
      });
      day.workout = Object.assign({ completed: false, rating: "", notes: "" }, day.workout || {});
      if (!day.weightTiming) day.weightTiming = iso === "2026-10-07" && /after workout and protein shake/i.test(day.workout.notes) ? "other" : "morning";
      reconcileReviewedWeightTiming(day, iso, data.meta.reviewedWeightTimingCorrections || state.coaching && state.coaching.weightTimingCorrections || {});
      day.cardio = Object.assign({ sessionId: "", startedAt: "", status: "", durationMinutes: 0, completedAt: "", result: null }, day.cardio || {});
      day.photos = Object.assign({ front: null, side: null, back: null, treadmill: null }, day.photos || {});
    });
    entryTimingTracker.capture(data);
    return data;
  }

  function renderWeeklyCoach(compact, collapsed) {
    var coach = state.coaching;
    if (!coach) return "";
    var goal = Domain.raceGoal(coach.goal);
    var reviewStatus = /^\d{4}-\d{2}-\d{2}$/.test(coach.reviewDue || "") && coach.reviewDue >= TODAY ? "Next review: " + coach.reviewDue + "." : "Check-ins: Wednesday evenings and Sunday mornings (Chicago).";
    return '<section class="card weekly-coach">' + (collapsed ? '<details class="form-guide"><summary>Coaching notes</summary>' : '') + '<p class="eyebrow">Weekly Coach · approved ' + esc(coach.approvedAt) + '</p><h2>' + esc(coach.title) + '</h2><p>' + esc(coach.summary) + '</p><details' + (compact ? '' : ' open') + '><summary>Food options, recovery and the race goal</summary><p>' + esc(coach.targetStatus) + '</p>' + coach.meals.map(function (meal) { return '<h3>' + esc(meal.occasion) + '</h3><ul>' + meal.options.map(function (option) { return '<li>' + esc(option) + '</li>'; }).join('') + '</ul>'; }).join('') + '<p>' + esc(coach.shake) + '</p><p>' + esc(coach.sleep) + '</p><p>' + esc(coach.support) + '</p><p><strong>' + esc(goal.name) + ' · ' + esc(goal.dateLabel) + ' · ' + esc(goal.location) + '</strong></p><p>' + esc(goal.timeLimit) + ' · ' + esc(goal.paceLimit) + ' · ' + esc(goal.objective) + '</p><p>' + esc(goal.nextStep) + '</p><p>' + esc(coach.groceryStatus) + '</p></details><div class="row wrap"><a class="button" href="shopping/">Open shared shopping</a><a class="button secondary" href="shopping/#ask">Ask TrainerGPT</a></div><p class="notification-status">' + esc(reviewStatus) + ' Saved history stays available.</p>' + (collapsed ? '</details>' : '') + '</section>';
  }

  function renderFoodGuideCard() {
    var guide = state.foodGuide;
    var open = '<button type="button" id="open-food-guide"' + (state.foodGuideOpening ? ' disabled' : '') + '>' + (state.foodGuideOpening ? 'Opening Guide…' : 'Open Food Guide') + '</button>';
    return '<section class="card food-guide"><p class="eyebrow">Your Meal And Snack Library</p><h2>Food Guide</h2><p>Familiar meals, new combinations and flexible servings, with your preferences kept in mind.</p>' + (guide ? '<p class="notification-status">Updated ' + esc(guide.updatedAt.slice(0,10)) + ' · Food logs reviewed through ' + esc(guide.logsReviewedThrough) + ' · ' + esc(guide.pages) + ' pages</p>' : '<p class="notification-status">Open to check for your latest reviewed edition.</p>') + '<div class="row wrap">' + open + '<a class="button secondary" href="shopping/#ask">Ask TrainerGPT</a></div><p class="notification-status">Refreshed during our weekly review. New foods are suggestions for review, not automatic additions. Use the PDF viewer to save a copy on your device.</p></section>';
  }

  function renderPlanFoodGuidance() {
    return renderFoodGuideCard() + renderWeeklyCoach(false, true);
  }

  async function loadFoodGuide() {
    try {
      var response = await apiFetch("/food-guide", { method: "GET" });
      var guide = (await response.json()).guide;
      if (guide && typeof guide.version === "string" && typeof guide.updatedAt === "string" && typeof guide.logsReviewedThrough === "string") {
        if (state.foodGuide && state.foodGuide.version !== guide.version && state.foodGuideObjectUrl) { URL.revokeObjectURL(state.foodGuideObjectUrl); state.foodGuideObjectUrl = ""; }
        state.foodGuide = guide;
      } else throw new Error("The guide information could not be read.");
    } catch (error) { state.foodGuide = null; if(state.foodGuideObjectUrl){URL.revokeObjectURL(state.foodGuideObjectUrl);state.foodGuideObjectUrl="";} if(error.message==="unauthorized")throw error; }
  }

  async function openFoodGuide() {
    if (state.foodGuideOpening) return;
    // Reserve a viewer while the tap is active; the protected PDF itself is fetched with authorization.
    var accessBefore = localStorage.getItem(TOKEN_KEY);
    var viewer = null;
    try { viewer = window.open("about:blank", "_blank"); } catch (ignore) {}
    if (viewer) { try { viewer.opener = null; viewer.document.title = "Opening Food Guide"; viewer.document.body.textContent = "Opening your private food guide…"; } catch(ignore) { viewer.close(); viewer=null; } }
    state.foodGuideOpening = true;
    try {
      await loadFoodGuide();
      if (accessBefore !== localStorage.getItem(TOKEN_KEY)) throw new Error("unauthorized");
      if (!state.foodGuide) throw new Error("Your reviewed food guide is not available yet.");
      var response = await apiFetch("/food-guide/pdf?version=" + encodeURIComponent(state.foodGuide.version), { method: "GET" });
      if (!(response.headers.get("Content-Type") || "").startsWith("application/pdf")) throw new Error("The guide could not be opened. Please try again.");
      var blob = await response.blob();
      if (accessBefore !== localStorage.getItem(TOKEN_KEY)) throw new Error("unauthorized");
      if (state.foodGuideObjectUrl) URL.revokeObjectURL(state.foodGuideObjectUrl);
      state.foodGuideObjectUrl = URL.createObjectURL(blob);
      if (viewer) viewer.location.replace(state.foodGuideObjectUrl);
      else location.assign(state.foodGuideObjectUrl);
    } catch (error) {
      if (viewer) viewer.close();
      showFeedback(error.message === "unauthorized" ? "Unlock your dashboard to open the private food guide." : error.message, "warning");
    } finally { state.foodGuideOpening = false; render(); }
  }

  async function loadCoaching() {
    try {
      var response = await apiFetch("/coaching", { method: "GET" });
      state.coaching = (await response.json()).record;
      if (state.coaching) { state.data.meta = state.data.meta || {}; state.data.meta.reviewedWeightTimingCorrections = state.coaching.weightTimingCorrections || state.data.meta.reviewedWeightTimingCorrections || {}; state.data = ensureDataShape(state.data); localStorage.setItem(STORAGE_KEY + "_coaching", JSON.stringify(state.coaching)); }
    } catch (error) {
      try { state.coaching = JSON.parse(localStorage.getItem(STORAGE_KEY + "_coaching") || "null"); } catch (ignore) {}
    }
    await loadFoodGuide();
  }

  async function apiFetch(path, options, returnRaw) {
    options = options || {};
    options.headers = options.headers || {};
    options.headers.Authorization = "Bearer " + (localStorage.getItem(TOKEN_KEY) || "");
    var response = await fetch(API_BASE + path, options);
    if (response.status === 401) throw new Error("unauthorized");
    if (response.status === 409) throw new Error("conflict");
    if (!response.ok) {
      var message = "request failed";
      var detail = {};
      try { detail = await response.json(); message = detail.error || message; } catch (ignore) {}
      var requestError = new Error(message);
      requestError.code = detail.code || "";
      requestError.retryAt = detail.retryAt || "";
      throw requestError;
    }
    return returnRaw ? response : response;
  }

  function showAccessDialog(message) {
    document.getElementById("access-error").textContent = message || "";
    var dialog = document.getElementById("access-dialog");
    if (!dialog.open) openDashboardDialog(dialog);
  }

  async function submitAccess(event) {
    event.preventDefault();
    var token = document.getElementById("access-token").value;
    if (!token) return;
    localStorage.setItem(TOKEN_KEY, token);
    document.getElementById("access-submit").disabled = true;
    try {
      var response = await apiFetch("/data", { method: "GET" });
      var result = await response.json();
      state.data = migrateData(result.payload || defaultData());
      state.version = number(result.version);
      state.sync = "Saved";
      await loadCoaching();
      document.getElementById("access-dialog").close();
      render();
      if (!(result.payload && result.payload.schemaVersion === 2)) queueSave(false);
      startPendingRetry();
      startCardioStatusPolling();
      syncCardioReceipts();
    } catch (error) {
      localStorage.removeItem(TOKEN_KEY);
      document.getElementById("access-error").textContent = error.message === "unauthorized" ? "That access code did not work." : "The secure tracker could not be reached.";
    } finally {
      document.getElementById("access-submit").disabled = false;
    }
  }

  async function copyCheckin() {
    var output = document.getElementById("checkin-output");
    var range = selectedCheckinRange();
    var summary = (async function () { await refreshCardioTiming(true, range); return buildCheckin(range.start, range.end, range.inProgress); })();
    // Starting the clipboard write in the tap handler preserves Safari's user gesture.
    if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
      await navigator.clipboard.write([new ClipboardItem({ "text/plain": summary.then(function (text) { return new Blob([text], { type: "text/plain" }); }) })]);
    } else await navigator.clipboard.writeText(await summary);
    output.value = await summary;
    var button = document.getElementById("copy-checkin");
    button.textContent = "Copied";
    setTimeout(function () { button.textContent = "Copy weekly check-in"; }, 1500);
  }

  async function copyMidweekCheckin() {
    var range = { start: startOfWeek(TODAY), end: TODAY, inProgress: true };
    var summary = (async function () { await refreshCardioTiming(true, range); return buildCheckin(range.start, range.end, true, true); })();
    try {
      if (typeof ClipboardItem !== "undefined" && navigator.clipboard.write) {
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": summary.then(function (text) { return new Blob([text], { type: "text/plain" }); }) })]);
      } else await navigator.clipboard.writeText(await summary);
      document.getElementById("midweek-copy-status").textContent = "Copied current week through today, including waist, saved photo dates, training, and midweek recovery.";
    } catch (error) {
      document.getElementById("midweek-copy-status").textContent = "Copy could not finish. Try copying the midweek check-in again.";
    }
  }

  function downloadBackup() {
    var blob = new Blob([JSON.stringify(state.data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "vinny-workout-backup-" + TODAY + ".json";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function lockTracker() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(STORAGE_KEY + "_coaching");
    state.coaching = null;
    state.foodGuide = null;
    if (state.foodGuideObjectUrl) { URL.revokeObjectURL(state.foodGuideObjectUrl); state.foodGuideObjectUrl = ""; }
    clearPhotoUrls();
    state.data = defaultData();
    state.sync = "Locked";
    render();
    showAccessDialog();
  }

  document.querySelectorAll("[data-pick-file]").forEach(function (button) { button.addEventListener("click", function () { document.getElementById(button.dataset.pickFile).click(); }); });
  [["photo-input", "photo-camera-input"], ["meal-photo", "meal-photo-camera"]].forEach(function (pair) {
    pair.forEach(function (id, index) {
      document.getElementById(id).addEventListener("change", function (event) {
        if (event.target.files && event.target.files[0]) document.getElementById(pair[1 - index]).value = "";
        if (pair[0] === "photo-input" && event.target.files && event.target.files[0]) document.getElementById("photo-selection").textContent = "Selected: " + event.target.files[0].name;
        if (pair[0] === "meal-photo" && event.target.files && event.target.files[0]) showMealPhotoPreview(event.target.files[0]);
      });
    });
  });

  document.querySelectorAll(".bottom-nav button").forEach(function (button) { button.addEventListener("click", function () {
    state.revealedPhoto = null;
    state.view = button.dataset.view;
    state.workoutFocus = false;
    render();
    window.scrollTo(0, 0);
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }); });
  document.getElementById("access-form").addEventListener("submit", submitAccess);
  document.getElementById("photo-dialog").addEventListener("close", function () { state.photoRequest = null; });
  document.getElementById("treadmill-review").addEventListener("close", function () {
    state.treadmillDraft = null;
    document.getElementById("treadmill-review-photo").removeAttribute("src");
  });
  document.querySelectorAll("[data-close-cardio-dialog]").forEach(function (button) {
    button.addEventListener("click", function () { document.getElementById(button.dataset.closeCardioDialog).close(); });
  });
  document.getElementById("treadmill-review-form").addEventListener("submit", function (event) {
    event.preventDefault(); confirmTreadmillReview(event.currentTarget);
  });
  document.getElementById("outdoor-cardio-form").addEventListener("submit", function (event) {
    event.preventDefault(); saveOutdoorCardio(event.currentTarget);
  });
  document.getElementById("outdoor-cardio-form").addEventListener("input", function (event) {
    var entry = outdoorFormEntry(event.currentTarget);
    document.getElementById("outdoor-cardio-pace").textContent = entry ? "Pace " + outdoorPaceLabel(entry.paceSecondsPerMile) : "";
  });
  document.getElementById("photo-form").addEventListener("submit", function (event) { event.preventDefault(); savePhoto(); });
  document.getElementById("photo-cancel").addEventListener("click", function () { document.getElementById("photo-dialog").close(); clearPhotoInputs("photo-input", "photo-camera-input"); document.getElementById("photo-error").textContent = ""; });
  document.getElementById("analyze-meal").addEventListener("click", analyzeMeal);
  document.querySelectorAll("[data-food-tab]").forEach(function (button) {
    button.addEventListener("click", function () { showMealSheet(button.dataset.foodTab); });
    button.addEventListener("keydown", function (event) {
      var keys = ["ArrowLeft", "ArrowRight", "Home", "End"];
      if (!keys.includes(event.key)) return;
      event.preventDefault();
      var tabs = Array.from(document.querySelectorAll("[data-food-tab]"));
      var index = tabs.indexOf(button);
      var next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + (event.key === "ArrowRight" ? 1 : -1) + tabs.length) % tabs.length;
      showMealSheet(tabs[next].dataset.foodTab);
      tabs[next].focus({ preventScroll: true });
    });
  });
  document.getElementById("food-manage-favorites").addEventListener("click", openFavoriteManager);
  document.getElementById("food-sheet-back").addEventListener("click", function () {
    if (state.mealSheetView === "manage") {
      document.getElementById("meal-favorites-slot").innerHTML = renderFavoritePicker();
      bindFavoritePickerEvents();
      showMealSheet("favorites");
    } else showMealSheet(state.mealSheetTab);
    document.getElementById("meal-close").focus({ preventScroll: true });
  });
  document.getElementById("manual-meal").addEventListener("click", function () { showMealSheet("review"); document.getElementById("meal-close").focus({ preventScroll: true }); });
  document.querySelectorAll("[data-favorite-portion]").forEach(function (button) { button.addEventListener("click", function () { updateFavoriteAdjustment((state.mealReviewQuantity || 1) + Number(button.dataset.favoritePortion)); }); });
  document.getElementById("favorite-portion-quantity").addEventListener("change", function (event) { updateFavoriteAdjustment(event.target.value); });
  document.getElementById("meal-when-toggle").addEventListener("click", function () {
    var picker = document.getElementById("meal-when");
    picker.hidden = !picker.hidden;
    document.getElementById("meal-when-toggle").setAttribute("aria-expanded", String(!picker.hidden));
  });
  ["meal-date", "meal-time"].forEach(function (id) {
    document.getElementById(id).addEventListener("change", function () { state.mealTimeIsNow = false; syncMealTimeLabel(); });
  });
  window.visualViewport?.addEventListener("resize", syncFoodSheetViewport);
  window.visualViewport?.addEventListener("scroll", syncFoodSheetViewport);
  window.addEventListener("resize", syncFoodSheetViewport);
  document.getElementById("save-meal-favorite").addEventListener("change", function (event) { document.getElementById("favorite-category-wrap").hidden = !event.target.checked; });
  document.getElementById("meal-close").addEventListener("click", clearFavoriteAdjustment);
  document.getElementById("duplicate-meal-edit").addEventListener("click", duplicateEditingMeal);
  document.getElementById("save-meal").addEventListener("click", saveMeal);
  document.querySelectorAll("dialog").forEach(function (dialog) { dialog.addEventListener("close", releaseDialogScrollLock); });
  document.addEventListener("touchstart", handleDialogTouchStart, { passive: true, capture: true });
  document.addEventListener("touchmove", handleDialogTouchMove, { passive: false, capture: true });
  document.getElementById("toast").addEventListener("click", function (event) { clearTimeout(state.toastTimer); event.currentTarget.hidden = true; });
  document.addEventListener("visibilitychange", function () { if (document.hidden && state.revealedPhoto) { state.revealedPhoto = null; render(); } if (!document.hidden) { refreshFiberNudge(); syncCardioCompletion(); syncCardioReceipts(); if (document.getElementById("checkin-output")) { state.timingFetched = {}; refreshCardioTiming(); } if (state.exerciseTimer && state.exerciseTimer.running) acquireTimerWakeLock(); } });
  setInterval(function () { if (!document.hidden) refreshFiberNudge(); }, 60000);
  window.addEventListener("pagehide", function () { state.revealedPhoto = null; releaseTimerWakeLock(); });
  if ("serviceWorker" in navigator && !localMode) navigator.serviceWorker.register("./sw.js", { updateViaCache: "none" }).then(async function (registration) { state.serviceWorker = registration; await refreshNotificationState(); syncCardioReceipts(); render(); }).catch(function () {});
  if ("serviceWorker" in navigator) navigator.serviceWorker.addEventListener("message", function (event) { var data = event.data || {}; if (data.type === "cardio-complete") completeCardioSession(data.date, data.sessionId, data.durationMinutes); if (data.type === "cardio-timing-ready") { syncCardioReceipts(); state.timingFetched = {}; if (document.getElementById("checkin-output")) refreshCardioTiming(); } });
  loadData();
})();
