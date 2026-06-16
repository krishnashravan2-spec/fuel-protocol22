import { useState, useRef } from "react";

const DAYS = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
const REST_DAYS = [0, 6];

const EXERCISES = [
  "Push-ups","Pull-ups","Dips","Pike Push-ups","Diamond Push-ups",
  "Decline Push-ups","Incline Push-ups","Archer Push-ups","Wide Push-ups",
  "Squats","Lunges","Jump Squats","Bulgarian Split Squats","Glute Bridges",
  "Step-ups","Calf Raises","Box Jumps","Wall Sit",
  "Plank","Side Plank","Mountain Climbers","Leg Raises","Crunches",
  "Bicycle Crunches","Hollow Body Hold","Superman Hold",
  "Chin-ups","Inverted Rows","Australian Pull-ups","Dead Hang",
  "Burpees","Jumping Jacks","High Knees","Bear Crawls","Jump Rope",
  "Handstand Hold","L-Sit","Muscle-ups",
];

function CalorieRing({ target }) {
  return (
    <svg width="170" height="170" viewBox="0 0 170 170">
      <defs>
        <linearGradient id="ringGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f97316" />
          <stop offset="100%" stopColor="#fb923c" />
        </linearGradient>
      </defs>
      <circle cx="85" cy="85" r="72" fill="none" stroke="#1e1e2e" strokeWidth="14" />
      <circle cx="85" cy="85" r="72" fill="none" stroke="url(#ringGrad)" strokeWidth="14"
        strokeLinecap="round" strokeDasharray="452" strokeDashoffset="0"
        transform="rotate(-90 85 85)" style={{ transition: "stroke-dashoffset 1s ease" }} />
      <text x="85" y="78" textAnchor="middle" fill="#f9fafb" fontSize="26" fontWeight="800" fontFamily="Inter,sans-serif">{Math.round(target)}</text>
      <text x="85" y="98" textAnchor="middle" fill="#9ca3af" fontSize="12" fontFamily="Inter,sans-serif">kcal / day</text>
    </svg>
  );
}

function StatCard({ label, value, unit }) {
  return (
    <div style={{ background: "#1a1a2e", borderRadius: 14, padding: "16px", border: "1px solid #23233a" }}>
      <div style={{ fontSize: 10, color: "#9ca3af", letterSpacing: 2, marginBottom: 6 }}>{label}</div>
      <div style={{ fontSize: 26, fontWeight: 800, color: "#f9fafb", fontVariantNumeric: "tabular-nums" }}>{value}</div>
      <div style={{ fontSize: 11, color: "#6b7280", marginTop: 2 }}>{unit}</div>
    </div>
  );
}

function MacroBar({ label, grams, kcal, totalKcal, color }) {
  const pct = Math.round((kcal / totalKcal) * 100);
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
        <span style={{ fontSize: 13, fontWeight: 600, color: "#e5e7eb" }}>{label}</span>
        <span style={{ fontSize: 13, fontFamily: "monospace", color }}>
          {grams}g <span style={{ color: "#6b7280", fontSize: 11 }}>· {pct}%</span>
        </span>
      </div>
      <div style={{ height: 7, background: "#0f0f17", borderRadius: 4, overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: color, borderRadius: 4 }} />
      </div>
    </div>
  );
}

