import { useState, useEffect, useRef } from "react";

// ─── Google Fonts ───────────────────────────────────────────────────────────
const fontLink = document.createElement("link");
fontLink.rel = "stylesheet";
fontLink.href = "https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,700;0,900;1,700&family=DM+Sans:wght@300;400;500;600&family=DM+Mono:wght@400;500&display=swap";
document.head.appendChild(fontLink);

// ─── Constants ───────────────────────────────────────────────────────────────
const RED = "#E5272A";
const DARK = "#0A0A0A";
const CARD = "#141414";
const BORDER = "#232323";
const MUTED = "#6B6B6B";
const WHITE = "#F5F5F5";

const QUESTIONS = [
  {
    id: "goal",
    text: "What's your primary health goal?",
    sub: "This shapes your entire Nutrition Score",
    options: [
      { value: "heart", label: "Heart health", icon: "♥" },
      { value: "weight", label: "Weight loss", icon: "⚖" },
      { value: "muscle", label: "Muscle & protein", icon: "💪" },
      { value: "glucose", label: "Blood glucose control", icon: "📊" },
    ],
  },
  {
    id: "milk",
    text: "Which milk do you currently use most?",
    sub: "Be honest — no judgment here",
    options: [
      { value: "oat_sweet", label: "Oat milk (regular)", icon: "🌾" },
      { value: "oat_unsweet", label: "Oat milk (unsweetened)", icon: "🌾" },
      { value: "almond", label: "Almond milk", icon: "🌰" },
      { value: "soy", label: "Soy milk", icon: "🫘" },
      { value: "cow", label: "Cow's milk", icon: "🥛" },
      { value: "coconut", label: "Coconut milk", icon: "🥥" },
    ],
  },
  {
    id: "protein",
    text: "How much protein do you get daily?",
    sub: "Plant milks vary wildly — this matters",
    options: [
      { value: "low", label: "Not enough — I'm not sure", icon: "?" },
      { value: "some", label: "Some, from food", icon: "🥗" },
      { value: "targeted", label: "I actively track protein", icon: "🎯" },
    ],
  },
  {
    id: "carb",
    text: "How do you feel about carbs & sugar?",
    sub: "This affects your hidden sugar risk score",
    options: [
      { value: "sensitive", label: "Very sensitive — I watch them closely", icon: "⚠️" },
      { value: "moderate", label: "Somewhat — I'm aware", icon: "👁" },
      { value: "relaxed", label: "Not a priority for me", icon: "😌" },
    ],
  },
  {
    id: "priority",
    text: "When you choose a milk, what matters most?",
    sub: "Honest answers generate more accurate scores",
    options: [
      { value: "taste", label: "Taste & texture", icon: "😋" },
      { value: "health", label: "Health & ingredients", icon: "🔬" },
      { value: "cost", label: "Price & convenience", icon: "💰" },
      { value: "environment", label: "Environmental impact", icon: "🌱" },
    ],
  },
];

// ─── Scoring Engine ──────────────────────────────────────────────────────────
const BASE_MILK_SCORES = {
  soy:        { protein: 90, sugar: 85, ingredients: 88, calories: 80, micronutrients: 85 },
  oat_unsweet:{ protein: 50, sugar: 75, ingredients: 72, calories: 70, micronutrients: 68 },
  oat_sweet:  { protein: 45, sugar: 35, ingredients: 55, calories: 55, micronutrients: 60 },
  almond:     { protein: 35, sugar: 70, ingredients: 75, calories: 85, micronutrients: 65 },
  coconut:    { protein: 25, sugar: 50, ingredients: 55, calories: 40, micronutrients: 40 },
  cow:        { protein: 80, sugar: 65, ingredients: 60, calories: 65, micronutrients: 82 },
};

const WEIGHTS = { protein: 0.25, sugar: 0.25, ingredients: 0.20, calories: 0.15, micronutrients: 0.15 };

function computeScore(answers) {
  const base = BASE_MILK_SCORES[answers.milk] || BASE_MILK_SCORES["oat_sweet"];
  let adj = { ...base };

  // Goal adjustments
  if (answers.goal === "muscle" && answers.milk !== "soy" && answers.milk !== "cow") adj.protein -= 12;
  if (answers.goal === "glucose" && (answers.milk === "oat_sweet" || answers.milk === "oat_unsweet")) adj.sugar -= 10;
  if (answers.goal === "weight" && answers.milk === "coconut") adj.calories -= 15;
  if (answers.goal === "heart" && answers.milk === "soy") adj.ingredients += 8;

  // Carb sensitivity
  if (answers.carb === "sensitive" && answers.milk === "oat_sweet") adj.sugar -= 15;
  if (answers.carb === "sensitive" && answers.milk === "oat_unsweet") adj.sugar -= 5;

  // Protein tracking
  if (answers.protein === "targeted" && (answers.milk === "almond" || answers.milk === "coconut")) adj.protein -= 10;
  if (answers.protein === "low") adj.protein -= 5;

  // Priority mismatch penalty
  if (answers.priority === "taste" && answers.goal !== "weight") adj.ingredients -= 5;

  // Clamp
  Object.keys(adj).forEach(k => { adj[k] = Math.max(20, Math.min(100, Math.round(adj[k]))); });

  const total = Math.round(
    adj.protein * WEIGHTS.protein +
    adj.sugar * WEIGHTS.sugar +
    adj.ingredients * WEIGHTS.ingredients +
    adj.calories * WEIGHTS.calories +
    adj.micronutrients * WEIGHTS.micronutrients
  );

  return { components: adj, total };
}

