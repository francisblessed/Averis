export function VillageStyle() {
  const GREEN = "#277458";
  const DEEP  = "#173D31";
  const TEXT  = "#2C201E";
  const MUTED = "#6B7562";
  const BG    = "#FFFFFF";
  const CARD  = "#F8F6F3";
  const BORDER= "#E8E4DF";

  const navItems = [
    { icon: "⊞", label: "Dashboard",    active: true  },
    { icon: "♡", label: "Health Profile",active: false },
    { icon: "📋", label: "Care Plan",    active: false },
    { icon: "🗓", label: "Book a Visit", active: false },
    { icon: "💬", label: "Messages",     active: false },
    { icon: "🎁", label: "Wellness Rx",  active: false },
    { icon: "🌐", label: "Find a Provider",active:false},
    { icon: "⚙", label: "Settings",     active: false },
  ];

  const pillars = [
    { name: "Mind",      score: 74, color: "#4F7A5E", emoji: "🧠" },
    { name: "Body",      score: 61, color: "#277458", emoji: "💚" },
    { name: "Nutrition", score: 82, color: "#5A7A3A", emoji: "🌿" },
    { name: "Spirit",    score: 55, color: "#8A6A2E", emoji: "✨" },
    { name: "Community", score: 90, color: "#3A6A7A", emoji: "🤝" },
  ];

  const activities = [
    { label: "Mood check-in logged",  time: "9:14 AM",  icon: "🙂" },
    { label: "Journal entry saved",   time: "Yesterday", icon: "📓" },
    { label: "6,200 steps tracked",   time: "Yesterday", icon: "👟" },
    { label: "Therapy session",       time: "Mon",       icon: "🗓" },
  ];

  return (
    <div style={{ fontFamily: "'Geist', 'Inter', sans-serif", display: "flex", height: "100vh", background: BG, color: TEXT, overflow: "hidden" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@300;400;500;600&display=swap');
        * { box-sizing: border-box; margin: 0; padding: 0; }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: #D0CCC7; border-radius: 2px; }
      `}</style>

      {/* Sidebar */}
      <aside style={{ width: 220, background: DEEP, display: "flex", flexDirection: "column", padding: "28px 0", flexShrink: 0 }}>
        {/* Logo */}
        <div style={{ padding: "0 24px 28px", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: 10, background: GREEN, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 16 }}>🌿</div>
            <div>
              <div style={{ fontFamily: "'Instrument Serif', serif", fontSize: 15, color: "#fff", fontWeight: 700, lineHeight: 1.1, fontStyle: "italic" }}>averis</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.45)", letterSpacing: "0.04em", marginTop: 1 }}>& Wellness</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex: 1, padding: "20px 12px", display: "flex", flexDirection: "column", gap: 2 }}>
          {navItems.map((item) => (
            <div key={item.label} style={{
              display: "flex", alignItems: "center", gap: 10,
              padding: "9px 12px", borderRadius: 10, cursor: "pointer",
              background: item.active ? "rgba(39,116,88,0.25)" : "transparent",
              color: item.active ? "#fff" : "rgba(255,255,255,0.55)",
              fontSize: 13, fontWeight: item.active ? 500 : 400,
              transition: "all 0.15s",
            }}>
              <span style={{ fontSize: 14, opacity: item.active ? 1 : 0.7 }}>{item.icon}</span>
              {item.label}
            </div>
          ))}
        </nav>

        {/* Patient badge */}
        <div style={{ padding: "16px 16px 0", borderTop: "1px solid rgba(255,255,255,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, borderRadius: "50%", background: GREEN, display: "flex", alignItems: "center", justifyContent: "center", color: "#fff", fontSize: 13, fontWeight: 600 }}>MJ</div>
            <div>
              <div style={{ fontSize: 12, color: "#fff", fontWeight: 500 }}>Maya Johnson</div>
              <div style={{ fontSize: 10, color: "rgba(255,255,255,0.4)" }}>Patient</div>
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex: 1, overflowY: "auto", background: BG }}>
        {/* Top bar */}
        <div style={{ padding: "28px 36px 20px", borderBottom: `1px solid ${BORDER}`, display: "flex", alignItems: "flex-end", justifyContent: "space-between" }}>
          <div>
            <div style={{ fontSize: 12, color: MUTED, letterSpacing: "0.04em", marginBottom: 4 }}>Tuesday, April 28</div>
            <h1 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 30, fontWeight: 400, color: TEXT, letterSpacing: "-0.01em" }}>
              Good morning, Maya
            </h1>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button style={{ padding: "8px 16px", borderRadius: 12, background: CARD, border: `1px solid ${BORDER}`, fontSize: 13, color: TEXT, cursor: "pointer", fontFamily: "inherit" }}>
              Log activity
            </button>
            <button style={{ padding: "8px 16px", borderRadius: 12, background: DEEP, border: "none", fontSize: 13, color: "#fff", cursor: "pointer", fontFamily: "inherit" }}>
              Book a visit
            </button>
          </div>
        </div>

        <div style={{ padding: "28px 36px", display: "flex", flexDirection: "column", gap: 24 }}>

          {/* Streak + level */}
          <div style={{ display: "flex", gap: 12 }}>
            <div style={{ padding: "12px 18px", background: CARD, borderRadius: 14, border: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 20 }}>🔥</span>
              <div>
                <div style={{ fontSize: 18, fontWeight: 600, color: TEXT }}>7</div>
                <div style={{ fontSize: 11, color: MUTED }}>day streak</div>
              </div>
            </div>
            <div style={{ padding: "12px 18px", background: CARD, borderRadius: 14, border: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 20 }}>🥇</span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: TEXT }}>Wellness Champion</div>
                <div style={{ fontSize: 11, color: MUTED }}>1,240 lifetime pts</div>
              </div>
            </div>
            <div style={{ padding: "12px 18px", background: `${GREEN}12`, borderRadius: 14, border: `1px solid ${GREEN}30`, display: "flex", alignItems: "center", gap: 10, marginLeft: "auto" }}>
              <span style={{ fontSize: 16 }}>📅</span>
              <div>
                <div style={{ fontSize: 12, fontWeight: 500, color: DEEP }}>Next appointment</div>
                <div style={{ fontSize: 11, color: GREEN }}>May 2 · Dr. Amara Okonkwo</div>
              </div>
            </div>
          </div>

          {/* 5 Pillar Scores */}
          <div>
            <h2 style={{ fontFamily: "'Instrument Serif', serif", fontSize: 20, fontWeight: 400, color: TEXT, marginBottom: 14, letterSpacing: "-0.01em" }}>
              Your Holistic Snapshot
            </h2>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(5, 1fr)", gap: 10 }}>
              {pillars.map((p) => (
                <div key={p.name} style={{ background: CARD, borderRadius: 16, border: `1px solid ${BORDER}`, padding: "16px 14px", textAlign: "center" }}>
                  <div style={{ fontSize: 22, marginBottom: 8 }}>{p.emoji}</div>
                  <div style={{ fontSize: 26, fontWeight: 600, color: p.color, lineHeight: 1 }}>{p.score}</div>
                  <div style={{ fontSize: 10, color: MUTED, marginTop: 4, letterSpacing: "0.04em", textTransform: "uppercase" }}>{p.name}</div>
                  {/* Mini bar */}
                  <div style={{ marginTop: 10, height: 4, background: BORDER, borderRadius: 2, overflow: "hidden" }}>
                    <div style={{ width: `${p.score}%`, height: "100%", background: p.color, borderRadius: 2, transition: "width 0.6s ease" }} />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Bottom row */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
            {/* Daily content */}
            <div style={{ background: CARD, borderRadius: 16, border: `1px solid ${BORDER}`, padding: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 14 }}>📖</span>
                <span style={{ fontSize: 11, fontWeight: 500, color: MUTED, letterSpacing: "0.04em", textTransform: "uppercase" }}>Today's Reflection</span>
              </div>
              <p style={{ fontFamily: "'Instrument Serif', serif", fontSize: 16, color: TEXT, lineHeight: 1.55, fontStyle: "italic" }}>
                "How has my faith guided a recent decision?"
              </p>
              <div style={{ marginTop: 14, padding: "10px 14px", background: BG, borderRadius: 10, border: `1px solid ${BORDER}` }}>
                <div style={{ fontSize: 11, color: MUTED }}>✍️ Spirit · 5 min reflection</div>
              </div>
            </div>

            {/* Recent activity */}
            <div style={{ background: CARD, borderRadius: 16, border: `1px solid ${BORDER}`, padding: "20px" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12 }}>
                <span style={{ fontSize: 14 }}>⚡</span>
                <span style={{ fontSize: 11, fontWeight: 500, color: MUTED, letterSpacing: "0.04em", textTransform: "uppercase" }}>Recent Activity</span>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {activities.map((a) => (
                  <div key={a.label} style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 14 }}>{a.icon}</span>
                      <span style={{ fontSize: 12, color: TEXT }}>{a.label}</span>
                    </div>
                    <span style={{ fontSize: 11, color: MUTED }}>{a.time}</span>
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
