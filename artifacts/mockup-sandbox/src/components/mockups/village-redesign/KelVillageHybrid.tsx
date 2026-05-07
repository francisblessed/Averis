export function KelVillageHybrid() {
  const GREEN   = "#277458";
  const DEEP    = "#173D31";
  const CORAL   = "#C8553D";
  const TEXT    = "#2C201E";
  const MUTED   = "#6B7562";
  const BG      = "#FAFAF8";
  const SIDEBAR = "#0A1628";
  const BORDER  = "#E5E3DE";

  const navItems = [
    { icon: "⊞", label: "Dashboard",     active: true  },
    { icon: "♡", label: "Health Profile", active: false },
    { icon: "📋", label: "Care Plan",     active: false },
    { icon: "🗓", label: "Book a Visit",  active: false },
    { icon: "💬", label: "Messages",      active: false },
    { icon: "🎁", label: "Wellness Rx",   active: false },
    { icon: "🌐", label: "Find a Provider",active: false},
    { icon: "⚙", label: "Settings",      active: false },
  ];

  const pillars = [
    { name: "Mind",      score: 74, color: "#7F77DD", bg: "#F3F2FF", emoji: "🧠" },
    { name: "Body",      score: 61, color: GREEN,     bg: "#EFF7F3", emoji: "💚" },
    { name: "Nutrition", score: 82, color: "#639922", bg: "#F2F7EB", emoji: "🌿" },
    { name: "Spirit",    score: 55, color: "#BA7517", bg: "#FBF4E8", emoji: "✨" },
    { name: "Community", score: 90, color: "#378ADD", bg: "#EDF4FC", emoji: "🤝" },
  ];

  return (
    <div style={{ fontFamily: "'Geist', 'Inter', sans-serif", display: "flex", height: "100vh", background: BG, color: TEXT, overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
      `}</style>

      {/* Sidebar — keeps Kel Navy brand */}
      <aside style={{ width: 224, background: SIDEBAR, display: "flex", flexDirection: "column", padding: "28px 0", flexShrink: 0 }}>
        <div style={{ padding: "0 22px 24px", borderBottom: "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 34, height: 34, borderRadius: 10, background: GREEN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🌿</div>
            <div>
              <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: 15, color: "#fff", lineHeight: 1.15, fontStyle: "italic", fontWeight: 700 }}>averis</div>
              <div style={{ fontSize: 9, color: "rgba(255,255,255,0.35)", letterSpacing: "0.06em", marginTop: 1 }}>DIFFERENT VOICES. ONE STANDARD.</div>
            </div>
          </div>
        </div>

        <nav style={{ flex: 1, padding: "18px 10px", display: "flex", flexDirection: "column", gap: 1 }}>
          {navItems.map((item) => (
            <div key={item.label} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "9px 12px", borderRadius: 10, cursor: "pointer",
              background: item.active ? `${GREEN}22` : "transparent",
              borderLeft: item.active ? `2px solid ${GREEN}` : "2px solid transparent",
              color: item.active ? "#fff" : "rgba(255,255,255,0.5)",
              fontSize: 13, fontWeight: item.active ? 500 : 400,
            }}>
              <span style={{ fontSize: 14 }}>{item.icon}</span>
              {item.label}
            </div>
          ))}
        </nav>

        <div style={{ padding: "16px 16px 0", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 33, height: 33, borderRadius: "50%", background: `linear-gradient(135deg, ${GREEN}, ${DEEP})`, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 600 }}>MJ</div>
            <div>
              <div style={{ fontSize: 12, color: "#fff", fontWeight: 500 }}>Maya Johnson</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.38)" }}>Patient · Level 4</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main content */}
      <main style={{ flex: 1, overflowY: "auto", background: BG }}>
        {/* Header */}
        <div style={{ padding: "26px 32px 18px", background: "#fff", borderBottom: `1px solid ${BORDER}` }}>
          <div style={{ display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
            <div>
              <div style={{ fontSize: 11, color: MUTED, letterSpacing: "0.05em", marginBottom: 4, textTransform: "uppercase" }}>Tuesday, April 28</div>
              <h1 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 28, fontWeight: 400, color: TEXT, letterSpacing: "-0.01em" }}>
                Good morning, Maya ✨
              </h1>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button style={{ padding: "8px 16px", borderRadius: 12, background: "#fff", border: `1px solid ${BORDER}`, fontSize: 12, color: TEXT, cursor: "pointer", fontFamily: "inherit", fontWeight: 500 }}>
                Log activity
              </button>
              <button style={{ padding: "8px 18px", borderRadius: 12, background: GREEN, border: "none", fontSize: 12, color: "#fff", cursor: "pointer", fontFamily: "inherit", fontWeight: 500 }}>
                Book a visit
              </button>
            </div>
          </div>
        </div>

        <div style={{ padding: "24px 32px", display: "flex", flexDirection: "column", gap: 20 }}>

          {/* Stats row */}
          <div style={{ display: "flex", gap: 10 }}>
            {[
              { val: "7", sub: "day streak", icon: "🔥" },
              { val: "1,240", sub: "lifetime points", icon: "⭐" },
              { val: "🥇", sub: "Wellness Champion", icon: "" },
            ].map((s, i) => (
              <div key={i} style={{ padding: "14px 18px", background: "#fff", borderRadius: 14, border: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 10 }}>
                {s.icon && <span style={{ fontSize: 18 }}>{s.icon}</span>}
                <div>
                  <div style={{ fontSize: i === 2 ? 18 : 20, fontWeight: i === 2 ? 400 : 700, color: TEXT, lineHeight: 1 }}>{s.val}</div>
                  <div style={{ fontSize: 11, color: MUTED, marginTop: 2 }}>{s.sub}</div>
                </div>
              </div>
            ))}
            {/* Appointment chip */}
            <div style={{ marginLeft: "auto", padding: "14px 18px", background: `${GREEN}0E`, borderRadius: 14, border: `1px solid ${GREEN}25`, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18 }}>📅</span>
              <div>
                <div style={{ fontSize: 11, fontWeight: 600, color: DEEP }}>Next appointment</div>
                <div style={{ fontSize: 11, color: GREEN }}>May 2 · Dr. Amara Okonkwo</div>
              </div>
            </div>
          </div>

          {/* 5 Domain pillars */}
          <div>
            <div style={{ display: "flex", alignItems: "baseline", justifyContent: "space-between", marginBottom: 12 }}>
              <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 20, fontWeight: 400, color: TEXT, letterSpacing: "-0.01em" }}>
                Holistic Snapshot
              </h2>
              <span style={{ fontSize: 11, color: GREEN, cursor: "pointer", fontWeight: 500 }}>View trends →</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
              {pillars.map((p) => (
                <div key={p.name} style={{ background: p.bg, borderRadius: 16, border: `1px solid ${p.color}22`, padding: "16px 12px", textAlign: "center" }}>
                  <div style={{ fontSize: 22, marginBottom: 6 }}>{p.emoji}</div>
                  <div style={{ fontSize: 28, fontWeight: 700, color: p.color, lineHeight: 1 }}>{p.score}</div>
                  <div style={{ fontSize: 10, color: MUTED, marginTop: 3, letterSpacing: "0.05em", textTransform: "uppercase" }}>{p.name}</div>
                  <div style={{ marginTop: 8, height: 3, background: `${p.color}22`, borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ width: `${p.score}%`, height: "100%", background: p.color, borderRadius: 2 }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Care plan + activity row */}
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr", gap: 16 }}>
            {/* Care plan */}
            <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${BORDER}`, padding: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                <span style={{ fontSize: 14 }}>📋</span>
                <span style={{ fontFamily: "'Instrument Serif', serif", fontSize: 16, color: TEXT }}>Active Care Plan</span>
              </div>
              {[
                { label: "Mind", desc: "CBT + mindfulness 2×/week", color: "#7F77DD" },
                { label: "Body", desc: "10k steps daily, yoga",       color: GREEN     },
                { label: "Nutrition", desc: "Anti-inflammatory diet", color: "#639922" },
              ].map((c) => (
                <div key={c.label} style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 0", borderBottom: `1px solid ${BORDER}` }}>
                  <div style={{ width: 8, height: 8, borderRadius: "50%", background: c.color, flexShrink: 0 }} />
                  <div>
                    <span style={{ fontSize: 12, fontWeight: 600, color: TEXT }}>{c.label} — </span>
                    <span style={{ fontSize: 12, color: MUTED }}>{c.desc}</span>
                  </div>
                </div>
              ))}
              <div style={{ marginTop: 14, padding: "10px 14px", background: `${CORAL}0D`, borderRadius: 10, border: `1px solid ${CORAL}22` }}>
                <div style={{ fontSize: 11, color: CORAL, fontWeight: 500 }}>🌿 Active Wellness Rx — 3 items</div>
              </div>
            </div>

            {/* Today's reflection */}
            <div style={{ background: "#fff", borderRadius: 16, border: `1px solid ${BORDER}`, padding: "20px", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                  <span style={{ fontSize: 14 }}>📖</span>
                  <span style={{ fontFamily: "'Instrument Serif', serif", fontSize: 16, color: TEXT }}>Today's Reflection</span>
                </div>
                <p style={{ fontFamily: "'Instrument Serif', serif", fontSize: 15, color: TEXT, lineHeight: 1.6, fontStyle: "italic" }}>
                  "How has my faith guided a recent decision?"
                </p>
                <div style={{ marginTop: 10, fontSize: 11, color: MUTED }}>✨ Spirit · 5 min</div>
              </div>
              <div style={{ marginTop: 16 }}>
                <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: 15, color: TEXT, marginBottom: 10 }}>Recent Activity</div>
                {[
                  { icon: "🙂", label: "Mood check-in",    time: "9:14 AM"  },
                  { icon: "👟", label: "6,200 steps",       time: "Yesterday"},
                  { icon: "📓", label: "Journal entry",     time: "Yesterday"},
                ].map((a) => (
                  <div key={a.label} style={{ display: "flex", justifyContent: "space-between", fontSize: 12, padding: "5px 0", borderBottom: `1px solid ${BORDER}`, color: TEXT }}>
                    <span>{a.icon} {a.label}</span>
                    <span style={{ color: MUTED }}>{a.time}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