function getIdealMilk(answers) {
  const milks = {
    heart: { name: "Unsweetened Soy Milk", reason: "Complete protein + LDL-lowering evidence (AHA-endorsed)" },
    weight: { name: "Unsweetened Almond Milk", reason: "Lowest calorie density with acceptable micronutrient profile" },
    muscle: { name: "Soy Milk", reason: "Only plant milk with complete amino acid profile" },
    glucose: { name: "Unsweetened Almond Milk", reason: "Near-zero net carbs — minimal glycaemic impact" },
  };
  return milks[answers.goal] || milks["heart"];
}

function getRiskAreas(answers, score) {
  const risks = [];
  if (score.components.protein < 55) risks.push({ label: "Low protein intake", detail: "Your current milk contributes minimal complete protein" });
  if (score.components.sugar < 60) risks.push({ label: "Hidden sugar exposure", detail: "Sweetened milks add 7–12g of added sugar per serving" });
  if (answers.priority === "taste" && answers.goal === "weight") risks.push({ label: "Goal-behaviour mismatch", detail: "Taste-first choices are misaligned with your weight goal" });
  if (score.components.micronutrients < 65) risks.push({ label: "Micronutrient gaps", detail: "Insufficient calcium and vitamin D fortification" });
  return risks;
}

function getScoreLabel(score) {
  if (score >= 80) return { label: "Excellent", color: "#22C55E" };
  if (score >= 60) return { label: "Good — improvable", color: "#F59E0B" };
  return { label: "Needs optimisation", color: RED };
}

// ─── Components ──────────────────────────────────────────────────────────────

