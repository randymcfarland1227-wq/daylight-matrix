import { fs3BackupsFor } from "./fs3Backups";
import type { DayTemplate, PlanVersion, Prescription, SlotSection } from "./types";

/**
 * "Fine Shyte 3" (Oct 27, 2026). Source: Randy's Fine Shyte 3 plan page, with the Planet Fitness swaps.
 * Names, doses and cues are copied from it. Every lifting move is new compared with Fine Shyte 2; the KB foot flex is the one carryover.
 * One plan for about 6 months, no phases. Warm-ups are a pick-by-feel menu, not fixed slots.
 */

export const FS3_ID_PREFIX = "fine-shyte-3";
export const FS3_EFFECTIVE = "2026-10-27";
const SRC = "Fine Shyte 3 plan (Oct 27, 2026).";

type In = {
  ex: string;
  /** Fixed slot id suffix for moves added after launch, so older slots keep their ids (saved swaps and logs point at them). */
  key?: string;
  sets?: number | null;
  reps?: string;
  side?: boolean;
  dur?: string;
  cue: string;
  why: string;
  optional?: boolean;
  section?: SlotSection;
};

function slots(key: string, list: In[]): Prescription[] {
  let n = 0;
  return list.map((s) => {
    const id = s.key ? `fs3-${key}-${s.key}` : `fs3-${key}-${++n}`;
    return {
    id,
    exerciseId: s.ex,
    alternatives: fs3BackupsFor(s.ex).map(([exerciseId, match], b) => ({ id: `${id}-b${b + 1}`, exerciseId, match })),
    sets: s.sets ?? null,
    repLabel: s.reps ?? "",
    perSide: Boolean(s.side),
    optional: Boolean(s.optional),
    section: s.section ?? "main",
    durationLabel: s.dur,
    sourceCue: s.cue,
    why: s.why,
    whySource: SRC,
    };
  });
}

function day(weekday: number, key: string, name: string, psa: string, warmUp: string, list: In[]): DayTemplate {
  return {
    weekday,
    name,
    scheduled: true,
    why: psa,
    whySource: SRC,
    reminders: [`Warm-up, 5–8 min: ${warmUp}. Pick 2–3 from the warm-up menu (Train → PT).`],
    slots: slots(key, list),
    psa,
  };
}

const CHAIN = "Chain move: trains the left lat, right glute and right knee as one line.";
const FIN: SlotSection = "finisher";
/** Nov 17, 2026 adds (R22), from the photo check at the start of the cut: upper chest, quad sweep, lower abs / pelvic tilt. */
const ADD = "Added Nov 17, 2026 for the cut.";

