/**
 * "Confirmed activation" (Randy, 2026-12-09): for every move, where to feel it, 2-3 checks tied to the
 * actual movement, and the wrong-muscle signal with its fix. Templates are per muscle pattern; `{S}` becomes
 * "working-side " on one-sided moves. Specific moves override the template in OVERRIDE.
 */
export type Activation = { where: string; checks: string[]; wrong: string; fix: string };
type Tpl = { where: string; checks: string[]; wrong: string; fix: string };

const T: Record<string, Tpl> = {
  pulldown: {
    where: "The {S}lat: the wide muscle along the side of your back, down toward the ribs and under the armpit.",
    checks: [
      "As the bar or handle comes down, think elbows to your back pocket. The {S}lat tightens under your armpit like it is being pulled down into your ribs.",
      "At the bottom, squeeze for one second. Press a hand against the side of your ribs: the lat should feel hard there.",
      "Letting the weight rise, you feel the {S}lat lengthen and stretch before the next pull.",
    ],
    wrong: "Biceps, forearms or the upper-trap/neck burn first, or your shoulders hike toward your ears.",
    fix: "Drop the shoulders away from the ears first, lead with the elbows and think of hands as hooks. Use a lighter load until the back, not the arm, finishes the rep.",
  },
  pullover: {
    where: "The {S}lat, from the armpit down the side of your ribcage. Arms stay mostly straight, so the biceps and triceps should stay quiet.",
    checks: [
      "Sweeping the arm down in an arc toward your thigh, the {S}lat tightens under the armpit like you are pressing the arm into your ribs.",
      "At the bottom, brace the abs and squeeze 1 second. The side of the ribs under the arm feels hard.",
      "Letting the arm go back up, the lat stretches long along the side of the torso.",
    ],
    wrong: "Triceps burn or the low back arches as you pull.",
    fix: "Keep a soft, fixed elbow bend (do not press or curl). Ribs down, tuck the pelvis slightly, and shorten the range until the lat does the work.",
  },
  row: {
    where: "The {S}lat and mid-back between the shoulder blade and spine. Biceps help but should not be the main burn.",
    checks: [
      "Pulling, lead with the elbow toward your hip. The {S}shoulder blade slides toward your spine and the muscle beside it tightens.",
      "Hold the end position 1 second. You can feel a firm knot of muscle under the shoulder blade, not in the neck.",
      "Lowering, the blade glides forward and the back muscle stretches before the next rep.",
    ],
    wrong: "Only the biceps and forearms burn, or the upper trap and neck tighten.",
    fix: "Think elbows, not hands. Let the shoulder blade start the movement, keep shoulders down, and cut the weight if you must yank.",
  },
  scapRow: {
    where: "The mid-back between your shoulder blades and the rear delts (back of the shoulder).",
    checks: [
      "As the handle comes toward your chest or face, squeeze the shoulder blades together. A pinch forms between them.",
      "At the end of the pull, the back of the shoulder is firm and your elbows sit wide behind you.",
      "Returning, the blades spread slightly and the mid-back stretches.",
    ],
    wrong: "Neck and upper traps burn, or the low back swings.",
    fix: "Keep the chin tucked, shoulders down, and the torso still. Lighten the load and pause at the squeeze.",
  },
  rearDelt: {
    where: "The back of the shoulder (rear delt) and the area between the shoulder blades.",
    checks: [
      "Sweeping the arm back and out, the rear of the shoulder tightens. For example, right arm sweeping back: the back of the right shoulder squeezes.",
      "Pause at the end: the back of the shoulder and the upper back beside the blade feel firm.",
      "Slow return: the rear delt stays loaded, nothing drops.",
    ],
    wrong: "The upper trap (top of the shoulder by the neck) burns, or the shoulders shrug.",
    fix: "Lower the weight, keep the elbows level with the shoulders and the shoulders down, and move only the arm.",
  },
  rotatorCuff: {
    where: "The back of the shoulder, deep: the small rotator cuff muscles (infraspinatus and teres minor) behind the joint.",
    checks: [
      "Turning the hand out and away while the elbow stays pinned to your side, the {S}back of the shoulder blade area gets a deep, small ache.",
      "The elbow does not slide away from the ribs; if it does, the rep is cheating.",
      "It should feel light and precise, not like a big heavy lift.",
    ],
    wrong: "The upper trap, neck or front of the shoulder takes over, or the elbow flies away from your side.",
    fix: "Use a very light load, tuck a towel under the elbow, and rotate only until the forearm is pointing straight out.",
  },
  lowTrap: {
    where: "The low and mid traps: the muscles below and between the shoulder blades, in the middle of your back.",
    checks: [
      "Raising the arms into a Y or T, the area below the shoulder blades tightens, like the blades being drawn down into your back pockets.",
      "Hold a second at the top: you feel a flat, firm band across the mid-back, not in the neck.",
      "Lowering slowly, the muscles below the blade stay on until the end.",
    ],
    wrong: "The upper traps and neck burn, or the shoulders creep up.",
    fix: "Think shoulders away from ears before the arms move. Use no weight or a light one and thumbs up.",
  },
  upperTrap: {
    where: "The upper traps: the slope between the neck and the point of the shoulder.",
    checks: [
      "Lifting the shoulders straight up toward the ears, the slope of the neck tightens.",
      "Hold the top for 1 second: a hard line from the neck to the shoulder.",
      "Lowering slowly stretches the same slope.",
    ],
    wrong: "Neck pain, or the arms and forearms do the work.",
    fix: "Keep the arms straight, the chin level, and lift with the shoulders only. Do not roll them.",
  },
  sideDelt: {
    where: "The side delt: the cap on the outer point of the shoulder.",
    checks: [
      "Lifting the arm out to the side, the outer cap of the shoulder burns. For example, the right arm lifting out: the side of the right shoulder works.",
      "At the top, lead with the elbow and keep the hand just below it, as if pouring a jug. The outer shoulder feels tight.",
      "Lowering slowly, the cap stays under load until the arm is at your side.",
    ],
    wrong: "The upper trap (neck side) burns, or the lift comes from swinging the body.",
    fix: "Drop the shoulder away from the ear first, lift only to shoulder height, and reduce the load until the swing stops.",
  },
  shoulderPress: {
    where: "The front and side delts (shoulders), with triceps finishing the lockout.",
    checks: [
      "Pressing up, the front of the shoulder tightens first and the triceps take over at the top.",
      "At the top, ribs down: the shoulders (not the low back) feel like they hold the weight.",
      "Lowering slowly, the front delt stays loaded all the way to the bottom.",
    ],
    wrong: "The low back arches or the neck and upper traps bunch up.",
    fix: "Brace the abs, keep the ribs down, and stop the press where the back would arch. Lower the load if the neck takes over.",
  },
  chestPress: {
    where: "The chest (pecs) across the front of the ribcage, with the front delts and triceps helping.",
    checks: [
      "Pressing away, the pecs tighten across the front of the ribs. Think of pushing your upper arms toward each other.",
      "At the top, squeeze the chest for a second. The inner chest feels hard.",
      "Lowering slowly, the chest stretches at the bottom and the shoulders stay quiet.",
    ],
    wrong: "Only the front of the shoulders or the triceps burn, or the shoulders roll forward.",
    fix: "Pull the shoulder blades back and down before the press, tuck the elbows about 45 degrees, and squeeze the chest at the top.",
  },
  upperChest: {
    where: "The upper chest, just under the collarbone, with the front delts helping.",
    checks: [
      "Pressing or bringing the arms up and in, the area just under the collarbone tightens.",
      "At the top, squeeze for a second. You can feel the upper chest firm below the collarbone.",
      "Lowering slowly, the upper chest stretches before the next rep.",
    ],
    wrong: "The front delts and the neck take over, or the shoulders hike.",
    fix: "Keep the shoulder blades pulled back and down, lower the incline slightly, and think of bringing the biceps toward each other.",
  },
  chestFly: {
    where: "The chest, especially the inner chest where the pecs meet at the breastbone.",
    checks: [
      "Bringing the arms together in an arc, the inner chest squeezes like a hug.",
      "Pause 1 second at the middle: the inner chest is firm.",
      "Opening the arms, the chest stretches across the front, with no sharp pull in the shoulder.",
    ],
    wrong: "The front of the shoulders or the biceps burn, or the elbows straighten and bend repeatedly.",
    fix: "Keep a fixed soft elbow bend, move at the shoulder only, and stop the stretch before the shoulder feels pinched.",
  },
  tricepsOverhead: {
    where: "The back of the upper arm, mainly the long head near the armpit, stretching and then squeezing.",
    checks: [
      "Lowering the weight behind the head, you feel a long stretch down the back of the upper arm.",
      "Extending up, the back of the arm tightens as the elbow straightens. The upper arm stays still by the ear.",
      "At the top, squeeze the triceps for a second. The back of the arm is hard.",
    ],
    wrong: "The shoulders, lower back or elbows flaring take over.",
    fix: "Keep the elbows pointing up and pinned, ribs down, and move only the forearm.",
  },
  tricepsPress: {
    where: "The triceps on the back of the upper arm, all three heads, with some chest help.",
    checks: [
      "Extending the elbows, the back of the upper arm tightens and powers the lockout.",
      "Lowering, the upper arms stay still and the elbows bend like a hinge.",
      "At the top, squeeze the triceps for a second. The back of the arm feels hard.",
    ],
    wrong: "The chest and shoulders do most of the work, or the elbow joint hurts.",
    fix: "Keep the elbows close and the upper arms fixed, lighten the weight, and stop short of any elbow pinch.",
  },
  pressdown: {
    where: "The triceps on the back of the upper arm.",
    checks: [
      "Pressing the handle down, the back of the upper arm tightens. For example, pressing down with the right arm: the back of the right upper arm squeezes.",
      "At the bottom, lock out the elbow and squeeze 1 second. The triceps feel hard and flat.",
      "Letting the handle rise, the triceps stay under tension and the elbow stays pinned to your side.",
    ],
    wrong: "The shoulders roll forward or the body leans on the handle.",
    fix: "Pin the elbow to your ribs, keep the torso tall and still, and reduce the weight until the upper arm does not move.",
  },
  biceps: {
    where: "The biceps on the front of the upper arm, with the forearm helping.",
    checks: [
      "Curling up, the front of the upper arm tightens and bunches up. Squeeze at the top.",
      "The elbow stays by your side; if it drifts forward the biceps lose tension.",
      "Lowering slowly, the biceps stay on until the arm is nearly straight.",
    ],
    wrong: "The front delt, the forearm or the lower back swing the weight.",
    fix: "Pin the elbow, keep the torso still, drop the weight and take 2 seconds on the way down.",
  },
  brachialis: {
    where: "The outer upper arm (brachialis) and the top of the forearm, with the biceps helping.",
    checks: [
      "Curling with a neutral or palm-down grip, the outer upper arm and forearm tighten.",
      "At the top, squeeze 1 second. The outer arm beside the biceps feels firm.",
      "Lowering slowly, the forearm stays under load.",
    ],
    wrong: "The wrists bend and only the forearm burns, or the body swings.",
    fix: "Keep the wrist straight, the elbow pinned, and the weight light enough to lower for 2 seconds.",
  },
  forearm: {
    where: "The forearm, underside and top.",
    checks: ["Curling the wrist, the forearm tightens and burns.", "Pause at the top, the forearm feels hard.", "Lowering, the forearm stretches."],
    wrong: "The whole arm moves or the fingers lose the grip.",
    fix: "Rest the forearm on a surface so only the wrist moves.",
  },
  quad: {
    where: "The quads on the front of the thigh, with the glutes helping at the bottom.",
    checks: [
      "Pushing through the floor or pad, the front of the thigh tightens and burns, especially in the middle of the rep.",
      "At the top, squeeze the quads without snapping the knees. The thigh stays firm.",
      "Lowering slowly, the quads hold you back the whole way down.",
    ],
    wrong: "The knees hurt, or the low back and hips do the work.",
    fix: "Keep the knees tracking over the toes, the whole foot flat, and shorten the range until the quads feel it.",
  },
  quadVMO: {
    where: "The inner quad just above the knee (the teardrop) and the glute of the working leg.",
    checks: [
      "Stepping up or tensing the leg straight, the inner thigh just above the knee tightens.",
      "At the top, squeeze and the teardrop above the kneecap is hard.",
      "Stepping down slowly, the inner quad holds the knee steady.",
    ],
    wrong: "The knee collapses inward, or the knee joint aches.",
    fix: "Keep the knee over the second toe, shorten the step, and go slower on the way down.",
  },
  lunge: {
    where: "The front quad and glute of the working leg, with the other leg stretching at the hip.",
    checks: [
      "Pushing back up, the front thigh and glute drive the rep. For example, left leg forward: the left quad and left glute work.",
      "At the bottom, the front thigh is loaded and the glute is stretched.",
      "The body stays upright and balanced; the back leg only helps a little.",
    ],
    wrong: "The back leg or the low back pushes the rep, or the knee drifts in.",
    fix: "Keep most weight on the front foot, the torso tall, and the front knee over the second toe.",
  },
  glute: {
    where: "The glutes: the large muscle across the buttocks and the upper-outer part.",
    checks: [
      "Pushing the hips up or the leg back, the buttock muscle squeezes tight. Put a hand on the glute: it feels hard.",
      "At the top, squeeze 1 second. The glute is flat and firm; the low back is not arched.",
      "Lowering slowly, the glute stays loaded rather than dropping.",
    ],
    wrong: "The low back or hamstrings take over, or the hips twist.",
    fix: "Tuck the pelvis slightly, ribs down, and stop the lift where the glute stops moving the leg. Pause and squeeze.",
  },
  hinge: {
    where: "The hamstrings (back of the thigh) and glutes, stretching on the way down and driving on the way up.",
    checks: [
      "Pushing the hips back, the back of the thigh stretches like a loaded rubber band.",
      "Driving the hips forward, the glutes squeeze and the hamstrings tighten to finish the rep.",
      "The back stays flat; the movement is hips back and forward, not a bend of the spine.",
    ],
    wrong: "The low back burns or the knees bend into a squat.",
    fix: "Keep a soft knee, the spine long and the weight close to the legs. Stop where the hamstrings stop stretching.",
  },
  hamCurl: {
    where: "The hamstrings on the back of the thigh.",
    checks: [
      "Curling the heel toward the glute, the back of the thigh tightens and bunches.",
      "At the end, squeeze 1 second. The hamstring is hard.",
      "Letting the leg go slowly, the hamstring lengthens under tension.",
    ],
    wrong: "The calves cramp or the hips lift and the low back arches.",
    fix: "Point the toes slightly toward the shin, keep the hips down and slow the lowering to 3 seconds.",
  },
  gluteMed: {
    where: "The side glute (glute medius): the upper outer hip, on the working side.",
    checks: [
      "Pushing the leg out or the knee apart, the outer hip just below the belt line tightens. A hand on the side of the hip feels it flex.",
      "The pelvis stays still; if the hips rock, the glute is not doing the work.",
      "Lowering slowly, the outer hip stays on until the leg is back.",
    ],
    wrong: "The front of the thigh (TFL) or the low back takes over, or the hips tilt.",
    fix: "Keep the toes forward or slightly down, the pelvis still, and use a smaller range until the side glute burns.",
  },
  adductor: {
    where: "The inner thigh (adductors).",
    checks: [
      "Squeezing the leg inward, the inner thigh tightens from the knee up toward the groin.",
      "At the end, squeeze 1 second. The inside of the thigh is firm.",
      "Opening slowly, the inner thigh stretches.",
    ],
    wrong: "A groin pull or sharp pinch.",
    fix: "Reduce the range and weight, and stay slow and smooth.",
  },
  calf: {
    where: "The calf: the muscle on the back of the lower leg.",
    checks: [
      "Rising onto the toes, the calf tightens and burns.",
      "At the top, squeeze 1 second. The calf is hard.",
      "Lowering slowly, the calf stretches deeply at the bottom.",
    ],
    wrong: "The foot or Achilles aches, or the ankles roll.",
    fix: "Keep the weight on the ball of the big toe, use a full range, and slow the lowering.",
  },
  shin: {
    where: "The front of the shin (tibialis) and the muscles of the foot.",
    checks: [
      "Pulling the toes toward the shin, the front of the shin tightens and burns.",
      "At the top, squeeze 1 second. The shin muscle is hard.",
      "Lowering slowly, the shin stays under load.",
    ],
    wrong: "The toes cramp or the knee moves.",
    fix: "Keep the heel down and lift only from the ankle.",
  },
  foot: {
    where: "The arch and the inside of the foot.",
    checks: ["Drawing the ball of the foot toward the heel, the arch lifts.", "The toes stay long and relaxed.", "The inside of the foot feels firm."],
    wrong: "The toes claw or curl.",
    fix: "Keep the toes flat and make the arch lift smaller.",
  },
  abs: {
    where: "The deep abs and the front of the torso, with the low back quiet.",
    checks: [
      "As the arms or legs move away, the abs tighten to stop the low back from arching. Ribs stay down and the belt line stays flat.",
      "You feel the front of the belly work like a corset, not the lower back.",
      "Hold or move slowly; if the back lifts off the floor or sags, the abs have let go.",
    ],
    wrong: "The low back arches or aches, or the neck strains.",
    fix: "Exhale and tuck the pelvis slightly before each rep, shorten the lever (smaller reach) and slow down.",
  },
  crunch: {
    where: "The lower abs, below the belly button.",
    checks: [
      "Curling the knees up, the belt line rolls toward the ribs. The lower belly tightens like it is zipping up.",
      "At the top, hold 1 second. The lower abs are firm.",
      "Lowering slowly, the lower abs stay on until the legs are back.",
    ],
    wrong: "Only the hip flexors (front of the hips) burn, or the neck strains.",
    fix: "Tilt the pelvis up first (roll the belt line toward the ribs), then lift. Slow the lowering.",
  },
  obliques: {
    where: "The obliques on the side of the trunk, with the outer hip.",
    checks: [
      "Holding the body straight, the side of the trunk tightens on the bottom side like a bracing wall.",
      "The hips stay stacked and do not sag.",
      "Breathing normally, the side stays firm.",
    ],
    wrong: "The shoulder or the low back aches.",
    fix: "Stack the hips, brace, and shorten the hold or make the lever shorter.",
  },
  antiRot: {
    where: "The obliques and deep abs, resisting the twist.",
    checks: [
      "As the cable or band pulls you sideways, the abs tighten on the side facing away from the pull. For example, cable pulling to the right: the left side of the belly holds.",
      "The chest and hips stay facing forward the whole time.",
      "At the end, the trunk feels like it is wearing a tight belt, and nothing twists.",
    ],
    wrong: "The low back arches or the shoulders turn with the pull.",
    fix: "Brace first, keep the ribs down, and use a lighter weight or step closer to the anchor.",
  },
  carry: {
    where: "The forearms and grip, upper traps and the obliques holding you tall.",
    checks: [
      "Walking tall, the forearms burn and the shoulders stay level.",
      "The side of the trunk opposite a one-sided weight tightens to stop you from leaning.",
      "You stay upright; there is no sway.",
    ],
    wrong: "The shoulder shrugs or the body leans.",
    fix: "Lower the weight, keep the shoulder down and the ribs stacked over the hips, and take smaller steps.",
  },
  hang: {
    where: "The forearms and grip, with a long stretch along the lats and sides.",
    checks: ["Hanging, the forearms and grip tire.", "The lats stretch from the armpit to the hip.", "The shoulders stay gently engaged."],
    wrong: "The shoulders pinch or hike.",
    fix: "Pull the shoulders gently down and away from the ears; stop earlier.",
  },
  backext: {
    where: "The glutes and hamstrings, with the low-back muscles helping.",
    checks: [
      "Lifting the torso or legs, the glutes squeeze first and the back muscles follow.",
      "At the top, the body forms a straight line; there is no hyperextension.",
      "Lowering slowly, the hamstrings and glutes lengthen.",
    ],
    wrong: "The low back pinches or the lift is a hyperextension.",
    fix: "Squeeze the glutes first, stop at a straight line, and slow down.",
  },
  serratus: {
    where: "The serratus on the side of the ribs, under the armpit.",
    checks: [
      "Pushing the arms or shoulder blades forward, the area on the side of the ribs under the armpit tightens, like reaching for the ceiling.",
      "At the end, the shoulder blade wraps around the ribcage and the side of the ribs is firm.",
      "Returning slowly, the serratus stays on until the shoulder blades are back.",
    ],
    wrong: "The shoulders shrug or the elbows bend and only the triceps work.",
    fix: "Keep the arms straight, shoulders down, and push only from the shoulder blades.",
  },
  cardio: {
    where: "Overall: warm legs and a steady breath. This is about effort, not a single muscle.",
    checks: [
      "You can speak in short sentences but not sing.",
      "Your legs feel warm and slightly worked, not burning.",
      "You finish feeling better than when you started.",
    ],
    wrong: "Breathless, dizzy or sharp pain.",
    fix: "Slow down or lower the resistance until you can talk again.",
  },
  mobility: {
    where: "A gentle stretch in the hips, hamstrings or shoulders, depending on the move. It should feel better when you finish.",
    checks: ["The stretch builds gradually and eases as you breathe out.", "You feel length, not a pinch.", "Both sides feel similar."],
    wrong: "A sharp, pinching or numb feeling.",
    fix: "Back off the stretch until it is comfortable and breathe slowly.",
  },
};

