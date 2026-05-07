import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { AverisLogo } from "@/components/AverisLogo";

export default function NotFound() {
  const [, navigate] = useLocation();

  return (
    <div className="min-h-screen flex flex-col" style={{ backgroundColor: "#0A1628" }}>
      {/* Top-left logo */}
      <div className="p-6">
        <AverisLogo size="default" onClick={() => navigate("/")} />
      </div>

      {/* Centered content */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="mb-6">
          <span
            style={{
              fontFamily: "'DM Sans', 'Helvetica Neue', Arial, sans-serif",
              fontSize: 96,
              fontWeight: 900,
              fontStyle: "italic",
              color: "#00897B",
              lineHeight: 1,
              display: "block",
              letterSpacing: "-4px",
            }}
          >
            404
          </span>
        </div>

        <h1
          className="text-2xl font-bold mb-2"
          style={{ color: "#FFFFFF", fontFamily: "'DM Sans', sans-serif" }}
        >
          This page doesn't exist.
        </h1>
        <p
          className="text-lg mb-8"
          style={{ color: "#4DB6AC", fontFamily: "'DM Sans', sans-serif" }}
        >
          But your care plan does.
        </p>

        <Button
          onClick={() => navigate("/")}
          className="text-white px-8 py-3 text-base font-semibold rounded-xl"
          style={{ backgroundColor: "#00897B" }}
        >
          Back to Dashboard
        </Button>
      </div>
    </div>
  );
}