export function buildFs3Days(): DayTemplate[] {
  const monday = day(1, "mon", "Lats + Chest", "Pullover first, so the lats are working before any pulldown. Shoulder down first, then the elbow. Drop lat weights about 20% for the first two weeks.", "Lats asleep + Traps / left shoulder", [
    { ex: "lying-cable-pullover", sets: 3, reps: "12–15", cue: "Goes first. Bench lengthwise in front of a low cable, rope or bar overhead, arms nearly straight. Pull to your hips. Lats work in the stretch with no biceps involved.", why: "Lats load in the stretch with no biceps help, so you can feel them before the heavier pulls (stretch-position training)." },
    { ex: "1arm-cable-row", sets: 3, reps: "10–12", side: true, cue: "Sit tall, one handle. Let the arm reach so the lat stretches, then pull the elbow back and down to the hip. One extra set on the left.", why: `Isolates the weak left lat with a simple seated setup. Swapped Dec 9, 2026 from your move checklist (the pullaround was hard to hold in form). ${CHAIN}` },
    { ex: "underhand-pulldown", sets: 4, reps: "8–10", cue: "Shoulder-width grip. 3-second lower. Shoulders down before the elbows bend.", why: "The main vertical pull. Underhand is an easier position for the left shoulder and lets the biceps help you feel the lats." },
    { ex: "db-lat-row-supported", sets: 3, reps: "8–10", side: true, cue: "Knee and hand on a flat bench, back flat. Let the dumbbell hang for a stretch, row the elbow to the hip pocket.", why: "The bench holds you still, so the lat and upper back do the work and the L4 is spared. Swapped Dec 9, 2026 from your move checklist (the Meadows row was hard to hold in form)." },
    { ex: "neutral-incline-db-press", key: "n1", sets: 3, reps: "8–12", cue: "First chest move. Bench at 30°, palms facing in, elbows about 30° from your sides. Lower to the upper chest, press up and slightly in.", why: `Upper chest is the #1 gap from the photos, so it goes first while you're fresh. Palms-in protects the left shoulder. ${ADD}` },
    { ex: "neutral-flat-db-press", sets: 3, reps: "8–10", cue: "Palms facing in. Easier on the left shoulder than a flared press.", why: "Main chest press, chosen for the left shoulder." },
    { ex: "cable-press-around", sets: 3, reps: "12", side: true, cue: "Press across your body past the midline. Hits the inner chest.", why: "Finishes the chest through the inner range a dumbbell can't load." },
    { ex: "bear-plank", sets: 3, reps: "20–30 sec", dur: "20–30 sec", cue: "Hands under shoulders, knees under hips, lift the knees an inch. Breathe out hard and hold; back stays flat.", why: "Abs work while the spine stays still, with no ball to balance on. Swapped Dec 9, 2026 from your move checklist.", section: FIN },
  ]);

  const tuesday = day(2, "tue", "Arms + Side Delts", "Arms get their own day, while they're fresh, not tacked onto the end of another day. Overhead triceps, Bayesian curls and stretch partials are where the research shows the most growth.", "Traps / left shoulder + one more by feel", [
    { ex: "seated-db-lateral", sets: 3, reps: "12–15", cue: "Sit on the end of a bench, chest up. Raise the dumbbells out to shoulder height, slightly in front of you, pinkies level. Slow on the way down.", why: "Sitting takes the swing away, so the side delt is easy to feel. Swapped Dec 9, 2026 from your move checklist (the side-lying raise didn't activate)." },
    { ex: "lean-away-lateral", sets: 3, reps: "12–15", side: true, cue: "Hold a post or rack and lean away. Loads the side delt in the stretch. On the last set, add half reps in the bottom half until you can't.", why: "Planet Fitness swap for the machine lateral raise; keeps the stretch-biased loading." },
    { ex: "bayesian-curl", sets: 3, reps: "10–12", side: true, cue: "Face away from the cable, arm trailing behind you. Biceps fully stretched.", why: "Biceps worked from full stretch, which grows them more than short-range curls." },
    { ex: "spider-curl", sets: 3, reps: "10–12", cue: "Chest down on an incline bench, arms hanging. No swinging possible.", why: "The opposite end of the range from the Bayesian curl, with no way to cheat." },
    { ex: "seated-db-overhead-tri", sets: 3, reps: "10–12", cue: "One dumbbell, both hands, back supported. Overhead builds about 1.4× more triceps than pressdowns.", why: "Maeo 2023: overhead triceps work grew the triceps about 1.4× more than pressdowns." },
    { ex: "lying-db-tri-ext", sets: 3, reps: "10–12", cue: "Lie on a flat bench, palms facing in. Bend only at the elbows to lower the dumbbells beside your head, then straighten and squeeze.", why: "Isolates the triceps on a supported bench so you can feel them. Swapped Dec 9, 2026 from your move checklist (you didn't like the JM press)." },
    { ex: "1arm-cable-pressdown", key: "n2", sets: 3, reps: "12–15", side: true, cue: "Single handle on a high cable. Elbow pinned at your side, push down until the arm is straight, squeeze 1 second.", why: "Added Dec 9, 2026: triceps were hard to feel and arms felt under-worked. One arm at a time is the easiest way to feel the triceps." },
    { ex: "reverse-cable-curl", sets: 2, reps: "12", cue: "Straight bar on a low cable, palms down. Brachialis and forearms make the arm look thicker.", why: "Brachialis and forearms add arm thickness. Planet Fitness swap for the reverse EZ curl." },
    { ex: "hk-pallof", key: "n1", sets: 3, reps: "10", side: true, cue: "Half-kneel side-on to a cable at chest height. Press the handle straight out, hold 2 seconds, bring it back. Don't let it twist you.", why: "Core with a still spine and a clear push-and-resist cue. Swapped Dec 9, 2026 from your move checklist (the dead bug was unclear).", section: FIN },
    { ex: "fs3-easy-cardio", dur: "20–30 min", cue: "Easy pace. You can talk.", why: "Optional easy cardio.", optional: true, section: FIN },
  ]);

  const wednesday = day(3, "wed", "Legs A · quads + side glute + knee", "Legs land right before Thursday off. Right leg first on single-leg work. Nothing loads your spine: the weight hangs at your hips.", "Right knee / foot + Side glutes asleep", [
    { ex: "kb-foot-flex", sets: 2, reps: "15", side: true, cue: "The one carryover. Kettlebell on the foot, pull toes up, tense the whole leg.", why: "Your own move; you've said it helps the right knee." },
    { ex: "db-suitcase-squat", sets: 4, reps: "8–10", cue: "Plates under the heels, a DB hanging at each side. The load hangs at your hips, not on your back, so the L4 stays unloaded. Torso upright, knees forward.", why: "The main quad lift with no bar on the spine. Planet Fitness swap for the belt squat." },
    { ex: "sl-leg-press", sets: 3, reps: "10", side: true, cue: "Right leg first. Knee tracks over the 2nd toe the whole way.", why: "Quad volume one leg at a time, training right-knee tracking." },
    { ex: "db-lateral-lunge", sets: 3, reps: "8", side: true, cue: "Wide stance, light dumbbells. Step or sit to one side, knee over the toes, other leg straight. Push back to the middle.", why: "Side-to-side work for the side glutes and right-knee control, with both feet on the floor. Swapped Dec 9, 2026 from your move checklist (the box squat and step-up were confusing and too alike)." },
    { ex: "leg-press-low-narrow", sets: 2, reps: "12", cue: "Feet low and hip-width on the leg press platform. Let the knees travel forward over the toes, slow lower.", why: "Front-of-knee quad work that steadies the right knee, fully supported. Swapped Dec 9, 2026 from your move checklist (replaces the step-up)." },
    { ex: "side-lying-abduction", sets: 3, reps: "15", side: true, cue: "Bring your own ankle strap for the low cable, or ankle weights. Leg slightly behind you, toes forward. The highest side-glute activation tested (81% MVIC).", why: "Highest side-glute activation tested in the glute EMG review (81% MVIC)." },
    { ex: "leg-press-calf-partials", sets: 4, reps: "12", cue: "Half reps in the bottom stretch only. Produced about 2× the calf growth of full reps in a 2023 study.", why: "Stretch partials roughly doubled calf growth versus full reps in a 2023 study." },
    { ex: "reclined-leg-extension", key: "n1", sets: 3, reps: "12–15", cue: "Last lift of the day. Back pad tilted back, 1-second squeeze at the top, slow 3-second lower.", why: `Quad sweep (outer quad and rectus femoris), with no spinal load. ${ADD}` },
    { ex: "copenhagen-side-plank", sets: 2, reps: "20 sec", side: true, dur: "20 sec", cue: "Top leg on a bench. Obliques and inner thigh together. Knee on the bench to make it easier.", why: "Obliques and inner thighs with the spine still.", section: FIN },
  ]);

  const thursday: DayTemplate = {
    weekday: 4,
    name: "Recess · NOTHING",
    scheduled: false,
    why: "NOTHING. No PT. No mobility homework. A walk only if you feel like it.",
    whySource: SRC,
    reminders: [],
    slots: [],
  };

  const friday = day(5, "fri", "Upper Back + Shoulders + posture + arms", "Shoulder and posture work happens lying face-down or on your side, where studies show the upper traps stay least active. No shrugs anywhere.", "Lats asleep + Abs won't fire", [
    { ex: "prone-y-t-raise", sets: 2, reps: "10 each", cue: "Chest down on an incline bench, light plates. Lower traps work, upper traps stay quiet.", why: "Trap EMG ratios: face-down raises work the lower traps with the upper traps quiet." },
    { ex: "seated-db-er-knee", sets: 2, reps: "12", side: true, cue: "Sit, foot on a bench, elbow resting on that knee at shoulder height. Rotate the dumbbell up and back slowly. Left side first.", why: "Rotator cuff for the left shoulder, with the knee holding the arm in place. Swapped Dec 9, 2026 from your move checklist (the side-lying version was hard to hold in form)." },
    { ex: "cable-1arm-shoulder-press", sets: 3, reps: "8–10", side: true, cue: "Staggered stance with the opposite foot forward. Ribs down.", why: `One arm at a time with a neutral grip suits the left shoulder. ${CHAIN}` },
    { ex: "kneeling-cable-high-row", sets: 3, reps: "10", side: true, cue: "Kneel facing a high cable. Row the handle to your upper chest with the elbow out about 45° (not down to the hip like a pulldown). One extra set on the left.", why: "Mid-back for posture. Planet Fitness swap for the machine high row." },
    { ex: "cable-rear-delt-fly", sets: 3, reps: "15", cue: "Cross the cables at shoulder height, sweep out wide. Rear delts pull the shoulders back.", why: "Rear delts pull the shoulders back for posture." },
    { ex: "db-lateral-drop", sets: 2, reps: "12 → 10 → to failure", cue: "12 reps, drop 30%, 10 reps, drop again, go until you can't.", why: "Second weekly hit for the side delts." },
    { ex: "sa-low-high-cable-fly", key: "n1", sets: 3, reps: "12–15", side: true, cue: "Low cable, one arm. Sweep up and across to chin height with a soft elbow, squeeze 1 second, lower slowly.", why: `Second weekly chest session, aimed at the upper chest. One arm at a time keeps the left shoulder in its own range. ${ADD}` },
    { ex: "incline-pushup-plus", sets: 2, reps: "12", cue: "Hands on a bench. Do a push-up, then at the top push the floor away an extra inch so the shoulder blades spread.", why: "Serratus keeps the blade on the ribs, taking load off the left shoulder and traps. Swapped Dec 9, 2026 from your move checklist (the cable punch had no demo)." },
    { ex: "concentration-curl", sets: 2, reps: "12", side: true, cue: "Back to back with the reverse-grip pressdown, one arm at a time. Second weekly hit for arms.", why: "Second weekly biceps hit." },
    { ex: "reverse-grip-pressdown", sets: 2, reps: "12", side: true, cue: "Straight after the concentration curl, same arm. Second weekly hit for arms.", why: "Second weekly triceps hit." },
    { ex: "half-kneeling-cable-lift", sets: 2, reps: "10", side: true, cue: "Low to high across the body. Hips and ribs stay square.", why: `Anti-rotation core. ${CHAIN}`, section: FIN },
  ]);

  const saturday = day(6, "sat", "Legs B · glutes + hamstrings", "Legs land right before Sunday off. Every hinge pulls you backward instead of loading down on the spine.", "Low back / L4 + Side glutes asleep", [
    { ex: "sl-rdl-kb", sets: 3, reps: "8", side: true, cue: "Right leg working = KB in the left hand. Hand on a rack for balance is fine.", why: `One-sided hinge with a light load. ${CHAIN}` },
    { ex: "kb-rdl", sets: 3, reps: "10", cue: "Kettlebell in both hands, soft knees. Push the hips back until the hamstrings stretch, back flat, then stand and squeeze the glutes.", why: "A hinge you can feel in the hamstrings and glutes, light load, nothing on the spine. Swapped Dec 9, 2026 from your move checklist (the pull-through was hard to activate)." },
    { ex: "sl-seated-leg-curl", sets: 3, reps: "10", side: true, cue: "Seated leg curl machine, one leg at a time (both is fine). Curl down hard, squeeze 1 second, 3 seconds back up.", why: "Direct hamstring work with no ball to balance. Swapped Dec 9, 2026 from your move checklist." },
    { ex: "frog-pump", sets: 3, reps: "15–20", cue: "On your back, soles of the feet together, knees out. Drive the hips up and squeeze the glutes 1 second at the top.", why: "Glutes switch on fast in this position, with nothing to figure out. Swapped Dec 9, 2026 from your move checklist (the prone hip extension was unclear)." },
    { ex: "standing-cable-hip-ext", sets: 3, reps: "12", side: true, cue: "Bring your own ankle strap. Hold the cable tower, leg straight, push it back behind you and squeeze. No arching the low back.", why: "Glute max with support to hold on to. Swapped Dec 9, 2026 from your move checklist (the kickback demo was wrong)." },
    { ex: "backward-treadmill", sets: 6, reps: "1 min", dur: "1 min", cue: "Walk backward at a slow speed on an incline, hands light on the rails. Builds the quads with almost no knee or back stress.", why: "Quads with almost no knee or back stress. Planet Fitness swap for the reverse sled drag." },
    { ex: "machine-hip-abduction", sets: 2, reps: "15", cue: "Hip abductor machine, lean the torso forward. Push the knees out, 1-second squeeze, slow return.", why: "Side glutes you can feel, with no balancing. Swapped Dec 9, 2026 from your move checklist (you couldn't feel the side bridge)." },
    { ex: "cable-hip-adduction", sets: 2, reps: "15", side: true, cue: "Inner thighs keep the pelvis level under the side glutes.", why: "Keeps the pelvis level under the side glutes." },
    { ex: "seated-db-calf", sets: 3, reps: "15", cue: "Sit, balls of the feet on a plate, dumbbells on the knees. 2-second pause in the bottom stretch.", why: "Second weekly calf hit, seated so there's no balancing. Swapped Dec 9, 2026 from your move checklist (you couldn't feel the step version)." },
    { ex: "captains-chair-knee-raise", key: "n1", sets: 3, reps: "10–12", cue: "Back flat on the captain's chair pad. Tilt the pelvis first, then lift the knees toward the chest. No swinging.", why: "Lower abs and pelvic tilt, back supported, bodyweight only. Swapped Dec 9, 2026 from your move checklist.", section: FIN },
    { ex: "bottoms-up-kb-carry", sets: 3, reps: "20 m", side: true, dur: "20 m", cue: "Kettlebell upside down at shoulder height. The left shoulder has to stabilize or it tips.", why: "Loaded carry: the core holds the spine still and the upside-down bell trains the left shoulder to stabilize.", section: FIN },
  ]);

  const sunday: DayTemplate = {
    weekday: 0,
    name: "Off",
    scheduled: false,
    why: "Sunday is off too.",
    whySource: SRC,
    reminders: [],
    slots: [],
  };

  return [sunday, monday, tuesday, wednesday, thursday, friday, saturday];
}