const MAP: Record<string, string> = {};
const put = (k: string, ids: string) => ids.split(/\s+/).filter(Boolean).forEach((i) => (MAP[i] = k));
put("pulldown", "assisted-pullup neutral-pullup half-kneeling-pulldown lat-pulldown underhand-pulldown assisted-chinup close-neutral-pulldown machine-reverse-pulldown kneeling-underhand-pulldown kneeling-cable-pullaround");
put("pullover", "straight-arm-pulldown lying-cable-pullover db-pullover kneeling-1arm-straight-pulldown ball-db-pullover seated-cable-pullover");
put("row", "chest-supported-row seated-cable-row tbar-chest-supported landmine-meadows-row 1arm-cable-row db-lat-row-supported landmine-1arm-row machine-1arm-row smith-inverted-row");
put("scapRow", "machine-row-wide cs-db-high-row seated-cable-high-row kneeling-cable-high-row");
put("rearDelt", "face-pull reverse-pec-deck chest-supported-rear-fly cable-rear-delt-fly band-pull-apart 1arm-cable-rear-fly rope-rear-delt-row side-lying-rear-raise");
put("rotatorCuff", "cable-external-rotation side-lying-er band-er seated-db-er-knee prone-er-90");
put("lowTrap", "y-raise prone-y-t-raise prone-trap3 prone-w-raise prone-floor-ytw prone-scap-retraction forearm-wall-slide");
put("upperTrap", "incline-shrug cable-shrug");
put("sideDelt", "cable-lateral-raise btb-lateral-raise machine-lateral-raise db-lateral-drop side-lying-incline-lateral lean-away-lateral scaption-raise side-lying-cable-lateral cable-lean-away-lateral seated-db-lateral partial-db-lateral");
put("shoulderPress", "shoulder-press machine-shoulder-press landmine-press cable-1arm-shoulder-press db-1arm-press hk-landmine-press kb-1arm-press seated-neutral-db-press cable-front-raise hk-bottoms-up-press");
put("chestPress", "machine-chest-press weighted-pushup neutral-flat-db-press pushup db-floor-press smith-flat-press db-squeeze-press standing-cable-chest-press assisted-dip");
put("upperChest", "incline-db-press low-high-fly incline-machine-press neutral-incline-db-press sa-low-high-cable-fly incline-smith-press incline-cable-press feet-elevated-pushup incline-cable-fly incline-db-fly");
put("chestFly", "pec-deck high-low-fly cable-press-around standing-1arm-cable-fly flat-cable-fly db-flat-fly");
put("tricepsOverhead", "overhead-rope-triceps seated-db-overhead-tri db-1arm-overhead-ext 1arm-cable-overhead-ext incline-db-tri-ext cross-body-cable-ext");
put("tricepsPress", "skull-crusher lying-db-tri-ext smith-jm-press db-jm-press smith-close-grip-press db-tate-press close-grip-pushup");
put("pressdown", "rope-pressdown reverse-grip-pressdown 1arm-cable-pressdown cable-tri-kickback db-kickback");
put("biceps", "ez-curl incline-db-curl preacher-curl bayesian-curl spider-curl concentration-curl cable-curl-facing high-cable-curl lying-cable-curl db-alt-curl 1arm-db-preacher cable-bar-curl db-drag-curl zottman-curl cable-concentration-curl");
put("brachialis", "hammer-curl reverse-cable-curl reverse-db-curl cable-hammer-curl cross-body-hammer");
put("forearm", "wrist-curl");
put("quad", "hack-squat heel-elevated-goblet leg-press leg-press-seated leg-extension leg-press-narrow wall-sit db-suitcase-squat sl-leg-press leg-press-low-narrow landmine-squat wall-ball-squat sl-leg-press-horiz sl-leg-extension reclined-leg-extension assisted-sissy-squat battle-rope-squat sumo-goblet backward-treadmill elliptical-backward");
put("quadVMO", "poliquin-step-up petersen-step-up forward-step-down lateral-step-down quad-set-dorsi box-step-up");
put("lunge", "bulgarian-split-squat reverse-lunge ffe-split-squat skater-squat assisted-sl-squat sl-box-squat db-lateral-lunge");
put("glute", "hip-thrust machine-hip-thrust glute-bridge sl-glute-bridge db-hip-thrust ball-bridge frog-pump prone-hip-ext cable-kickback-30 cable-donkey-kick quadruped-aw-hip-ext standing-cable-hip-ext");
put("hinge", "bstance-rdl sl-rdl-kb cable-pull-through landmine-sl-rdl cable-sl-rdl cable-rdl kb-rdl hip-airplane");
put("hamCurl", "leg-curl lying-leg-curl ball-leg-curl nordic-curl sl-ball-curl sl-hamstring-bridge slider-leg-curl sl-seated-leg-curl standing-cable-leg-curl");
put("gluteMed", "cable-hip-abduction clamshell band-walks side-lying-abduction side-bridge-abduction machine-hip-abduction standing-aw-abduction side-plank-clam bridge-band-abduction single-leg-stand");
put("adductor", "adductor-machine cable-hip-adduction side-lying-adduction adductor-ball-squeeze standing-aw-adduction copenhagen-side-plank");
put("calf", "standing-calf-raise seated-calf-raise sl-calf-raise-press leg-press-calf-partials sl-calf-step db-calf-partials eccentric-heel-drop seated-db-calf tiptoe-farmer-walk");
put("shin", "tibialis-raise kb-foot-flex band-dorsiflexion heel-walk");
put("foot", "short-foot");
put("abs", "plank stir-the-pot ball-body-saw ball-rollout bear-plank plank-shoulder-tap ppt dead-bug bracing-marches band-dead-bug ball-dead-bug hollow-tuck-hold bird-dog bird-dog-hold");
put("crunch", "reverse-crunch cable-crunch hanging-knee-raise incline-reverse-crunch captains-chair-knee-raise hanging-knee-raise-ppt");
put("obliques", "side-plank side-plank-hip-dip side-plank-reach");
put("antiRot", "pallof band-pallof hk-pallof half-kneeling-cable-lift hk-cable-chop split-stance-cable-lift cable-woodchop suitcase-march suitcase-carry");
put("carry", "farmer-carry bottoms-up-kb-carry front-rack-kb-carry kb-waiter-carry kb-halo");
put("hang", "dead-hang");
put("backext", "back-extension-45 reverse-hyper-light sl-back-ext");
put("serratus", "serratus-punch db-supine-punch incline-pushup-plus");
put("cardio", "zone2 tuesday-cardio wednesday-cardio saturday-cardio fs3-easy-cardio recumbent-bike elliptical flat-brisk-walk stair-climber");
put("mobility", "mobility-flow seated-pigeon pt-shoulder-flexion");

