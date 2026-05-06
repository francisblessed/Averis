export function CrisisSafetyBanner() {
  return (
    <div
      className="fixed left-0 right-0 z-50 flex items-center justify-center gap-2 px-3 select-none
                 bottom-16 h-9 md:bottom-0 md:h-8"
      style={{ background: "#00534A" }}
      role="alert"
      aria-label="Crisis safety information"
    >
      {/* Pulse dot */}
      <span className="relative shrink-0 flex h-2.5 w-2.5">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
        <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
      </span>

      <p className="text-white text-[11px] md:text-[10px] font-medium leading-none text-center">
        In crisis or feeling suicidal?{" "}
        <a
          href="tel:911"
          className="underline underline-offset-2 font-bold hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white rounded-sm"
          aria-label="Call 911"
        >
          Call 911
        </a>
        {" · "}
        Text or call{" "}
        <a
          href="tel:988"
          className="underline underline-offset-2 font-bold hover:opacity-90 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white rounded-sm"
          aria-label="Call or text 988 Suicide and Crisis Lifeline"
        >
          988
        </a>{" "}
        (Suicide &amp; Crisis Lifeline){" · "}
        <span className="opacity-80">This app is not for emergencies.</span>
      </p>
    </div>
  );
}