export function buildFs3Plan(version: number, effectiveDate = FS3_EFFECTIVE): PlanVersion {
  return {
    id: `${FS3_ID_PREFIX}-v${version}`,
    name: "Fine Shyte 3",
    version,
    effectiveDate,
    reason: "New plan: all-new movements, Planet Fitness equipment, Thursday off, legs Wed + Sat. Fine Shyte 2 stays in history.",
    sourceLabel: SRC,
    days: buildFs3Days(),
    createdAt: new Date().toISOString(),
  };
}

export function isFs3Plan(plan: PlanVersion): boolean {
  return plan.id.startsWith(FS3_ID_PREFIX);
}

/* ---- Warm-up menu, by feel ---- */
export type WarmItem = { text: string; dose: string; note?: string; how?: string; exerciseId?: string };
export type WarmGroup = { id: string; title: string; tone: "flag" | "pull" | "legs" | "push"; items: WarmItem[] };

export const FS3_WARMUP_INTRO = "5–8 minutes. Pick 2–3 from whatever area is loudest today. Skip the rest.";
/** How-to lines are general education written for this app; the doses and notes are from the plan. */
export const FS3_WARMUP: WarmGroup[] = [
  { id: "l4", title: "Low back / L4", tone: "flag", items: [
    { text: "Dead hang", dose: "20–30s", note: "takes pressure off the spine", exerciseId: "dead-hang" },
    { text: "Prone press-up", dose: "8", note: "only if it eases things", how: "Lie face-down, hands under the shoulders. Press the chest up while the hips stay on the floor and the low back relaxes." },
    { text: "Half-kneeling hip flexor stretch + glute squeeze", dose: "30s/side", how: "Half-kneel, squeeze the back-leg glute and tuck the pelvis until the front of that hip stretches. Don't lean back." },
    { text: "Standing cat-camel against a bench", dose: "8 slow", how: "Hands on a bench, hinge forward. Slowly round, then gently arch the upper back through a small, pain-free range." },
  ] },
  { id: "traps", title: "Traps / left shoulder", tone: "pull", items: [
    { text: "Wall slide with lift-off", dose: "8", how: "Forearms on the wall, slide up into a Y, then lift the hands an inch off the wall without shrugging." },
    { text: "Seated external rotation, light", dose: "12/side", exerciseId: "seated-db-er-knee" },
    { text: "Band pull-apart, palms up", dose: "15", exerciseId: "band-pull-apart" },
    { text: "Doorway pec stretch", dose: "30s/side", how: "Forearm on a door frame at shoulder height. Step through until the chest stretches, with no pinch in the front of the shoulder." },
  ] },
  { id: "lats", title: "Lats asleep", tone: "pull", items: [
    { text: "Band lat prayer", dose: "15 with a 1s squeeze", how: "Kneel facing a band anchored high, arms straight. Push the shoulders down to draw the band to your thighs; squeeze 1 second." },
    { text: "Scap pull-up (shoulders down, elbows straight)", dose: "8", how: "Hang from a bar with straight elbows. Pull the shoulders down away from the ears, then let them rise." },
    { text: "Band pullaround", dose: "10/side", how: "The same path as the cable pullaround with a light band: elbow down and around to the hip." },
  ] },
  { id: "knee", title: "Right knee / foot", tone: "legs", items: [
    { text: "KB foot flex", dose: "15/side", note: "yours", exerciseId: "kb-foot-flex" },
    { text: "Band terminal knee extension", dose: "15", how: "Band behind the knee, anchored in front. Straighten the knee fully against the band and squeeze the quad." },
    { text: "Spanish squat hold", dose: "30s", how: "Heavy band around both legs behind the knees, anchored in front. Sit back into a squat with the shins vertical and hold." },
    { text: "Balance on a foam pad with an opposite-arm reach", dose: "5/side", how: "Stand on one leg on a pad. Reach the opposite arm forward and down, knee tracking over the toes." },
  ] },
  { id: "glutes", title: "Side glutes asleep", tone: "legs", items: [
    { text: "Side-lying abduction, heel against a wall", dose: "12/side", exerciseId: "side-lying-abduction" },
    { text: "Hip hike off a step", dose: "10/side", how: "Stand on one leg on a step and let the free hip drop, then lift it level using the standing-side glute." },
    { text: "Standing band abduction", dose: "12/side", how: "Band around the ankles. Stand on one leg and push the other leg out to the side without leaning." },
  ] },
  { id: "abs", title: "Abs won't fire", tone: "push", items: [
    { text: "Bear plank hold, knees an inch up", dose: "20s", exerciseId: "bear-plank", how: "On hands and toes with the knees hovering an inch off the floor, back flat. Breathe." },
    { text: "Dead hang with knees tucked", dose: "15s", how: "Hang from a bar and pull the knees to hip height with the pelvis slightly tucked. Hold." },
    { text: "Half-kneeling Pallof hold", dose: "20s/side", exerciseId: "hk-pallof" },
  ] },
];