/** One-sided moves: the check text says "working-side" and a left/right comparison is added. */
const ONE_SIDED = new Set(
  ("half-kneeling-pulldown kneeling-cable-pullaround kneeling-1arm-straight-pulldown 1arm-cable-row db-lat-row-supported landmine-meadows-row landmine-1arm-row machine-1arm-row 1arm-cable-rear-fly side-lying-rear-raise cable-external-rotation side-lying-er band-er seated-db-er-knee prone-er-90 side-lying-incline-lateral side-lying-cable-lateral lean-away-lateral cable-lean-away-lateral cable-1arm-shoulder-press db-1arm-press hk-landmine-press kb-1arm-press cable-press-around standing-1arm-cable-fly db-1arm-overhead-ext 1arm-cable-overhead-ext cross-body-cable-ext 1arm-cable-pressdown cable-tri-kickback db-kickback concentration-curl 1arm-db-preacher cable-concentration-curl sl-leg-press sl-leg-press-horiz sl-leg-extension sl-box-squat assisted-sl-squat skater-squat bulgarian-split-squat reverse-lunge ffe-split-squat db-lateral-lunge poliquin-step-up petersen-step-up forward-step-down lateral-step-down box-step-up sl-glute-bridge prone-hip-ext cable-kickback-30 cable-donkey-kick quadruped-aw-hip-ext standing-cable-hip-ext bstance-rdl sl-rdl-kb landmine-sl-rdl cable-sl-rdl hip-airplane sl-ball-curl sl-hamstring-bridge sl-seated-leg-curl standing-cable-leg-curl cable-hip-abduction clamshell side-lying-abduction standing-aw-abduction side-lying-adduction cable-hip-adduction standing-aw-adduction sl-calf-raise-press sl-calf-step sl-back-ext single-leg-stand kb-1arm-press hk-pallof half-kneeling-cable-lift hk-cable-chop split-stance-cable-lift suitcase-march suitcase-carry bottoms-up-kb-carry kb-waiter-carry front-rack-kb-carry hk-bottoms-up-press side-plank side-plank-hip-dip side-plank-reach standing-cable-hip-ext")
    .split(/\s+/),
);