function AnimatedNumber({ target, duration = 1800 }) {
  const [display, setDisplay] = useState(0);
  useEffect(() => {
    let start = null;
    const step = (ts) => {
      if (!start) start = ts;
      const progress = Math.min((ts - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(eased * target));
      if (progress < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }, [target, duration]);
  return <span>{display}</span>;
}

function ScoreRing({ score }) {
  const { color } = getScoreLabel(score);
  const circumference = 2 * Math.PI * 54;
  const [offset, setOffset] = useState(circumference);
  useEffect(() => {
    const t = setTimeout(() => setOffset(circumference * (1 - score / 100)), 200);
    return () => clearTimeout(t);
  }, [score, circumference]);

  return (
    <div style={{ position: "relative", width: 160, height: 160, margin: "0 auto" }}>
      <svg width="160" height="160" style={{ transform: "rotate(-90deg)" }}>
        <circle cx="80" cy="80" r="54" fill="none" stroke={BORDER} strokeWidth="10" />
        <circle
          cx="80" cy="80" r="54" fill="none"
          stroke={color} strokeWidth="10"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{ transition: "stroke-dashoffset 1.8s cubic-bezier(0.34,1.56,0.64,1)" }}
        />
      </svg>
      <div style={{
        position: "absolute", inset: 0, display: "flex",
        flexDirection: "column", alignItems: "center", justifyContent: "center"
      }}>
        <div style={{ fontFamily: "Playfair Display", fontSize: 38, fontWeight: 900, color: WHITE, lineHeight: 1 }}>
          <AnimatedNumber target={score} />
        </div>
        <div style={{ fontFamily: "DM Mono", fontSize: 11, color: MUTED, marginTop: 2 }}>/100</div>
      </div>
    </div>
  );
}

function ScoreBar({ label, value, delay = 0 }) {
  const [width, setWidth] = useState(0);
  const { color } = getScoreLabel(value);
  useEffect(() => {
    const t = setTimeout(() => setWidth(value), 300 + delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontFamily: "DM Sans", fontSize: 13, color: MUTED, textTransform: "uppercase", letterSpacing: "0.06em" }}>{label}</span>
        <span style={{ fontFamily: "DM Mono", fontSize: 13, color: WHITE }}>{value}</span>
      </div>
      <div style={{ height: 6, background: BORDER, borderRadius: 3, overflow: "hidden" }}>
        <div style={{
          height: "100%", borderRadius: 3, background: color,
          width: `${width}%`,
          transition: "width 1.2s cubic-bezier(0.34,1.56,0.64,1)"
        }} />
      </div>
    </div>
  );
}

// ─── SCREENS ─────────────────────────────────────────────────────────────────

function EntryScreen({ onStart }) {
  return (
    <div style={{ textAlign: "center", padding: "60px 24px 48px" }}>
      <div style={{
        display: "inline-block", fontFamily: "DM Mono", fontSize: 11,
        color: RED, letterSpacing: "0.15em", textTransform: "uppercase",
        border: `1px solid ${RED}`, padding: "4px 12px", borderRadius: 2, marginBottom: 32
      }}>
        PreventionPlus × Nutrition Score™
      </div>
      <h1 style={{
        fontFamily: "Playfair Display", fontSize: "clamp(32px, 8vw, 52px)",
        fontWeight: 900, color: WHITE, lineHeight: 1.1, marginBottom: 20, maxWidth: 500, margin: "0 auto 20px"
      }}>
        Most people choose the wrong milk for their body.
      </h1>
      <p style={{ fontFamily: "DM Sans", fontSize: 16, color: MUTED, marginBottom: 8 }}>
        Find yours in 30 seconds.
      </p>
      <p style={{ fontFamily: "DM Sans", fontSize: 13, color: "#444", marginBottom: 40 }}>
        5 questions · Personalised score · Physician-reviewed
      </p>
      <button
        onClick={onStart}
        style={{
          background: RED, color: WHITE, border: "none",
          fontFamily: "DM Sans", fontWeight: 600, fontSize: 16,
          padding: "16px 40px", borderRadius: 4, cursor: "pointer",
          letterSpacing: "0.02em", width: "100%", maxWidth: 340,
          transition: "opacity 0.2s"
        }}
        onMouseOver={e => e.target.style.opacity = 0.85}
        onMouseOut={e => e.target.style.opacity = 1}
      >
        Take the Quiz →
      </button>
      <p style={{ fontFamily: "DM Sans", fontSize: 12, color: "#333", marginTop: 16 }}>
        "Your result may surprise you"
      </p>
    </div>
  );
}

function QuizScreen({ onComplete }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState({});
  const [selected, setSelected] = useState(null);
  const [animating, setAnimating] = useState(false);
  const q = QUESTIONS[step];
  const progress = ((step) / QUESTIONS.length) * 100;

  const handleSelect = (value) => {
    if (animating) return;
    setSelected(value);
    setAnimating(true);
    setTimeout(() => {
      const next = { ...answers, [q.id]: value };
      setAnswers(next);
      if (step < QUESTIONS.length - 1) {
        setStep(step + 1);
        setSelected(null);
        setAnimating(false);
      } else {
        onComplete(next);
      }
    }, 400);
  };

  return (
    <div style={{ padding: "0 24px 48px" }}>
      {/* Progress */}
      <div style={{ marginBottom: 36 }}>
        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontFamily: "DM Mono", fontSize: 11, color: MUTED }}>Q{step + 1} of {QUESTIONS.length}</span>
          <span style={{ fontFamily: "DM Mono", fontSize: 11, color: RED }}>{Math.round(progress + 20)}%</span>
        </div>
        <div style={{ height: 3, background: BORDER, borderRadius: 2 }}>
          <div style={{
            height: "100%", background: RED, borderRadius: 2,
            width: `${progress + 20}%`, transition: "width 0.5s ease"
          }} />
        </div>
      </div>

      {/* Question */}
      <div style={{ marginBottom: 32 }}>
        <h2 style={{
          fontFamily: "Playfair Display", fontSize: "clamp(22px, 5vw, 30px)",
          fontWeight: 700, color: WHITE, lineHeight: 1.2, marginBottom: 8
        }}>
          {q.text}
        </h2>
        <p style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED }}>{q.sub}</p>
      </div>

      {/* Options */}
      <div style={{
        display: "grid",
        gridTemplateColumns: q.options.length > 4 ? "1fr 1fr" : "1fr",
        gap: 10
      }}>
        {q.options.map(opt => {
          const isSelected = selected === opt.value;
          return (
            <button
              key={opt.value}
              onClick={() => handleSelect(opt.value)}
              style={{
                background: isSelected ? RED : CARD,
                border: `1px solid ${isSelected ? RED : BORDER}`,
                borderRadius: 6, padding: "14px 16px",
                cursor: "pointer", textAlign: "left",
                display: "flex", alignItems: "center", gap: 12,
                transition: "all 0.2s",
                transform: isSelected ? "scale(0.98)" : "scale(1)"
              }}
            >
              <span style={{ fontSize: 20 }}>{opt.icon}</span>
              <span style={{
                fontFamily: "DM Sans", fontSize: 14, fontWeight: 500,
                color: isSelected ? WHITE : "#C0C0C0"
              }}>{opt.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LoadingScreen({ onDone }) {
  const [phase, setPhase] = useState(0);
  const phases = [
    "Analysing protein adequacy…",
    "Evaluating sugar exposure…",
    "Cross-referencing ingredient quality…",
    "Calculating your Nutrition Score…",
  ];
  useEffect(() => {
    const intervals = phases.map((_, i) =>
      setTimeout(() => setPhase(i), i * 700)
    );
    const done = setTimeout(onDone, phases.length * 700 + 600);
    return () => { intervals.forEach(clearTimeout); clearTimeout(done); };
  }, []);

  return (
    <div style={{ padding: "80px 24px", textAlign: "center" }}>
      <div style={{
        width: 56, height: 56, border: `3px solid ${BORDER}`,
        borderTop: `3px solid ${RED}`, borderRadius: "50%",
        animation: "spin 0.8s linear infinite", margin: "0 auto 40px"
      }} />
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      <p style={{
        fontFamily: "DM Sans", fontSize: 16, color: WHITE, minHeight: 28,
        transition: "opacity 0.3s"
      }}>
        {phases[phase]}
      </p>
      <p style={{ fontFamily: "DM Mono", fontSize: 11, color: MUTED, marginTop: 8, letterSpacing: "0.1em" }}>
        PHYSICIAN-REVIEWED ALGORITHM
      </p>
    </div>
  );
}

function ScoreRevealScreen({ score, answers, onContinue }) {
  const { label, color } = getScoreLabel(score.total);
  const ideal = getIdealMilk(answers);

  return (
    <div style={{ padding: "40px 24px 48px", textAlign: "center" }}>
      <div style={{
        fontFamily: "DM Mono", fontSize: 11, color: MUTED,
        letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 28
      }}>
        Your Nutrition Score™
      </div>

      <ScoreRing score={score.total} />

      <div style={{
        display: "inline-block", marginTop: 16, marginBottom: 28,
        fontFamily: "DM Sans", fontSize: 13, fontWeight: 600,
        color, background: `${color}18`, border: `1px solid ${color}40`,
        padding: "4px 14px", borderRadius: 20
      }}>
        {label}
      </div>

      <div style={{
        background: CARD, border: `1px solid ${BORDER}`,
        borderRadius: 8, padding: 20, marginBottom: 24, textAlign: "left"
      }}>
        <div style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED, letterSpacing: "0.1em", marginBottom: 10 }}>
          YOUR IDEAL MILK
        </div>
        <div style={{ fontFamily: "Playfair Display", fontSize: 22, fontWeight: 700, color: WHITE, marginBottom: 6 }}>
          {ideal.name}
        </div>
        <div style={{ fontFamily: "DM Sans", fontSize: 13, color: MUTED, lineHeight: 1.5 }}>
          {ideal.reason}
        </div>
      </div>

      <button
        onClick={onContinue}
        style={{
          background: RED, color: WHITE, border: "none",
          fontFamily: "DM Sans", fontWeight: 600, fontSize: 15,
          padding: "15px 32px", borderRadius: 4, cursor: "pointer",
          width: "100%", letterSpacing: "0.02em"
        }}
      >
        See Your Full Report →
      </button>
    </div>
  );
}

function ReportScreen({ score, answers, onContinue }) {
  const ideal = getIdealMilk(answers);
  const risks = getRiskAreas(answers, score);
  const mismatch = answers.priority === "taste" && answers.goal === "weight";

  const fixes = [
    answers.milk === "oat_sweet"
      ? "Switch from sweetened oat milk → unsweetened soy milk"
      : answers.milk === "coconut"
      ? "Switch from coconut milk → unsweetened almond or soy milk"
      : "Look for calcium + vitamin D fortification on your label",
    "Check the ingredient list: added sugar should be ≤ 2g per serving",
    "Choose a milk with ≥ 6g of protein per serving",
  ];

  return (
    <div style={{ padding: "32px 24px 60px" }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <div style={{ fontFamily: "DM Mono", fontSize: 10, color: RED, letterSpacing: "0.12em", marginBottom: 10 }}>
          PERSONALISED REPORT
        </div>
        <h1 style={{ fontFamily: "Playfair Display", fontSize: 28, fontWeight: 900, color: WHITE, lineHeight: 1.15, marginBottom: 6 }}>
          Your Ideal Milk:<br />{ideal.name}
        </h1>
        <div style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED }}>
          Score: <span style={{ color: WHITE, fontWeight: 600 }}>{score.total}/100</span> · {getScoreLabel(score.total).label}
        </div>
      </div>

      {/* Section 2 — Why */}
      <Section title="Why This Matches You">
        <p style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED, lineHeight: 1.7 }}>
          {answers.goal === "heart" && "You prioritised heart health. Soy milk provides complete protein and has evidence for lowering LDL cholesterol, supported by the American Heart Association."}
          {answers.goal === "weight" && "You prioritised weight loss. Unsweetened almond milk delivers the lowest calorie load per serving while providing a moderate micronutrient profile — ideal for caloric restriction without sacrificing nutrition."}
          {answers.goal === "muscle" && "You prioritised muscle and protein. Soy milk is the only plant-based milk containing all nine essential amino acids — a complete protein equivalent to cow's milk."}
          {answers.goal === "glucose" && "You prioritised blood glucose control. Unsweetened almond milk has a near-zero net carbohydrate load, making it the lowest glycaemic index option among common plant milks."}
        </p>
      </Section>

      {/* Section 3 — Risk Areas */}
      {risks.length > 0 && (
        <Section title="Your Risk Areas">
          {risks.map((r, i) => (
            <div key={i} style={{
              display: "flex", gap: 12, alignItems: "flex-start",
              padding: "12px 0", borderBottom: i < risks.length - 1 ? `1px solid ${BORDER}` : "none"
            }}>
              <span style={{ color: "#F59E0B", fontSize: 16, marginTop: 1 }}>⚠</span>
              <div>
                <div style={{ fontFamily: "DM Sans", fontSize: 14, color: WHITE, fontWeight: 500, marginBottom: 2 }}>
                  {r.label}
                </div>
                <div style={{ fontFamily: "DM Sans", fontSize: 13, color: MUTED }}>{r.detail}</div>
              </div>
            </div>
          ))}
        </Section>
      )}

      {/* Section 4 — Fixes */}
      <Section title="Simple Fixes">
        {fixes.map((f, i) => (
          <div key={i} style={{
            display: "flex", gap: 10, padding: "10px 0",
            borderBottom: i < fixes.length - 1 ? `1px solid ${BORDER}` : "none"
          }}>
            <span style={{ color: RED, fontFamily: "DM Mono", fontSize: 13, minWidth: 20 }}>0{i + 1}</span>
            <span style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED, lineHeight: 1.5 }}>{f}</span>
          </div>
        ))}
      </Section>

      {/* Section 5 — Score Breakdown */}
      <Section title="Score Breakdown">
        <ScoreBar label="Protein adequacy" value={score.components.protein} delay={0} />
        <ScoreBar label="Added sugar" value={score.components.sugar} delay={100} />
        <ScoreBar label="Ingredient quality" value={score.components.ingredients} delay={200} />
        <ScoreBar label="Calorie alignment" value={score.components.calories} delay={300} />
        <ScoreBar label="Micronutrients" value={score.components.micronutrients} delay={400} />
      </Section>

      {/* Section 6 — Behaviour Gap */}
      {mismatch && (
        <Section title="Behaviour Gap">
          <div style={{
            background: `${RED}12`, border: `1px solid ${RED}30`,
            borderRadius: 6, padding: 16
          }}>
            <p style={{ fontFamily: "DM Sans", fontSize: 14, color: WHITE, lineHeight: 1.6, margin: 0 }}>
              You're choosing based on <span style={{ color: RED, fontWeight: 600 }}>taste</span>, but your goal is <span style={{ color: RED, fontWeight: 600 }}>weight loss</span>. This mismatch is directly lowering your Nutrition Score.
            </p>
          </div>
        </Section>
      )}

      {/* Section 7 — CTA */}
      <div style={{
        background: CARD, border: `1px solid ${BORDER}`,
        borderRadius: 8, padding: 24, textAlign: "center", marginTop: 12
      }}>
        <div style={{ fontFamily: "DM Mono", fontSize: 11, color: MUTED, letterSpacing: "0.1em", marginBottom: 12 }}>
          WHAT ACTUALLY MOVES YOUR SCORE
        </div>
        <p style={{ fontFamily: "Playfair Display", fontSize: 20, fontWeight: 700, color: WHITE, marginBottom: 8 }}>
          "Tracking daily intake is what improves your score."
        </p>
        <p style={{ fontFamily: "DM Sans", fontSize: 13, color: MUTED, marginBottom: 24 }}>
          Scan your milk · See instant score impact · Track your nutrition in real time
        </p>
        <button
          onClick={onContinue}
          style={{
            background: RED, color: WHITE, border: "none",
            fontFamily: "DM Sans", fontWeight: 600, fontSize: 15,
            padding: "15px 32px", borderRadius: 4, cursor: "pointer",
            width: "100%", letterSpacing: "0.02em", marginBottom: 12
          }}
        >
          Download PreventionPlus →
        </button>
        <button
          onClick={onContinue}
          style={{
            background: "transparent", color: MUTED, border: `1px solid ${BORDER}`,
            fontFamily: "DM Sans", fontSize: 13,
            padding: "12px 24px", borderRadius: 4, cursor: "pointer", width: "100%"
          }}
        >
          See how the app works first
        </button>
      </div>
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div style={{ marginBottom: 28 }}>
      <div style={{
        fontFamily: "DM Mono", fontSize: 10, color: MUTED,
        letterSpacing: "0.12em", textTransform: "uppercase", marginBottom: 14,
        paddingBottom: 10, borderBottom: `1px solid ${BORDER}`
      }}>
        {title}
      </div>
      {children}
    </div>
  );
}