export default function App() {
  const [step, setStep] = useState(1);
  const [stats, setStats] = useState({ age: "", weight: "", height: "", gender: "male" });
  const [entries, setEntries] = useState([{ exercise: "", sets: "", reps: "", kg: "" }]);
  const [preview, setPreview] = useState(null);
  const [imgB64, setImgB64] = useState(null);
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const fileRef = useRef();

  const today = new Date();
  const dayIdx = today.getDay();
  const dayName = DAYS[dayIdx];
  const isRest = REST_DAYS.includes(dayIdx);

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    const r = new FileReader();
    r.onload = () => setImgB64(r.result.split(",")[1]);
    r.readAsDataURL(file);
  }

  function addRow() { setEntries([...entries, { exercise: "", sets: "", reps: "", kg: "" }]); }
  function removeRow(i) { setEntries(entries.filter((_, idx) => idx !== i)); }
  function updateRow(i, f, v) { const u = [...entries]; u[i][f] = v; setEntries(u); }

  async function calculate() {
    setLoading(true); setError("");
    try {
      const workout = entries.filter(e => e.exercise)
        .map(e => `${e.exercise}: ${e.sets}×${e.reps}${e.kg ? ` @${e.kg}kg` : ""}`)
        .join(", ");

      const prompt = `You are a sports nutritionist. Calculate for:
Age: ${stats.age}, Weight: ${stats.weight}kg, Height: ${stats.height}cm, Gender: ${stats.gender}
Day: ${dayName} (${isRest ? "REST DAY — no workout" : `Workout: ${workout || "general calisthenics"}`})

Return ONLY valid JSON, no markdown, no explanation:
{
  "bmr": number,
  "tdee": number,
  "calorie_target": number,
  "deficit": number,
  "protein_g": number,
  "carbs_g": number,
  "fat_g": number,
  "micros": {
    "potassium_mg": number,
    "magnesium_mg": number,
    "phosphorus_mg": number,
    "calcium_mg": number,
    "iron_mg": number,
    "zinc_mg": number,
    "vitamin_d_iu": number,
    "vitamin_b12_mcg": number,
    "vitamin_c_mg": number,
    "omega3_g": number
  },
  "tips": ["string","string","string"],
  "meals": ["string","string","string"]
}

Rules:
- BMR: Mifflin-St Jeor
- TDEE: sedentary on rest day, lightly active on workout day
- Calorie target: TDEE minus 350kcal (rest) or 400kcal (workout)
- Protein: 1.8g/kg on workout, 1.5g/kg on rest
- Micros: daily recommended amounts for this person
- Tips: recovery/rest tips tailored to the day
- Meals: South Indian food suggestions with rough macros in brackets`;

      const messages = imgB64
        ? [{ role: "user", content: [
            { type: "image", source: { type: "base64", media_type: "image/jpeg", data: imgB64 } },
            { type: "text", text: prompt }
          ]}]
        : [{ role: "user", content: prompt }];

      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "claude-sonnet-4-6", max_tokens: 1000, messages }),
      });
      const data = await res.json();
      const raw = data.content.map(i => i.text || "").join("").replace(/```json|```/g, "").trim();
      setResults(JSON.parse(raw));
      setStep(4);
    } catch {
      setError("Calculation failed da. Check your API key in .env and try again.");
    }
    setLoading(false);
  }

  const step1OK = stats.age && stats.weight && stats.height;
  const step3OK = isRest || entries.some(e => e.exercise && e.sets && e.reps);

  const s = { // shared styles
    card: { background: "#1a1a2e", borderRadius: 14, padding: 16, border: "1px solid #23233a", marginBottom: 12 },
    label: { fontSize: 10, color: "#9ca3af", letterSpacing: 2, marginBottom: 6, textTransform: "uppercase" },
    input: {
      background: "#0f0f17", border: "1px solid #374151", borderRadius: 8,
      color: "#f9fafb", padding: "10px 12px", fontSize: 15, outline: "none",
      width: "100%", fontFamily: "Inter,sans-serif"
    },
    bigInput: {
      background: "none", border: "none", outline: "none",
      color: "#f9fafb", fontSize: 28, fontWeight: 800, width: "100%",
    },
    btn: (active) => ({
      width: "100%", padding: 16, borderRadius: 12, border: "none", cursor: active ? "pointer" : "not-allowed",
      background: active ? "#f97316" : "#1e1e3f", color: active ? "#fff" : "#4b5563",
      fontSize: 15, fontWeight: 700, transition: "all 0.2s", marginTop: 8
    }),
    backBtn: {
      flex: 1, padding: 14, borderRadius: 12, border: "1px solid #374151",
      background: "none", color: "#9ca3af", fontSize: 14, fontWeight: 600, cursor: "pointer"
    },
  };

  return (
    <div style={{ minHeight: "100vh", background: "#0f0f17", color: "#f9fafb", fontFamily: "Inter,sans-serif", paddingBottom: 60 }}>

      {/* Header */}
      <div style={{ background: "#13131f", borderBottom: "1px solid #23233a", padding: "18px 20px", display: "flex", justifyContent: "space-between", alignItems: "center", position: "sticky", top: 0, zIndex: 10 }}>
        <div>
          <div style={{ fontSize: 10, letterSpacing: 3, color: "#f97316", marginBottom: 3 }}>FUEL PROTOCOL</div>
          <div style={{ fontSize: 18, fontWeight: 800 }}>Nutrition Engine</div>
        </div>
        <div style={{
          padding: "6px 14px", borderRadius: 20, fontSize: 12, fontWeight: 600,
          background: isRest ? "#0d2918" : "#1a1a2e",
          border: `1px solid ${isRest ? "#22c55e" : "#f97316"}`,
          color: isRest ? "#22c55e" : "#f97316"
        }}>
          {dayName} · {isRest ? "🛌 Rest" : "💪 Train"}
        </div>
      </div>

      {/* Step bar */}
      {step < 4 && (
        <div style={{ display: "flex", alignItems: "center", padding: "16px 20px 8px" }}>
          {[1, 2, 3].map(s => (
            <div key={s} style={{ display: "flex", alignItems: "center", flex: s < 3 ? 1 : "none" }}>
              <div style={{
                width: 30, height: 30, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 12, fontWeight: 700, flexShrink: 0,
                background: step > s ? "#f97316" : step === s ? "#f97316" : "#1e1e3f",
                color: step >= s ? "#fff" : "#6b7280", border: `2px solid ${step >= s ? "#f97316" : "#374151"}`
              }}>
                {step > s ? "✓" : s}
              </div>
              {s < 3 && <div style={{ flex: 1, height: 2, background: step > s ? "#f97316" : "#1e1e3f", margin: "0 8px" }} />}
            </div>
          ))}
          <div style={{ marginLeft: 16, fontSize: 12, color: "#9ca3af" }}>
            {step === 1 ? "Your stats" : step === 2 ? "Screenshot" : "Workout"}
          </div>
        </div>
      )}

      <div style={{ padding: "12px 20px", maxWidth: 480, margin: "0 auto" }}>

        {/* ── STEP 1: Stats ── */}
        {step === 1 && (
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>Your Stats</div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 20 }}>We'll calculate your BMR & TDEE from these</div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 10 }}>
              {[
                { label: "Age", field: "age", unit: "yrs", ph: "22" },
                { label: "Weight", field: "weight", unit: "kg", ph: "86" },
                { label: "Height", field: "height", unit: "cm", ph: "175" },
              ].map(({ label, field, unit, ph }) => (
                <div key={field} style={s.card}>
                  <div style={s.label}>{label}</div>
                  <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                    <input type="number" value={stats[field]} onChange={e => setStats({ ...stats, [field]: e.target.value })}
                      placeholder={ph} style={s.bigInput} />
                    <span style={{ fontSize: 12, color: "#6b7280", flexShrink: 0 }}>{unit}</span>
                  </div>
                </div>
              ))}

              <div style={s.card}>
                <div style={s.label}>Gender</div>
                <div style={{ display: "flex", gap: 8 }}>
                  {["male", "female"].map(g => (
                    <button key={g} onClick={() => setStats({ ...stats, gender: g })} style={{
                      flex: 1, padding: "8px 0", borderRadius: 8, border: "none", cursor: "pointer",
                      background: stats.gender === g ? "#f97316" : "#0f0f17",
                      color: stats.gender === g ? "#fff" : "#6b7280", fontSize: 13, fontWeight: 600
                    }}>
                      {g === "male" ? "♂ Male" : "♀ Female"}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <button onClick={() => setStep(2)} disabled={!step1OK} style={s.btn(step1OK)}>
              Next — Upload Screenshot →
            </button>
          </div>
        )}

        {/* ── STEP 2: Screenshot ── */}
        {step === 2 && (
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>Workout Screenshot</div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 20 }}>Upload for reference — you'll enter exercises manually next</div>

            <div onClick={() => fileRef.current.click()} style={{
              border: `2px dashed ${preview ? "#f97316" : "#374151"}`, borderRadius: 16,
              padding: preview ? 12 : "40px 20px", textAlign: "center", cursor: "pointer",
              background: "#1a1a2e", marginBottom: 14, transition: "all 0.2s", minHeight: 160,
              display: "flex", alignItems: "center", justifyContent: "center"
            }}>
              {preview
                ? <img src={preview} alt="workout" style={{ maxWidth: "100%", maxHeight: 220, borderRadius: 10, objectFit: "contain" }} />
                : <div>
                    <div style={{ fontSize: 42, marginBottom: 10 }}>📸</div>
                    <div style={{ color: "#9ca3af", fontSize: 14, fontWeight: 500 }}>Tap to upload screenshot</div>
                    <div style={{ color: "#6b7280", fontSize: 12, marginTop: 4 }}>Optional — just for your reference</div>
                  </div>
              }
            </div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} style={{ display: "none" }} />

            {preview && (
              <button onClick={() => { setPreview(null); setImgB64(null); }} style={{
                width: "100%", padding: 10, borderRadius: 10, border: "1px solid #374151",
                background: "none", color: "#9ca3af", fontSize: 13, cursor: "pointer", marginBottom: 8
              }}>
                Remove screenshot ×
              </button>
            )}

            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button onClick={() => setStep(1)} style={s.backBtn}>← Back</button>
              <button onClick={() => setStep(3)} style={{
                flex: 2, padding: 14, borderRadius: 12, border: "none",
                background: "#f97316", color: "#fff", fontSize: 15, fontWeight: 700, cursor: "pointer"
              }}>
                Next — Enter Workout →
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 3: Workout entry ── */}
        {step === 3 && (
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 4 }}>
              {isRest ? "Rest Day 🛌" : "Log Your Workout"}
            </div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 20 }}>
              {isRest
                ? "Today's Saturday/Sunday — no workout needed. Hit calculate for your rest day nutrition plan."
                : "Enter each exercise, sets, and reps"}
            </div>

            {!isRest && entries.map((entry, i) => (
              <div key={i} style={{ ...s.card, position: "relative" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                  <div style={{ fontSize: 11, color: "#f97316", fontWeight: 700, letterSpacing: 2 }}>EXERCISE {i + 1}</div>
                  {entries.length > 1 && (
                    <button onClick={() => removeRow(i)} style={{ background: "none", border: "none", color: "#6b7280", fontSize: 20, cursor: "pointer", lineHeight: 1, padding: "0 4px" }}>×</button>
                  )}
                </div>

                <select value={entry.exercise} onChange={e => updateRow(i, "exercise", e.target.value)}
                  style={{ ...s.input, marginBottom: 10, color: entry.exercise ? "#f9fafb" : "#6b7280" }}>
                  <option value="">Select exercise…</option>
                  {EXERCISES.map(ex => <option key={ex} value={ex}>{ex}</option>)}
                </select>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                  {[
                    { label: "Sets", field: "sets", ph: "3" },
                    { label: "Reps", field: "reps", ph: "20" },
                    { label: "Weight kg", field: "kg", ph: "BW" },
                  ].map(({ label, field, ph }) => (
                    <div key={field}>
                      <div style={{ ...s.label, marginBottom: 5 }}>{label}</div>
                      <input type={field === "kg" ? "text" : "number"} value={entry[field]}
                        onChange={e => updateRow(i, field, e.target.value)} placeholder={ph}
                        style={{ ...s.input, textAlign: "center", fontWeight: 700, fontSize: 16 }} />
                    </div>
                  ))}
                </div>
              </div>
            ))}

            {!isRest && (
              <button onClick={addRow} style={{
                width: "100%", padding: 12, borderRadius: 10, border: "1px dashed #374151",
                background: "none", color: "#9ca3af", fontSize: 14, cursor: "pointer", marginBottom: 6
              }}>
                + Add Exercise
              </button>
            )}

            {error && <div style={{ color: "#f87171", fontSize: 13, textAlign: "center", padding: "10px 0" }}>{error}</div>}

            <div style={{ display: "flex", gap: 10, marginTop: 8 }}>
              <button onClick={() => setStep(2)} style={s.backBtn}>← Back</button>
              <button onClick={calculate} disabled={!step3OK || loading} style={{
                flex: 2, padding: 14, borderRadius: 12, border: "none", cursor: step3OK && !loading ? "pointer" : "not-allowed",
                background: step3OK && !loading ? "#f97316" : "#1e1e3f",
                color: step3OK && !loading ? "#fff" : "#4b5563",
                fontSize: 15, fontWeight: 700, transition: "all 0.2s"
              }}>
                {loading ? "🔄 Calculating…" : "Calculate 🔥"}
              </button>
            </div>
          </div>
        )}

        {/* ── STEP 4: Results ── */}
        {step === 4 && results && (
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, marginBottom: 2 }}>
              {results.is_rest_day ? "Rest Day Nutrition 🛌" : "Today's Fuel Plan 🔥"}
            </div>
            <div style={{ fontSize: 13, color: "#9ca3af", marginBottom: 20 }}>{dayName} · {stats.weight}kg</div>

            {/* Calorie ring */}
            <div style={{ display: "flex", justifyContent: "center", marginBottom: 16 }}>
              <CalorieRing target={results.calorie_target} />
            </div>

            {/* BMR / TDEE / Deficit */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
              {[
                { label: "BMR", value: Math.round(results.bmr), unit: "kcal" },
                { label: "TDEE", value: Math.round(results.tdee), unit: "kcal" },
                { label: "DEFICIT", value: Math.round(results.deficit), unit: "kcal" },
              ].map(({ label, value, unit }) => (
                <StatCard key={label} label={label} value={value} unit={unit} />
              ))}
            </div>

            {/* Macros */}
            <div style={s.card}>
              <div style={{ fontSize: 11, color: "#f97316", fontWeight: 700, letterSpacing: 2, marginBottom: 16 }}>MACROS</div>
              <MacroBar label="Protein" grams={results.protein_g} kcal={results.protein_g * 4} totalKcal={results.calorie_target} color="#f97316" />
              <MacroBar label="Carbohydrates" grams={results.carbs_g} kcal={results.carbs_g * 4} totalKcal={results.calorie_target} color="#60a5fa" />
              <MacroBar label="Fat" grams={results.fat_g} kcal={results.fat_g * 9} totalKcal={results.calorie_target} color="#a78bfa" />
            </div>

            {/* Micronutrients */}
            <div style={s.card}>
              <div style={{ fontSize: 11, color: "#f97316", fontWeight: 700, letterSpacing: 2, marginBottom: 14 }}>MICRONUTRIENTS</div>
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                {[
                  ["Potassium", results.micros.potassium_mg, "mg"],
                  ["Magnesium", results.micros.magnesium_mg, "mg"],
                  ["Phosphorus", results.micros.phosphorus_mg, "mg"],
                  ["Calcium", results.micros.calcium_mg, "mg"],
                  ["Iron", results.micros.iron_mg, "mg"],
                  ["Zinc", results.micros.zinc_mg, "mg"],
                  ["Vitamin D", results.micros.vitamin_d_iu, "IU"],
                  ["Vitamin B12", results.micros.vitamin_b12_mcg, "mcg"],
                  ["Vitamin C", results.micros.vitamin_c_mg, "mg"],
                  ["Omega-3", results.micros.omega3_g, "g"],
                ].map(([label, val, unit]) => (
                  <div key={label} style={{ background: "#0f0f17", borderRadius: 10, padding: "10px 12px" }}>
                    <div style={{ fontSize: 10, color: "#6b7280", marginBottom: 4, letterSpacing: 1 }}>{label.toUpperCase()}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, fontVariantNumeric: "tabular-nums" }}>
                      {val}<span style={{ fontSize: 10, color: "#6b7280", marginLeft: 3 }}>{unit}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Tips */}
            <div style={s.card}>
              <div style={{ fontSize: 11, color: "#f97316", fontWeight: 700, letterSpacing: 2, marginBottom: 14 }}>
                {isRest ? "RECOVERY TIPS" : "POST-WORKOUT TIPS"}
              </div>
              {results.tips.map((tip, i) => (
                <div key={i} style={{ display: "flex", gap: 10, marginBottom: 10, alignItems: "flex-start" }}>
                  <div style={{
                    width: 24, height: 24, borderRadius: "50%", background: "#f97316",
                    display: "flex", alignItems: "center", justifyContent: "center",
                    fontSize: 11, fontWeight: 700, color: "#fff", flexShrink: 0, marginTop: 1
                  }}>{i + 1}</div>
                  <div style={{ fontSize: 13, color: "#d1d5db", lineHeight: 1.6 }}>{tip}</div>
                </div>
              ))}
            </div>

            {/* South Indian meals */}
            <div style={s.card}>
              <div style={{ fontSize: 11, color: "#f97316", fontWeight: 700, letterSpacing: 2, marginBottom: 14 }}>SOUTH INDIAN MEALS 🍛</div>
              {results.meals.map((meal, i) => (
                <div key={i} style={{
                  background: "#0f0f17", borderRadius: 10, padding: "12px 14px",
                  marginBottom: 8, fontSize: 13, color: "#d1d5db", lineHeight: 1.6,
                  borderLeft: "3px solid #f97316"
                }}>
                  {meal}
                </div>
              ))}
            </div>

            <button onClick={() => {
              setStep(1); setResults(null);
              setEntries([{ exercise: "", sets: "", reps: "", kg: "" }]);
              setPreview(null); setImgB64(null);
            }} style={{
              width: "100%", padding: 14, borderRadius: 12, border: "1px solid #374151",
              background: "none", color: "#9ca3af", fontSize: 14, fontWeight: 600, cursor: "pointer", marginTop: 4
            }}>
              ↩ New Day
            </button>
          </div>
        )}

      </div>
    </div>
  );
}