/* ---- Notes from the plan page ---- */
export const FS3_STRIP: { title: string; body: string }[] = [
  { title: "All-new movements", body: "Every lift, carry and core drill differs from Fine Shyte 2. Your KB foot flex is the one thing kept." },
  { title: "Arms get their own day", body: "Tuesday is biceps, triceps and side delts while they're fresh, not tacked onto the end of another day." },
  { title: "Legs Wed + Sat, Thu = nothing", body: "Each leg day lands right before a day off. Thursday is fully off." },
  { title: "No load on the spine", body: "DB suitcase squats instead of a bar on your back, pull-throughs and single-leg hinges, no loaded crunching. Built around the L4." },
  { title: "Traps kept quiet", body: "Shoulder and posture work lying face-down or on your side, where studies show the upper traps stay least active." },
  { title: "Stretch-biased picks", body: "Overhead triceps, pullovers, Bayesian curls and stretch-position partials, where the research shows the most growth." },
  { title: "Planet Fitness gear", body: "Your gym has kettlebells and a landmine, so those moves stay. Swapped for missing machines: cable pullover, lean-away lateral, DB suitcase squat, kneeling cable high row, ball hamstring curl, backward treadmill walk, reverse cable curl. Bring your own ankle strap." },
];

export const FS3_CHAIN = [
  "The left lat and the right glute are linked through the fascia across your low back and fire as a pair when you walk. That's why your left-shoulder notes and your right-glute and right-knee notes keep showing up together.",
  "When the left lat doesn't hold, the right hip loses its anchor, the right knee drifts and the upper traps take over. The chain moves load opposite arm and leg at the same time. This idea rests on anatomy and EMG work. Training trials are still in progress, so judge it by how your knee and shoulder feel.",
];