/** Moves whose pattern differs enough from the template to need their own text. */
const OVERRIDE: Record<string, Partial<Tpl>> = {
  "captains-chair-knee-raise": {
    where: "The lower abs, below the belly button. The hip flexors help but should not be the main burn.",
    checks: [
      "Lifting the knees, curl the pelvis up so the belt line rolls toward your ribs. The lower belly tightens like a zipper.",
      "At the top, hold 1 second. The lower abs are hard; the back stays against the pad.",
      "Lowering slowly, the lower abs stay on until the knees are almost straight down.",
    ],
  },
  "seated-db-calf": {
    where: "The lower calf (soleus) just above the Achilles, with the knee bent.",
    checks: [
      "Pressing up through the ball of the foot with the knees bent, the lower calf burns deeper than a standing raise.",
      "Hold the top for 1 second. The lower calf is hard.",
      "Lowering slowly, the calf stretches deeply at the bottom.",
    ],
  },
  "machine-hip-abduction": {
    where: "The side and upper glutes (glute medius), on the outer hip beneath the belt line.",
    checks: [
      "Pushing the knees apart, the outer hips tighten like the glute is being pinched in from the side.",
      "At the widest point, hold 1 second. A hand on the outer hip feels it flex.",
      "Returning slowly, the outer hips stay loaded and the pads do not slam.",
    ],
  },
  "incline-pushup-plus": {
    where: "The serratus on the side of the ribs under the armpit, with the chest helping on the way down.",
    checks: [
      "After the arms are straight, push the upper back toward the ceiling a little more. The side of the ribs under the armpit tightens.",
      "At the top, the shoulder blades are spread wide and the area under the armpit is firm.",
      "Returning down, the serratus lets the shoulder blades slide back slowly.",
    ],
  },
  "frog-pump": {
    where: "The glutes, the large muscle across the buttocks, burning quickly with short, fast reps.",
    checks: [
      "Pressing the hips up with the knees out and the soles together, the buttocks squeeze tightly.",
      "At the top, squeeze hard for 1 second. A hand on the glute feels it harden.",
      "The low back stays flat and the hamstrings stay quiet.",
    ],
  },
};

export function activationFor(id: string): Activation | undefined {
  const key = MAP[id];
  const tpl = key ? T[key] : undefined;
  if (!tpl) return undefined;
  const one = ONE_SIDED.has(id);
  const S = one ? "working-side " : "";
  const fill = (s: string) => s.replace(/\{S\}/g, S);
  const o = OVERRIDE[id] ?? {};
  const base = { ...tpl, ...o };
  const checks = base.checks!.map(fill);
  if (one) checks.push("Compare both sides: the working side should feel at least as strong as the other. If one side is quiet, slow down and lower the load on that side before adding more.");
  return { where: fill(base.where!), checks, wrong: fill(base.wrong!), fix: fill(base.fix!) };
}
