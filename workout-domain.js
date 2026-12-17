(function (root) {
  "use strict";

  var FIRST_WEEKLY_WEIGH_IN = "2026-11-18";
  var RACE_GOAL = Object.freeze({
    name: "Shamrock Shuffle 8K",
    date: "2027-03-21",
    dateLabel: "Sunday March 21, 2027",
    location: "Grant Park, Chicago",
    distance: "8K",
    timeLimitMinutes: 75,
    timeLimit: "1:15",
    paceLimit: "15 min per mile",
    objective: "Finish and get the medal.",
    url: "https://www.shamrockshuffle.com/register/8k-run/"
  });

  function numeric(value) {
    if (typeof value !== "number" && typeof value !== "string" || typeof value === "string" && !value.trim()) return null;
    var number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function plainText(value) {
    return String(value == null ? "" : value).replace(/[–—]|--/g, ", ");
  }

  function raceGoal(goal) {
    return Object.assign({}, RACE_GOAL, {
      nextStep: plainText(goal && goal.nextStep || "Follow the current gradual run/walk plan, using pain-free recovery to guide progression.")
    });
  }

  function migrateNutritionTargets(targets) {
    targets = targets || {};
    var changes = {};
    if (numeric(targets.calories) === 1850 && numeric(targets.calorieMin) === 1750 && numeric(targets.calorieMax) === 1950) {
      changes.calories = 1800;
      changes.calorieMin = 1700;
      changes.calorieMax = 1900;
    }
    if (numeric(targets.protein) === 140 && numeric(targets.proteinMin) === 135 && numeric(targets.proteinMax) === 150) {
      changes.protein = 150;
      changes.proteinMin = 140;
      changes.proteinMax = 160;
    }
    return Object.keys(changes).length ? Object.assign({}, targets, changes) : targets;
  }

  function inclineValid(value) {
    if (value == null || typeof value === "string" && !value.trim()) return true;
    var amount = numeric(value);
    return amount != null && amount >= 0 && amount <= 15;
  }

  function cardioIssues(result) {
    if (!result) return [];
    var warnings = [];
    if (!inclineValid(result.incline)) warnings.push("Incline must be 0 to 15. The original saved value needs checking.");
    var duration = numeric(result.durationMinutes), distance = numeric(result.distanceMiles);
    if (duration != null && duration <= 0 && distance > 0) warnings.push("Elapsed time is zero but distance is positive. Confirm the elapsed time.");
    if (/00:00/.test(result.notes || "")) warnings.push("The screen time includes 00:00. Confirm elapsed time rather than remaining time.");
    if (Array.isArray(result.validationWarnings)) {
      result.validationWarnings.forEach(function (warning) {
        if ([
          "Elapsed time could not be read. Leave it blank until confirmed.",
          "Zero screen time contradicts positive distance. Confirm elapsed time.",
          "No positive elapsed time was read.",
          "Incline was outside 0 to 15 and was rejected."
        ].includes(warning) && !warnings.includes(warning)) warnings.push(warning);
      });
    }
    return warnings;
  }

  function normalizeCardioOcr(parsed) {
    parsed = parsed || {};
    var warnings = [];
    var duration = numeric(parsed.durationMinutes);
    var distance = numeric(parsed.distanceMiles);
    var ambiguous = /(?:time|elapsed).*(?:unclear|unreadable|not visible|not legible)/i.test(parsed.notes || "");
    if (parsed.elapsedTimeReadable === false || parsed.displayedTimeType && parsed.displayedTimeType !== "elapsed" || ambiguous) {
      duration = null;
      warnings.push("Elapsed time could not be read. Leave it blank until confirmed.");
    }
    if (duration != null && duration <= 0) {
      duration = null;
      warnings.push(distance > 0 ? "Zero screen time contradicts positive distance. Confirm elapsed time." : "No positive elapsed time was read.");
    }
    var incline = numeric(parsed.incline);
    if (!inclineValid(parsed.incline)) {
      incline = null;
      warnings.push("Incline was outside 0 to 15 and was rejected.");
    }
    function nonnegative(value) { var n = numeric(value); return n != null && n >= 0 ? n : null; }
    return {
      durationMinutes: duration != null && duration > 0 ? duration : null,
      distanceMiles: nonnegative(parsed.distanceMiles),
      calories: nonnegative(parsed.calories),
      averageSpeedMph: nonnegative(parsed.averageSpeedMph),
      incline: incline,
      notes: plainText(parsed.notes || "").slice(0, 300),
      validationWarnings: warnings
    };
  }

  function cardioDurations(segments, recorded) {
    segments = segments || [];
    var last = segments[segments.length - 1];
    var total = last ? numeric(last.end) : null;
    var cooldown = last && (last.automatic || /cool.?down/i.test(last.cue || "")) ? last.end - last.start : 0;
    return {
      plannedWorkMinutes: total == null ? null : total - cooldown,
      plannedCooldownMinutes: total == null ? null : cooldown,
      plannedTotalMinutes: total,
      recordedTotalMinutes: numeric(recorded && recorded.durationMinutes)
    };
  }

  function nutritionTotals(meals) {
    meals = Array.isArray(meals) ? meals : [];
    var fields = ["calories", "protein", "carbs", "fat", "fiber", "addedSugar"];
    var result = { knownEntries: {}, partial: {} };
    fields.forEach(function (field) {
      var values = meals.map(function (meal) { return numeric(meal[field]); }).filter(function (value) { return value != null && value >= 0; });
      result[field] = values.length ? values.reduce(function (sum, value) { return sum + value; }, 0) : null;
      result.knownEntries[field] = values.length;
      result.partial[field] = values.length < meals.length;
    });
    return result;
  }

  function morningTiming(day, date, coaching) {
    var correction = coaching && coaching.weightTimingCorrections && coaching.weightTimingCorrections[date];
    if (day && day.weightTimingNoteReview) return day.weightTiming || "unspecified";
    return (typeof correction === "string" ? correction : correction && correction.timing) || day && day.weightTiming || "unspecified";
  }

  function addDays(date, amount) {
    var value = new Date(date + "T12:00:00Z");
    value.setUTCDate(value.getUTCDate() + amount);
    return value.toISOString().slice(0, 10);
  }

  function bodyFatEstimate(value) {
    var amount = numeric(value);
    return amount != null && amount >= 3 && amount <= 60 && Number.isInteger(amount * 10) ? amount : null;
  }

  function outdoorActivity(input) {
    var distance = numeric(input?.distanceMiles), duration = numeric(input?.durationMinutes);
    if (!["walk", "run"].includes(input?.activity) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(input.time || "") ||
        !(distance > 0) || !(duration > 0) || !Number.isSafeInteger(Math.round(duration / distance * 60))) return null;
    return {
      location: "outdoors", activity: input.activity, time: input.time,
      distanceMiles: distance, durationMinutes: duration,
      paceSecondsPerMile: Math.round(duration / distance * 60),
      notes: typeof input.notes === "string" ? input.notes.trim().slice(0, 500) : ""
    };
  }

  function outdoorActivities(cardio) {
    return Array.isArray(cardio?.outdoorEntries) ? cardio.outdoorEntries.map(outdoorActivity).filter(Boolean) : [];
  }

  function cardioComplete(cardio) {
    return cardio?.status === "complete" || outdoorActivities(cardio).length > 0;
  }

  function cardioResultLocation(cardio) {
    var location = cardio?.resultLocation || cardio?.location;
    return location === "treadmill" || location === "outdoors" ? location : "unknown";
  }

  function recordedCardio(cardio) {
    var result = { treadmill: 0, outdoors: 0, unknown: 0 };
    var minutes = numeric(cardio?.result?.durationMinutes);
    if (minutes > 0) {
      var location = cardioResultLocation(cardio);
      result[location] += minutes;
    }
    var priorRoute = numeric(cardio?.priorOutdoorRoute?.durationMinutes);
    if (priorRoute > 0) result.outdoors += priorRoute;
    outdoorActivities(cardio).forEach(function (entry) { result.outdoors += entry.durationMinutes; });
    return result;
  }

  function weeklyProgress(days, week, coaching, through) {
    var date = addDays(week, 3);
    var entry = date <= through && days && days[date] && days[date].weeklyWeighIn;
    if (date >= FIRST_WEEKLY_WEIGH_IN) {
      return {date: date, source: "Wednesday weigh-in", value: numeric(entry && entry.weight), visceralFat: numeric(entry && entry.visceralFat), ...(bodyFatEstimate(entry && entry.bodyFatPercent) == null ? {} : {bodyFatPercent: bodyFatEstimate(entry.bodyFatPercent)})};
    }
    var values = [];
    for (var dayDate = week; dayDate <= addDays(week, 6) && dayDate <= through; dayDate = addDays(dayDate, 1)) {
      var day = days && days[dayDate], weight = numeric(day && day.weight);
      if (weight > 0 && morningTiming(day, dayDate, coaching) === "morning") values.push(weight);
    }
    return {date: date, source: "Daily average", value: values.length >= 2 ? Math.round(values.reduce(function (a, b) { return a + b; }, 0) / values.length * 10) / 10 : null, sampleSize: values.length};
  }

  function strengthRepOutcome(log, exercise) {
    var match = /^(\d+)\s+sets?\s+(?:of\s+)?(\d+)(?:\s*(?:to|[–—-])\s*(\d+))?/i.exec(exercise?.prescription || "");
    if (!match || /\b(?:sec(?:onds?)?|min(?:utes?)?)\b/i.test(exercise.prescription)) return {};
    var count = Number(match[1]), min = Number(match[2]), max = Number(match[3] || match[2]);
    var sets = Array.isArray(log.sets) && log.sets.length ? log.sets : String(log.reps || "").split(/[,/]/);
    var reps = Array.from({length: count}, function (_, index) { return numeric(sets[index]); });
    return {
      hit: reps.length > 0 && reps.every(function (value) { return Number.isInteger(value) && value >= max; }),
      missed: reps.some(function (value) { return Number.isInteger(value) && value >= 0 && value < min; })
    };
  }

  function applyStrengthUpdate(plan, date, update, datedOverrides) {
    const active = update && date >= update.from;
    const overrides = datedOverrides?.[date];
    if (plan.type !== "Strength" || (!active && !overrides)) return plan;
    const finisher = active && update.finisher;
    const insertion = active && update.insertion;
    const sections = plan.sections.map(section => ({
      ...section,
      exercises: section.exercises.map(exercise => {
        const change = active && update.exercises?.[exercise.name];
        const updated = change ? {...exercise, ...change, strengthUpdateFrom: update.from} : exercise;
        const override = overrides?.[updated.name];
        return override ? {...updated, ...override, fixedLoad: true} : updated;
      })
    }));
    if (insertion && date >= insertion.from && plan.title === insertion.planTitle) {
      for (const section of sections) {
        const index = section.exercises.findIndex(exercise => exercise.name === insertion.after);
        if (index < 0) continue;
        section.exercises.splice(index + 1, 0, insertion.exercise);
        break;
      }
    }
    if (finisher && date >= finisher.from && plan.title === finisher.planTitle && sections.length) {
      const last = sections.at(-1);
      last.exercises.push(finisher.exercise);
    }
    return {
      ...plan,
      subtitle: active ? "Up to 60 minutes of strength work · 5-minute cooldown" : plan.subtitle,
      sections
    };
  }

  const SESSION_REP_TARGETS_FROM = "2026-12-15";

  function prepareStrengthLoads(plan, date, days, rawPlanForDate, loadOptions) {
    if (!plan.sections.some(section => section.exercises.some(exercise => exercise.strengthUpdateFrom))) return plan;
    days = days || {};
    return {
      ...plan,
      sections: plan.sections.map(section => ({
        ...section,
        exercises: section.exercises.map(exercise => {
          if (!exercise.strengthUpdateFrom) return exercise;
          const id = exercise.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
          const target = strengthLoad(exercise, id, date, days, rawPlanForDate, loadOptions);
          if (exercise.loadCap && target.adjustedLoadLb === exercise.loadCap) {
            const prescription = exercise.prescription.replace(/^(\d+ sets of \d+)(?: to \d+)?/, "$1 to 15");
            return {...exercise, prescription, strengthTempo: "3-second lowering · 1-second pause at the bottom", strengthRecommendation: target,
              coachingNote: "Lower for 3 seconds, pause for 1 second at the bottom, then lift smoothly. Build toward 15 clean reps while keeping this tempo. " + exercise.coachingNote};
          }
          if (date < SESSION_REP_TARGETS_FROM && exercise.repFirst && target.reason?.endsWith("hit the top of the range on every set")) {
            return {...exercise, prescription: exercise.prescription.replace(/ to \d+/, ""), strengthRecommendation: target};
          }
          if (exercise.tempoPushUp) {
            const latest = Object.keys(days).filter(iso => iso >= exercise.strengthUpdateFrom && iso < date)
              .sort().reverse().map(iso => days[iso].exercises?.[id]).find(log => log && (log.done || log.loadFeel));
            const ready = latest && (latest.load === "Feet on bench" || (
              (!latest.load || latest.load === "Floor push-up") && strengthRepOutcome(latest, {...exercise, prescription: exercise.prescription.replace("up to ", "")}).hit &&
              ["slightly-easy", "much-too-easy", "too-light"].includes(latest.loadFeel)
            ));
            return {...exercise, strengthTempo: "3-second lowering", equipment: {...exercise.equipment, start: ready ? "Feet on bench" : exercise.equipment.start}};
          }
          return {...exercise, strengthRecommendation: target};
        })
      }))
    };
  }

  function sessionRepRange(prescription) {
    if (/\b(?:sec(?:onds?)?|min(?:utes?)?)\b/i.test(prescription || "")) return null;
    return /^(\d+)\s+sets?\s+of\s+(\d+)\s*(?:to|[–—-])\s*(\d+)\b/i.exec(prescription || "");
  }

  function sessionRepTarget(exercise, id, range, previousDates, days, rawPlanForDate, weight) {
    const min = Number(range[2]), max = Number(range[3]);
    const bound = value => Math.min(max, Math.max(min, value));
    const equipment = exercise.equipment;
    const weighted = ["dumbbell", "barbell", "kettlebell"].includes(equipment?.type);
    for (const iso of previousDates) {
      const log = days[iso].exercises?.[id];
      if (!log) continue;
      if (weighted && (weight == null || numeric(log.load) !== weight)) continue;
      const previous = rawPlanForDate(iso)?.sections.flatMap(section => section.exercises)
        .find(item => item.name === exercise.name);
      if (!previous || previous.equipment?.type !== equipment?.type ||
          previous.equipment?.dumbbells !== equipment?.dumbbells) continue;
      const values = log.sets?.length ? log.sets : String(log.reps || "").split(/[,/]/);
      const count = Number(/^(\d+)\s+sets?\b/i.exec(previous.prescription)?.[1] || range[1]);
      const reps = Array.from({length: count}, (_, index) => numeric(values[index]));
      const entered = reps.filter(value => Number.isInteger(value) && value >= 0);
      const savedTarget = numeric(log.repTarget);
      if (!entered.length && savedTarget == null) continue;
      const fixed = /^(\d+)\s+sets?\s+of\s+(\d+)\b/i.exec(previous.prescription || "");
      const hadRange = sessionRepRange(previous.prescription) || (previous.loadCap && weight === previous.loadCap);
      const target = savedTarget ?? (fixed && !hadRange ? Number(fixed[2]) : Math.min(...entered));
      if (entered.length !== count || entered.some(value => value < target)) return bound(target);
      const step = ["slightly-easy", "much-too-easy", "too-light"].includes(log.loadFeel) ? 2 : log.loadFeel === "right" ? 1 : 0;
      return bound(target + step);
    }
    return min;
  }

  function prepareStrengthPlan(plan, date, days, rawPlanForDate, loadOptions) {
    const prepared = prepareStrengthLoads(plan, date, days, rawPlanForDate, loadOptions);
    if (date < SESSION_REP_TARGETS_FROM) return prepared;
    const previousDates = Object.keys(days || {}).filter(iso => iso < date).sort().reverse();
    const sections = prepared.sections.map(section => ({
      ...section,
      exercises: section.exercises.map(exercise => {
        if (exercise.name === "Standing Calf Raise" && /^Lower [AB]\b/.test(prepared.title)) {
          exercise = {...exercise, strengthTempo: "2 second pause at the top, 3 second lowering"};
        }
        if (exercise.tempoPushUp) {
          return {...exercise, prescription: exercise.prescription.replace("of up to 15", "of 15")};
        }
        const range = sessionRepRange(exercise.prescription);
        if (!range) return exercise;
        const id = exercise.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
        const log = days?.[date]?.exercises?.[id];
        const load = exercise.strengthRecommendation || strengthLoad(exercise, id, date, days, rawPlanForDate, loadOptions);
        const weight = numeric(log?.load) ?? load.adjustedLoadLb;
        const savedTarget = numeric(log?.repTarget);
        const repTarget = Number.isInteger(savedTarget)
          ? Math.min(Number(range[3]), Math.max(Number(range[2]), savedTarget))
          : sessionRepTarget(exercise, id, range, previousDates, days, rawPlanForDate, weight);
        return {...exercise, repTarget, prescription: range[1] + " sets of " + repTarget + exercise.prescription.slice(range[0].length)};
      })
    }));
    if (/^Lower A\b/.test(prepared.title)) {
      const swingSection = sections.find(section => section.exercises.some(exercise => exercise.name === "Kettlebell Swing"));
      const deadliftSection = sections.find(section => section.exercises.some(exercise => exercise.name === "Dumbbell Romanian Deadlift"));
      if (swingSection && deadliftSection) {
        const [swing] = swingSection.exercises.splice(swingSection.exercises.findIndex(exercise => exercise.name === "Kettlebell Swing"), 1);
        const deadliftIndex = deadliftSection.exercises.findIndex(exercise => exercise.name === "Dumbbell Romanian Deadlift");
        deadliftSection.exercises.splice(deadliftIndex + 1, 0, swing);
      }
    }
    return {...prepared, sections};
  }

  function strengthLoad(exercise, id, date, days, planForDate, loadOptions) {
    if (!["dumbbell", "barbell", "kettlebell"].includes(exercise?.equipment?.type)) return {publishedLoadLb: null, adjustedLoadLb: null, reason: null};
    var published = numeric(exercise.weeklyLoad), start = numeric(exercise.equipment.start);
    var fallback = {publishedLoadLb: published, adjustedLoadLb: published ?? start, reason: null};
    if (exercise.equipment.type !== "dumbbell" || exercise.fixedLoad) return fallback;
    var sessions = Object.keys(days || {}).filter(function (iso) {
      if (iso >= date || (exercise.repFirst && iso < exercise.strengthUpdateFrom)) return false;
      var log = days[iso]?.exercises?.[id];
      return log && (log.done || log.loadFeel || (Array.isArray(log.sets) && log.sets.some(function (rep) { return numeric(rep) != null; })) ||
        String(log.reps || "").split(/[,/]/).some(function (rep) { return numeric(rep) != null; }));
    }).sort().slice(-2).reverse().map(function (iso) {
      var plan = planForDate(iso);
      var previous = plan?.sections?.flatMap(function (section) { return section.exercises; }).find(function (item) {
        return item.name === exercise.name;
      });
      var log = days[iso].exercises[id];
      var comparable = previous && previous.equipment?.type === "dumbbell" &&
        previous.equipment.dumbbells === exercise.equipment.dumbbells;
      return {log: log, comparable: comparable, reps: comparable ? strengthRepOutcome(log, previous) : {}};
    });
    var latest = sessions[0], prior = sessions[1];
    if (!latest?.comparable) return fallback;
    var weight = numeric(latest.log.load);
    var weights = loadOptions.filter(function (option) {
      return option.weight > 1 && (!exercise.loadCap || option.weight <= exercise.loadCap);
    }).map(function (option) { return option.weight; });
    if (exercise.loadCap && weight >= exercise.loadCap) {
      return {...fallback, adjustedLoadLb: exercise.loadCap, reason: null};
    }
    var index = weights.indexOf(weight);
    if (index < 0) return fallback;
    var sameLoad = prior?.comparable && numeric(prior.log.load) === weight;
    var feel = latest.log.loadFeel;
    var easy = function (session) { return ["slightly-easy", "much-too-easy", "too-light"].includes(session?.log.loadFeel); };
    if (exercise.repFirst) {
      const advance = latest.reps.hit && !["too-hard", "too-heavy"].includes(feel);
      const target = weights[Math.min(weights.length - 1, index + Number(advance))];
      return {...fallback, adjustedLoadLb: target, reason: target > weight
        ? "Up from " + weight + ": hit the top of the range on every set" : null};
    }
    var step = 0, why = "";
    if (feel === "too-hard" || feel === "too-heavy") {
      step = -1; why = "rated too hard";
    } else if (feel !== "right" && feel !== "slightly-hard") {
      if (sameLoad && latest.reps.missed && prior.reps.missed) {
        step = -1; why = "missed reps twice";
      } else if (latest.reps.hit && feel === "much-too-easy") {
        step = 1; why = "rated much too easy";
      } else if (sameLoad && latest.reps.hit && prior.reps.hit && easy(latest) && easy(prior)) {
        step = 1; why = "rated easy twice";
      }
    }
    var candidate = weights[Math.min(weights.length - 1, Math.max(0, index + step))];
    var target = step < 0 || published == null ? candidate : Math.min(exercise.loadCap ?? Infinity, Math.max(published, candidate));
    var reason = null;
    if (target !== weight) {
      reason = (target > weight ? "Up" : "Down") + " from " + weight + ": " +
        (target > candidate ? "published plan takes priority" : why);
    }
    return {publishedLoadLb: published, adjustedLoadLb: target, reason: reason};
  }

  root.WorkoutDomain = Object.freeze({
    sessionRepTargetsFrom: SESSION_REP_TARGETS_FROM,
    strengthLoad: strengthLoad, applyStrengthUpdate, prepareStrengthPlan, numeric: numeric, plainText: plainText, raceGoal: raceGoal,
    migrateNutritionTargets: migrateNutritionTargets, inclineValid: inclineValid,
    cardioIssues: cardioIssues, normalizeCardioOcr: normalizeCardioOcr,
    cardioDurations: cardioDurations, nutritionTotals: nutritionTotals,
    morningTiming: morningTiming, weeklyProgress: weeklyProgress, bodyFatEstimate: bodyFatEstimate,
    outdoorActivity: outdoorActivity, outdoorActivities: outdoorActivities, recordedCardio: recordedCardio,
    cardioComplete: cardioComplete, cardioResultLocation: cardioResultLocation
  });
})(globalThis);