export const FS3_LATS = [
  "Shoulder down first, then the elbow. If the shoulder rises, the rep doesn't count.",
  "Pullover first on Monday, so the lats are working before any pulldown.",
  "Drop the weight about 20% on lat moves for the first two weeks.",
  "Think “elbow to back pocket,” then hold the squeeze for 1 second.",
  "No shrugs anywhere. Your traps are already doing too much.",
];

export const FS3_ABS = "Ab training builds only modest size, and visible abs mostly come from body fat. The core work here keeps the spine still while the abs work hard: bear planks, Pallof holds, Copenhagen, cable lifts, side bridges and carries. Sit-ups and loaded crunches are out because bending the spine under load is the worst match for an L4 bulge.";

export const FS3_RUNNING = [
  "When every set hits the top of the rep range with clean form, add weight next time.",
  "Stop most sets with 1–2 reps left in the tank.",
  "About every 8 weeks, or when you feel beat up, take one week at half the sets. Same exercises.",
  "Keep the exercises fixed. Changing them too often blunts growth, and you're already rotating by switching plans every few months.",
  "If a move hurts (sharp pain, numbness down the leg, a pinch in the left shoulder), swap only that move and keep the rest. Run anything persistent past your PT.",
];

export const FS3_LOG: { date: string; text: string }[] = [
  { date: "Oct 14", text: "Space between pits and arms lets the chest open up." },
  { date: "Oct 21", text: "Left lat weakness keeps the left shoulder from retracting; limits upper chest and front-delt range." },
  { date: "Oct 23", text: "Back of right knee extending the shin down stabilizes the upper right glute shelf. It only fires with hip space." },
  { date: "Oct 27", text: "Keep Thursday off. Legs not on scattered days. PT by feel, floor work not helping. L4 bulge, old left-shoulder hook injury, tight traps. Hard to feel lats, biceps, triceps, abs. Want side delts, side glutes, defined abs, better posture. KB foot flex has helped. New movements, not a reshuffle. One plan for about 6 months." },
  { date: "Oct 27", text: "Training at Planet Fitness, no machine lateral raise. There are kettlebells and a landmine, so the Meadows row and KB moves stay. Swapped: cable pullover, lean-away lateral, DB suitcase squat, kneeling cable high row, ball hamstring curl, backward treadmill walk, reverse cable curl. Bring an ankle strap." },
  { date: "Nov 17", text: "Starting a cut (2,450 kcal, 205 g protein). Photo check: upper chest, delt caps and waist are the gaps; possible slight forward pelvic tilt. Added: 30° neutral incline DB press first on Monday, single-arm low-to-high cable fly Friday, reclined leg extension last on Wednesday, band dead bug Tuesday and incline reverse crunch Saturday." },
];