function OnboardingScreen({ score, onRestart }) {
  const [screen, setScreen] = useState(0);

  const screens = [
    {
      tag: "WELCOME BACK",
      title: `We calculated your Nutrition Score: ${score.total}`,
      body: "Your personalised baseline is ready. Let's improve it.",
      cta: "Get started →",
      visual: (
        <div style={{ textAlign: "center", padding: "24px 0" }}>
          <ScoreRing score={score.total} />
        </div>
      )
    },
    {
      tag: "YOUR TARGET",
      title: "Let's improve it to 80+",
      body: `You're ${80 - score.total > 0 ? 80 - score.total : 0} points from Excellent. Most users reach it in 3 weeks of daily tracking.`,
      cta: "Show me how →",
      visual: (
        <div style={{ padding: "20px 0" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "Playfair Display", fontSize: 32, fontWeight: 900, color: RED }}>{score.total}</div>
              <div style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED }}>NOW</div>
            </div>
            <div style={{ flex: 1, height: 2, background: `linear-gradient(to right, ${RED}, #22C55E)`, margin: "0 16px" }} />
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: "Playfair Display", fontSize: 32, fontWeight: 900, color: "#22C55E" }}>80+</div>
              <div style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED }}>TARGET</div>
            </div>
          </div>
        </div>
      )
    },
    {
      tag: "CORE FEATURE",
      title: "Scan your first product",
      body: "Point your camera at any barcode. Get an instant Nutrition Score impact — in under 2 seconds.",
      cta: "Scan now →",
      visual: (
        <div style={{
          background: CARD, border: `1px solid ${BORDER}`, borderRadius: 12,
          padding: 24, margin: "16px 0", textAlign: "center"
        }}>
          <div style={{ fontSize: 48, marginBottom: 8 }}>📸</div>
          <div style={{
            fontFamily: "DM Mono", fontSize: 11, color: MUTED,
            letterSpacing: "0.1em", marginBottom: 16
          }}>POINT AT ANY BARCODE</div>
          <div style={{
            background: `${RED}15`, border: `2px dashed ${RED}50`,
            borderRadius: 8, padding: 20, display: "flex",
            alignItems: "center", justifyContent: "center"
          }}>
            <div style={{ fontFamily: "DM Sans", fontSize: 13, color: RED }}>Barcode area</div>
          </div>
        </div>
      )
    },
    {
      tag: "INSTANT RESULT",
      title: "See your score impact instantly",
      body: "Every scan shows protein, sugar, and exactly how this product moves your Nutrition Score.",
      cta: "Next →",
      visual: (
        <div style={{
          background: CARD, border: `1px solid ${BORDER}`, borderRadius: 10,
          padding: 20, margin: "16px 0"
        }}>
          <div style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED, letterSpacing: "0.1em", marginBottom: 14 }}>
            SCAN RESULT
          </div>
          {[
            { label: "Protein", value: "8g", good: true },
            { label: "Added Sugar", value: "0g", good: true },
            { label: "Score Impact", value: "+6 pts", good: true },
          ].map(item => (
            <div key={item.label} style={{
              display: "flex", justifyContent: "space-between",
              padding: "10px 0", borderBottom: `1px solid ${BORDER}`
            }}>
              <span style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED }}>{item.label}</span>
              <span style={{ fontFamily: "DM Mono", fontSize: 14, color: item.good ? "#22C55E" : RED, fontWeight: 600 }}>
                {item.value}
              </span>
            </div>
          ))}
        </div>
      )
    },
    {
      tag: "THE HABIT LOOP",
      title: "Track 3 days → See your full profile",
      body: "Three days of scanning unlocks your complete nutrition breakdown — and your first score improvement.",
      cta: "Start my 3-day reset →",
      isLast: true,
      visual: (
        <div style={{ padding: "12px 0" }}>
          {[
            { day: "Day 1", label: "Baseline scan", icon: "📸" },
            { day: "Day 2", label: "Pattern detected", icon: "📊" },
            { day: "Day 3", label: "Score updated", icon: "🎯" },
          ].map((item, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 14,
              padding: "14px 0", borderBottom: i < 2 ? `1px solid ${BORDER}` : "none"
            }}>
              <div style={{
                width: 40, height: 40, borderRadius: "50%",
                background: `${RED}20`, border: `1px solid ${RED}40`,
                display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18
              }}>{item.icon}</div>
              <div>
                <div style={{ fontFamily: "DM Mono", fontSize: 10, color: RED, letterSpacing: "0.08em" }}>{item.day}</div>
                <div style={{ fontFamily: "DM Sans", fontSize: 14, color: WHITE }}>{item.label}</div>
              </div>
            </div>
          ))}
        </div>
      )
    },
  ];

  const s = screens[screen];
  const isLast = screen === screens.length - 1;

  return (
    <div style={{ padding: "32px 24px 48px" }}>
      {/* Progress dots */}
      <div style={{ display: "flex", gap: 6, marginBottom: 32, justifyContent: "center" }}>
        {screens.map((_, i) => (
          <div key={i} style={{
            width: i === screen ? 24 : 6, height: 6,
            borderRadius: 3, background: i === screen ? RED : BORDER,
            transition: "all 0.3s ease"
          }} />
        ))}
      </div>

      <div style={{
        fontFamily: "DM Mono", fontSize: 10, color: RED,
        letterSpacing: "0.14em", marginBottom: 12
      }}>
        {s.tag}
      </div>

      <h2 style={{
        fontFamily: "Playfair Display", fontSize: "clamp(22px, 5vw, 28px)",
        fontWeight: 700, color: WHITE, lineHeight: 1.2, marginBottom: 12
      }}>
        {s.title}
      </h2>
      <p style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED, lineHeight: 1.6, marginBottom: 4 }}>
        {s.body}
      </p>

      {s.visual}

      <button
        onClick={() => isLast ? onRestart() : setScreen(screen + 1)}
        style={{
          background: RED, color: WHITE, border: "none",
          fontFamily: "DM Sans", fontWeight: 600, fontSize: 15,
          padding: "15px 32px", borderRadius: 4, cursor: "pointer",
          width: "100%", letterSpacing: "0.02em", marginTop: 8
        }}
      >
        {isLast ? "Restart Demo →" : s.cta}
      </button>

      {!isLast && (
        <button
          onClick={() => setScreen(screen + 1)}
          style={{
            background: "transparent", color: MUTED, border: "none",
            fontFamily: "DM Sans", fontSize: 13, padding: "12px",
            cursor: "pointer", width: "100%", marginTop: 4
          }}
        >
          Skip
        </button>
      )}
    </div>
  );
}