export const FS3_RESEARCH: { label: string; url: string; finding: string }[] = [
  { label: "Kassiano 2022", url: "https://lida.sport-iat.de/ta/Record/4077216", finding: "planned exercise changes help; changing too often hurts." },
  { label: "Maeo 2023", url: "https://pubmed.ncbi.nlm.nih.gov/35819335/", finding: "overhead triceps work grew the triceps about 1.4× more." },
  { label: "Stretch-position training", url: "https://www.strongerbyscience.com/stretch-mediated-hypertrophy/", finding: "the calf partials study and Maeo's leg-curl study." },
  { label: "Glute EMG review", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC3201064", finding: "side-lying abduction and single-leg work rank highest for the side glutes." },
  { label: "Distefano summary", url: "https://mikereinold.com/best-exercises-for-gluteus-maximus-and/", finding: "the same glute rankings, summarised." },
  { label: "Trap EMG ratios", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4886800", finding: "face-down and side-lying positions keep the upper traps quiet." },
  { label: "Prone hip extension EMG", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6382482", finding: "the knee-bent, hip-out version made the opposite lat work harder." },
  { label: "McGill (Waterloo)", url: "https://uwaterloo.ca/kinesiology-health-sciences/hes-got-our-backs", finding: "loaded spine bending and the disc." },
];

export const FS3_IMPORT_NOTES = [
  "All six training days, every move, dose and cue come from the Fine Shyte 3 plan, including the Planet Fitness swaps.",
  "Every move has a form guide (steps, stance, brace, grip, range, tempo, what to feel, mistakes to avoid and a back / shoulder note), muscle map, demo animation or still, and photos where the open dataset has them.",
  "Warm-ups are a pick-by-feel menu (Train → PT), not fixed slots.",
  "Thursday and Sunday are off.",
  "Fine Shyte 2 and its PT board stay in Versions as history.",
];