// ─── Email Gate Screen ────────────────────────────────────────────────────────
function EmailGateScreen({ score, answers, onContinue }) {
  const [firstName, setFirstName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [focused, setFocused] = useState(null);
  const ideal = getIdealMilk(answers);
  const { label, color } = getScoreLabel(score.total);

  const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

  const handleSubmit = () => {
    if (!firstName.trim()) { setError("Please enter your first name."); return; }
    if (!isValidEmail(email)) { setError("Please enter a valid email address."); return; }
    setError("");
    setSubmitted(true);
  };

  const handleContinue = () => onContinue(email || null);

  if (submitted) {
    return (
      <div style={{ padding: "60px 24px 48px", textAlign: "center" }}>
        {/* Checkmark animation */}
        <div style={{
          width: 64, height: 64, borderRadius: "50%",
          background: `#22C55E18`, border: `2px solid #22C55E`,
          display: "flex", alignItems: "center", justifyContent: "center",
          margin: "0 auto 28px", fontSize: 26
        }}>✓</div>

        <h2 style={{
          fontFamily: "Playfair Display", fontSize: 26, fontWeight: 700,
          color: WHITE, lineHeight: 1.2, marginBottom: 12
        }}>
          Your report is on its way, {firstName}.
        </h2>
        <p style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED, lineHeight: 1.6, marginBottom: 32 }}>
          Check <span style={{ color: WHITE }}>{email}</span> for your personalised
          Nutrition Score report + 3-day reset plan. Open it on any device.
        </p>

        {/* What they're getting */}
        <div style={{
          background: CARD, border: `1px solid ${BORDER}`,
          borderRadius: 8, padding: 20, textAlign: "left", marginBottom: 32
        }}>
          <div style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED, letterSpacing: "0.1em", marginBottom: 14 }}>
            ARRIVING IN YOUR INBOX
          </div>
          {[
            { icon: "📊", label: `Your Nutrition Score: ${score.total}/100` },
            { icon: "🥛", label: `Your ideal milk: ${ideal.name}` },
            { icon: "📋", label: "Full 7-section personalised report" },
            { icon: "🗓", label: "3-day nutrition reset plan" },
          ].map((item, i) => (
            <div key={i} style={{
              display: "flex", alignItems: "center", gap: 12,
              padding: "10px 0",
              borderBottom: i < 3 ? `1px solid ${BORDER}` : "none"
            }}>
              <span style={{ fontSize: 18 }}>{item.icon}</span>
              <span style={{ fontFamily: "DM Sans", fontSize: 14, color: WHITE }}>{item.label}</span>
            </div>
          ))}
        </div>

        <button
          onClick={handleContinue}
          style={{
            background: RED, color: WHITE, border: "none",
            fontFamily: "DM Sans", fontWeight: 600, fontSize: 15,
            padding: "15px 32px", borderRadius: 4, cursor: "pointer",
            width: "100%", letterSpacing: "0.02em"
          }}
        >
          Read Your Full Report Now →
        </button>
      </div>
    );
  }

  return (
    <div style={{ padding: "32px 24px 48px" }}>

      {/* Blurred report preview — the hook */}
      <div style={{ position: "relative", marginBottom: 28, borderRadius: 8, overflow: "hidden" }}>
        <div style={{
          background: CARD, border: `1px solid ${BORDER}`, borderRadius: 8, padding: 20,
          filter: "blur(3.5px)", userSelect: "none", pointerEvents: "none"
        }}>
          <div style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED, letterSpacing: "0.1em", marginBottom: 10 }}>
            PERSONALISED REPORT
          </div>
          <div style={{ fontFamily: "Playfair Display", fontSize: 22, fontWeight: 700, color: WHITE, marginBottom: 6 }}>
            Your Ideal Milk: {ideal.name}
          </div>
          <div style={{ fontFamily: "DM Sans", fontSize: 13, color: MUTED, marginBottom: 16 }}>
            Score: {score.total}/100 · {label}
          </div>
          {/* Fake score bars */}
          {["Protein adequacy", "Added sugar", "Ingredient quality"].map((l, i) => (
            <div key={i} style={{ marginBottom: 10 }}>
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                <span style={{ fontFamily: "DM Sans", fontSize: 12, color: MUTED }}>{l}</span>
                <span style={{ fontFamily: "DM Mono", fontSize: 12, color: WHITE }}>██</span>
              </div>
              <div style={{ height: 5, background: BORDER, borderRadius: 3 }}>
                <div style={{ height: "100%", borderRadius: 3, background: color, width: `${60 + i * 10}%` }} />
              </div>
            </div>
          ))}
        </div>

        {/* Overlay lock */}
        <div style={{
          position: "absolute", inset: 0,
          background: "linear-gradient(to bottom, rgba(10,10,10,0.3) 0%, rgba(10,10,10,0.85) 100%)",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-end",
          padding: 20, borderRadius: 8
        }}>
          <div style={{
            background: `${RED}20`, border: `1px solid ${RED}50`,
            borderRadius: 20, padding: "5px 14px", marginBottom: 8,
            fontFamily: "DM Mono", fontSize: 10, color: RED, letterSpacing: "0.1em"
          }}>
            🔒 YOUR FULL REPORT IS READY
          </div>
          <p style={{ fontFamily: "DM Sans", fontSize: 13, color: MUTED, textAlign: "center", margin: 0 }}>
            Enter your email to unlock all 7 sections
          </p>
        </div>
      </div>

      {/* Value prop */}
      <h2 style={{
        fontFamily: "Playfair Display", fontSize: 24, fontWeight: 700,
        color: WHITE, lineHeight: 1.2, marginBottom: 8
      }}>
        Unlock your personalised report
      </h2>
      <p style={{ fontFamily: "DM Sans", fontSize: 14, color: MUTED, lineHeight: 1.6, marginBottom: 6 }}>
        Get your full 7-section report + a <span style={{ color: WHITE }}>3-day nutrition reset plan</span> — free, physician-reviewed.
      </p>

      {/* Social proof */}
      <div style={{
        display: "flex", alignItems: "center", gap: 8, marginBottom: 28
      }}>
        <div style={{ display: "flex" }}>
          {["🟤", "🟡", "🔵"].map((c, i) => (
            <div key={i} style={{
              width: 22, height: 22, borderRadius: "50%",
              background: CARD, border: `2px solid ${DARK}`,
              fontSize: 11, display: "flex", alignItems: "center", justifyContent: "center",
              marginLeft: i > 0 ? -7 : 0
            }}>{c}</div>
          ))}
        </div>
        <span style={{ fontFamily: "DM Sans", fontSize: 12, color: MUTED }}>
          2,400+ people tracking their Nutrition Score
        </span>
      </div>

      {/* Form */}
      <div style={{ display: "flex", flexDirection: "column", gap: 12, marginBottom: 8 }}>
        <div>
          <label style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED, letterSpacing: "0.1em", display: "block", marginBottom: 6 }}>
            FIRST NAME
          </label>
          <input
            type="text"
            placeholder="e.g. Alex"
            value={firstName}
            onChange={e => { setFirstName(e.target.value); setError(""); }}
            onFocus={() => setFocused("name")}
            onBlur={() => setFocused(null)}
            style={{
              width: "100%", boxSizing: "border-box",
              background: CARD,
              border: `1px solid ${focused === "name" ? RED : error && !firstName.trim() ? RED : BORDER}`,
              borderRadius: 4, padding: "13px 14px",
              fontFamily: "DM Sans", fontSize: 15, color: WHITE,
              outline: "none", transition: "border-color 0.2s"
            }}
          />
        </div>
        <div>
          <label style={{ fontFamily: "DM Mono", fontSize: 10, color: MUTED, letterSpacing: "0.1em", display: "block", marginBottom: 6 }}>
            EMAIL ADDRESS
          </label>
          <input
            type="email"
            placeholder="you@email.com"
            value={email}
            onChange={e => { setEmail(e.target.value); setError(""); }}
            onFocus={() => setFocused("email")}
            onBlur={() => setFocused(null)}
            style={{
              width: "100%", boxSizing: "border-box",
              background: CARD,
              border: `1px solid ${focused === "email" ? RED : error && !isValidEmail(email) ? RED : BORDER}`,
              borderRadius: 4, padding: "13px 14px",
              fontFamily: "DM Sans", fontSize: 15, color: WHITE,
              outline: "none", transition: "border-color 0.2s"
            }}
          />
        </div>

        {error && (
          <div style={{ fontFamily: "DM Sans", fontSize: 12, color: RED, marginTop: -4 }}>
            {error}
          </div>
        )}

        <button
          onClick={handleSubmit}
          style={{
            background: RED, color: WHITE, border: "none",
            fontFamily: "DM Sans", fontWeight: 600, fontSize: 15,
            padding: "15px 32px", borderRadius: 4, cursor: "pointer",
            width: "100%", letterSpacing: "0.02em", marginTop: 4
          }}
        >
          Send My Report →
        </button>
      </div>

      {/* Privacy + skip */}
      <p style={{ fontFamily: "DM Sans", fontSize: 11, color: "#333", textAlign: "center", marginBottom: 8 }}>
        🔒 No spam. Unsubscribe anytime. HIPAA-conscious data handling.
      </p>
      <button
        onClick={() => onContinue(null)}
        style={{
          background: "transparent", color: "#3A3A3A", border: "none",
          fontFamily: "DM Sans", fontSize: 12, padding: "8px",
          cursor: "pointer", width: "100%", textDecoration: "underline",
          textDecorationColor: "#2A2A2A"
        }}
      >
        No thanks, view report without saving
      </button>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App() {
  const [phase, setPhase] = useState("entry"); // entry | quiz | loading | score | gate | report | onboarding
  const [answers, setAnswers] = useState({});
  const [score, setScore] = useState(null);
  const [capturedEmail, setCapturedEmail] = useState(null);
  const containerRef = useRef(null);

  const scrollTop = () => {
    if (containerRef.current) containerRef.current.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleQuizComplete = (ans) => {
    setAnswers(ans);
    setPhase("loading");
  };

  const handleLoadingDone = () => {
    const s = computeScore(answers);
    setScore(s);
    setPhase("score");
    scrollTop();
  };

  return (
    <div style={{
      background: DARK, minHeight: "100vh", fontFamily: "DM Sans",
      display: "flex", justifyContent: "center", alignItems: "flex-start"
    }}>
      <div
        ref={containerRef}
        style={{
          width: "100%", maxWidth: 480, minHeight: "100vh",
          background: DARK, borderLeft: `1px solid ${BORDER}`, borderRight: `1px solid ${BORDER}`,
          overflowY: "auto", position: "relative"
        }}
      >
        {/* Top Nav */}
        <div style={{
          padding: "20px 24px 0", display: "flex",
          justifyContent: "space-between", alignItems: "center", marginBottom: 8
        }}>
          <div style={{ fontFamily: "Playfair Display", fontWeight: 900, fontSize: 14, color: WHITE }}>
            Prevention<span style={{ color: RED }}>Plus</span>
          </div>
          {phase !== "entry" && (
            <div style={{
              fontFamily: "DM Mono", fontSize: 10, color: MUTED,
              letterSpacing: "0.08em", textTransform: "uppercase"
            }}>
              {phase === "quiz" ? "Quiz" : phase === "loading" ? "Analysing" :
               phase === "score" ? "Score" : phase === "gate" ? "Unlock" : phase === "report" ? "Report" : "App Preview"}
            </div>
          )}
        </div>

        {/* Screens */}
        {phase === "entry" && <EntryScreen onStart={() => setPhase("quiz")} />}
        {phase === "quiz" && <QuizScreen onComplete={handleQuizComplete} />}
        {phase === "loading" && <LoadingScreen onDone={handleLoadingDone} />}
        {phase === "score" && score && (
          <ScoreRevealScreen
            score={score} answers={answers}
            onContinue={() => { setPhase("gate"); scrollTop(); }}
          />
        )}
        {phase === "gate" && score && (
          <EmailGateScreen
            score={score} answers={answers}
            onContinue={(email) => { setCapturedEmail(email); setPhase("report"); scrollTop(); }}
          />
        )}
        {phase === "report" && score && (
          <ReportScreen
            score={score} answers={answers}
            onContinue={() => { setPhase("onboarding"); scrollTop(); }}
          />
        )}
        {phase === "onboarding" && score && (
          <OnboardingScreen
            score={score}
            onRestart={() => { setPhase("entry"); setAnswers({}); setScore(null); setCapturedEmail(null); scrollTop(); }}
          />
        )}

        {/* Footer */}
        <div style={{
          padding: "16px 24px", borderTop: `1px solid ${BORDER}`,
          fontFamily: "DM Sans", fontSize: 11, color: "#333", textAlign: "center"
        }}>
          Physician-led preventive cardiology · PreventionOnly™
        </div>
      </div>
    </div>
  );
}
