import { useEffect, useRef, useState, useCallback } from "react";
import "leaflet/dist/leaflet.css";
import L from "leaflet";
import { api } from "@/lib/api";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/lib/auth";
import { toast } from "@/components/ui/sonner";
import {
  MapPin, Plus, Calendar, Search, Loader2, Navigation, Building2,
  Heart, Activity, Dumbbell, Users, Star, Check,
} from "lucide-react";

// Fix Leaflet default marker icons in Vite bundling
delete (L.Icon.Default.prototype as any)._getIconUrl;
L.Icon.Default.mergeOptions({
  iconUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png",
  iconRetinaUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png",
  shadowUrl: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png",
});

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const VISIT_TYPES = [
  "Therapy Session",
  "Medical / Clinical Visit",
  "Gym / Fitness Session",
  "Yoga / Pilates Class",
  "Nutritionist Appointment",
  "Community Group Meeting",
  "Spiritual Practice",
  "Meditation / Mindfulness",
  "Acupuncture / Alternative Care",
  "Support Group",
  "Other Wellness Visit",
];

const PLACE_TYPE_LABELS: Record<string, { label: string; icon: typeof Heart }> = {
  gym:                { label: "Gym",          icon: Dumbbell   },
  fitness_centre:     { label: "Fitness",      icon: Dumbbell   },
  hospital:           { label: "Hospital",     icon: Building2  },
  doctors:            { label: "Clinic",       icon: Building2  },
  clinic:             { label: "Clinic",       icon: Building2  },
  yoga_studio:        { label: "Yoga",         icon: Activity   },
  community_centre:   { label: "Community",    icon: Users      },
  place_of_worship:   { label: "Spiritual",    icon: Star       },
  social_centre:      { label: "Social",       icon: Users      },
  therapist:          { label: "Therapist",    icon: Heart      },
  spa:                { label: "Wellness Spa", icon: Heart      },
  other:              { label: "Other",        icon: MapPin     },
};

function visitTypeIcon(visitType: string) {
  if (visitType.includes("Therapy") || visitType.includes("Mental")) return "🧠";
  if (visitType.includes("Gym") || visitType.includes("Fitness")) return "🏋️";
  if (visitType.includes("Yoga") || visitType.includes("Pilates")) return "🧘";
  if (visitType.includes("Nutrition")) return "🥦";
  if (visitType.includes("Community") || visitType.includes("Group")) return "🤝";
  if (visitType.includes("Spiritual")) return "✨";
  if (visitType.includes("Medical") || visitType.includes("Clinical")) return "🏥";
  if (visitType.includes("Meditation")) return "🌿";
  if (visitType.includes("Acupuncture") || visitType.includes("Alternative")) return "💆";
  return "📍";
}

function fmtVisitDate(d: string | Date) {
  return new Date(d).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", year: "numeric" });
}

export default function PatientVisits() {
  const { user } = useAuth();
  const [visits, setVisits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [patientId, setPatientId] = useState<string | null>(null);

  useEffect(() => {
    api("/dashboard/patient").then((d: any) => {
      const pid = d.patient.id;
      setPatientId(pid);
      api(`/patients/${pid}/visits`).then(setVisits).finally(() => setLoading(false));
    });
  }, []);

  const reload = (pid: string) => {
    api(`/patients/${pid}/visits`).then(setVisits);
  };

  return (
    <div className="p-4 md:p-6 lg:p-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-navy">My Visits</h1>
          <p className="text-muted-foreground mt-1">
            Track every wellness visit — therapy, gym, nutritionist, yoga, community groups, and more.
          </p>
        </div>
        <Button
          className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90 shrink-0"
          onClick={() => setShowModal(true)}
        >
          <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" /> Log a Visit
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-muted-foreground py-12 justify-center" role="status">
          <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> Loading visits…
        </div>
      ) : visits.length === 0 ? (
        <Card>
          <CardContent className="py-16 flex flex-col items-center gap-4 text-center">
            <div className="h-16 w-16 rounded-full bg-teal/10 flex items-center justify-center">
              <MapPin className="h-8 w-8 text-[hsl(var(--green))]" aria-hidden="true" />
            </div>
            <div>
              <p className="font-semibold text-navy">No visits logged yet</p>
              <p className="text-sm text-muted-foreground mt-1 max-w-xs">
                Start tracking your wellness journey — log any gym visit, therapy session, yoga class, or community gathering.
              </p>
            </div>
            <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90" onClick={() => setShowModal(true)}>
              <Plus className="h-4 w-4 mr-1.5" aria-hidden="true" /> Log your first visit
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {visits.map((v) => (
            <Card key={v.id}>
              <CardContent className="p-4 flex items-start gap-4">
                <div className="text-2xl shrink-0 mt-0.5" aria-hidden="true">{visitTypeIcon(v.visitType)}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-navy">{v.placeName}</span>
                    <Badge variant="secondary" className="text-xs">{v.visitType}</Badge>
                  </div>
                  {v.placeAddress && (
                    <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                      {v.placeAddress}
                    </div>
                  )}
                  {v.notes && <p className="text-sm text-muted-foreground mt-1">{v.notes}</p>}
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-3 w-3" aria-hidden="true" />
                    <time dateTime={v.visitedAt}>{fmtVisitDate(v.visitedAt)}</time>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {showModal && patientId && (
        <CheckInModal
          patientId={patientId}
          onClose={() => setShowModal(false)}
          onSaved={() => { reload(patientId); }}
        />
      )}
    </div>
  );
}

function CheckInModal({ patientId, onClose, onSaved }: { patientId: string; onClose: () => void; onSaved: () => void }) {
  const [step, setStep] = useState<"location" | "map" | "form" | "congrats">("location");
  const [userPos, setUserPos] = useState<[number, number] | null>(null);
  const [geoError, setGeoError] = useState<string | null>(null);
  const [geoLoading, setGeoLoading] = useState(false);

  const [selectedPlace, setSelectedPlace] = useState<{ name: string; address: string; lat?: number; lng?: number; type?: string } | null>(null);
  const [visitType, setVisitType] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [congratsMessage, setCongratsMessage] = useState<string | null>(null);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setGeoError("Geolocation is not supported by your browser.");
      return;
    }
    setGeoLoading(true);
    setGeoError(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserPos([pos.coords.latitude, pos.coords.longitude]);
        setGeoLoading(false);
        setStep("map");
      },
      (err) => {
        setGeoLoading(false);
        setGeoError("Location access denied. You can still enter the place manually below.");
        setStep("form");
      },
      { timeout: 10000 },
    );
  };

  const handlePlaceSelected = (place: { name: string; address: string; lat?: number; lng?: number; type?: string }) => {
    setSelectedPlace(place);
    setStep("form");
  };

  const submit = async (manualName?: string, manualAddress?: string) => {
    const name = manualName ?? selectedPlace?.name;
    const address = manualAddress ?? selectedPlace?.address ?? "";
    if (!name || !visitType) return;
    setSaving(true);
    try {
      const result: any = await api(`/patients/${patientId}/visits`, {
        method: "POST",
        body: JSON.stringify({
          placeName: name,
          placeAddress: address,
          placeType: selectedPlace?.type ?? "",
          lat: selectedPlace?.lat,
          lng: selectedPlace?.lng,
          visitType,
          notes,
        }),
      });
      onSaved();
      if (result?.congratsMessage) {
        setCongratsMessage(result.congratsMessage);
        setStep("congrats");
      } else {
        toast.success("Visit logged successfully.", { style: { background: "#277458", color: "#fff" } });
        onClose();
      }
    } catch (err: any) {
      toast.error("Failed to log visit.", { style: { background: "#E8593C", color: "#fff" } });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-w-2xl p-0 overflow-hidden">
        <DialogHeader className="px-6 pt-5 pb-4 border-b">
          <DialogTitle className="flex items-center gap-2 text-navy">
            <MapPin className="h-5 w-5 text-[hsl(var(--green))]" aria-hidden="true" />
            Log a Wellness Visit
          </DialogTitle>
          <div className="flex items-center gap-2 mt-2" aria-label="Progress steps">
            {(["location", "map", "form"] as const).map((s, i) => (
              <div key={s} className="flex items-center gap-1">
                <div className={`h-6 w-6 rounded-full flex items-center justify-center text-xs font-bold transition-colors
                  ${step === s ? "bg-[hsl(var(--green))] text-white" :
                    (["location", "map", "form"].indexOf(step) > i ? "bg-[hsl(var(--green))]/20 text-[hsl(var(--green))]" : "bg-muted text-muted-foreground")}`}>
                  {["location", "map", "form"].indexOf(step) > i ? <Check className="h-3 w-3" aria-hidden="true" /> : i + 1}
                </div>
                {i < 2 && <div className="h-px w-6 bg-border" aria-hidden="true" />}
              </div>
            ))}
            <span className="text-xs text-muted-foreground ml-2">
              {step === "location" ? "Allow location" : step === "map" ? "Find place" : "Confirm visit"}
            </span>
          </div>
        </DialogHeader>

        <div className="p-6">
          {step === "location" && (
            <LocationStep
              onAllow={requestLocation}
              onSkip={() => setStep("form")}
              loading={geoLoading}
              error={geoError}
            />
          )}
          {step === "map" && userPos && (
            <MapStep
              userPos={userPos}
              onSelect={handlePlaceSelected}
              onBack={() => setStep("location")}
            />
          )}
          {step === "form" && (
            <FormStep
              selectedPlace={selectedPlace}
              onChangePlace={() => setStep(userPos ? "map" : "location")}
              visitType={visitType}
              onVisitTypeChange={setVisitType}
              notes={notes}
              onNotesChange={setNotes}
              onSubmit={submit}
              saving={saving}
              onCancel={onClose}
            />
          )}
          {step === "congrats" && congratsMessage && (
            <div className="flex flex-col items-center gap-5 py-6 text-center">
              <div className="h-16 w-16 rounded-full bg-teal/10 flex items-center justify-center text-3xl" aria-hidden="true">🎉</div>
              <div>
                <h2 className="text-xl font-bold text-navy">Visit Logged!</h2>
                <p className="text-sm text-muted-foreground mt-2 max-w-xs leading-relaxed">{congratsMessage}</p>
              </div>
              <Button className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90" onClick={onClose}>
                <Check className="h-4 w-4 mr-1.5" aria-hidden="true" /> Done
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

function LocationStep({ onAllow, onSkip, loading, error }: {
  onAllow: () => void; onSkip: () => void; loading: boolean; error: string | null;
}) {
  return (
    <div className="flex flex-col items-center gap-5 py-4 text-center">
      <div className="h-16 w-16 rounded-full bg-teal/10 flex items-center justify-center">
        <Navigation className="h-8 w-8 text-[hsl(var(--green))]" aria-hidden="true" />
      </div>
      <div>
        <h3 className="font-semibold text-navy text-lg">Find nearby wellness places</h3>
        <p className="text-muted-foreground text-sm mt-1 max-w-sm">
          Allow location access to see a map of nearby gyms, clinics, yoga studios, and community centers. Or skip to enter a place manually.
        </p>
      </div>
      {error && (
        <div role="alert" className="text-sm text-amber-700 bg-amber-50 border border-amber-200 rounded-md px-4 py-2 max-w-sm">
          {error}
        </div>
      )}
      <div className="flex gap-3">
        <Button
          className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90"
          onClick={onAllow}
          disabled={loading}
        >
          {loading ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" /> Getting location…</> : <><Navigation className="h-4 w-4 mr-1.5" aria-hidden="true" /> Use my location</>}
        </Button>
        <Button variant="outline" onClick={onSkip}>Enter manually</Button>
      </div>
    </div>
  );
}

function MapStep({ userPos, onSelect, onBack }: {
  userPos: [number, number];
  onSelect: (place: { name: string; address: string; lat?: number; lng?: number; type?: string }) => void;
  onBack: () => void;
}) {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const [searchQ, setSearchQ] = useState("");
  const [searchResults, setSearchResults] = useState<any[]>([]);
  const [nearbyPlaces, setNearbyPlaces] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [nearbyLoading, setNearbyLoading] = useState(true);

  useEffect(() => {
    if (!mapRef.current || mapInstanceRef.current) return;

    const map = L.map(mapRef.current, { zoomControl: true }).setView(userPos, 15);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19,
    }).addTo(map);

    const youMarker = L.circleMarker(userPos, {
      radius: 10,
      fillColor: "#277458",
      color: "#fff",
      weight: 3,
      fillOpacity: 1,
    }).addTo(map);
    youMarker.bindPopup("<strong>You are here</strong>").openPopup();

    mapInstanceRef.current = map;

    const overpassQuery = `[out:json][timeout:15];(
      node["amenity"~"gym|hospital|doctors|clinic|yoga_studio|community_centre|social_centre|place_of_worship|spa|therapist|physiotherapist|dietitian"](around:1500,${userPos[0]},${userPos[1]});
      node["leisure"~"fitness_centre|yoga|sports_centre|sports_hall"](around:1500,${userPos[0]},${userPos[1]});
      node["healthcare"~"counselling|psychotherapist|physiotherapist|nutritionist"](around:1500,${userPos[0]},${userPos[1]});
    );out 25;`;

    fetch(`https://overpass-api.de/api/interpreter?data=${encodeURIComponent(overpassQuery)}`)
      .then((r) => r.json())
      .then((data) => {
        const places = (data.elements ?? [])
          .filter((el: any) => el.tags?.name)
          .map((el: any) => ({
            name: el.tags.name,
            lat: el.lat,
            lng: el.lon,
            type: el.tags.amenity || el.tags.leisure || el.tags.healthcare || "other",
            address: [el.tags["addr:housenumber"], el.tags["addr:street"], el.tags["addr:city"]]
              .filter(Boolean).join(", "),
          }));
        setNearbyPlaces(places);

        places.forEach((place: any) => {
          const m = L.marker([place.lat, place.lng]).addTo(mapInstanceRef.current!);
          m.bindPopup(`<strong>${escapeHtml(place.name)}</strong><br/><small>${escapeHtml(place.type)}</small>`);
          m.on("click", () => onSelect(place));
          markersRef.current.push(m);
        });
      })
      .catch(() => {})
      .finally(() => setNearbyLoading(false));

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const doSearch = useCallback(async () => {
    if (!searchQ.trim()) return;
    setSearching(true);
    try {
      const url = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(searchQ)}&format=json&limit=8&addressdetails=1&viewbox=${userPos[1] - 0.05},${userPos[0] + 0.05},${userPos[1] + 0.05},${userPos[0] - 0.05}&bounded=0`;
      const res = await fetch(url, { headers: { "Accept-Language": "en" } });
      const data = await res.json();
      setSearchResults(data);
    } catch {}
    finally { setSearching(false); }
  }, [searchQ, userPos]);

  const selectResult = (r: any) => {
    const place = {
      name: r.name || r.display_name.split(",")[0],
      address: r.display_name,
      lat: parseFloat(r.lat),
      lng: parseFloat(r.lon),
    };
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([place.lat, place.lng], 16);
      const m = L.marker([place.lat, place.lng]).addTo(mapInstanceRef.current);
      m.bindPopup(`<strong>${escapeHtml(place.name)}</strong>`).openPopup();
    }
    onSelect(place);
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
          <Input
            placeholder="Search for a gym, clinic, yoga studio…"
            value={searchQ}
            onChange={(e) => setSearchQ(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && doSearch()}
            className="pl-8"
            aria-label="Search for a wellness place"
          />
        </div>
        <Button variant="outline" onClick={doSearch} disabled={searching} aria-label="Search">
          {searching ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
        </Button>
      </div>

      {searchResults.length > 0 && (
        <div className="rounded-md border bg-white shadow-sm overflow-hidden max-h-32 overflow-y-auto" role="listbox" aria-label="Search results">
          {searchResults.map((r) => (
            <button
              key={r.place_id}
              role="option"
              aria-selected="false"
              className="w-full text-left px-3 py-2 hover:bg-muted/60 text-sm border-b last:border-0 focus-visible:outline-none focus-visible:bg-muted/60"
              onClick={() => selectResult(r)}
            >
              <div className="font-medium text-navy truncate">{r.name || r.display_name.split(",")[0]}</div>
              <div className="text-xs text-muted-foreground truncate">{r.display_name}</div>
            </button>
          ))}
        </div>
      )}

      <div ref={mapRef} className="w-full rounded-lg border overflow-hidden" style={{ height: 280 }} aria-label="Map of nearby wellness places" role="application" />

      {nearbyLoading && (
        <p className="text-xs text-muted-foreground flex items-center gap-1">
          <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" /> Loading nearby wellness places…
        </p>
      )}
      {!nearbyLoading && nearbyPlaces.length > 0 && (
        <p className="text-xs text-muted-foreground">
          <strong>{nearbyPlaces.length}</strong> nearby wellness places shown as pins — tap one to select it, or search above.
        </p>
      )}

      <div className="pt-1">
        <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Tap a pin on the map or select from nearby:</p>
        <div className="flex flex-wrap gap-2 max-h-28 overflow-y-auto">
          {nearbyPlaces.slice(0, 12).map((p, i) => {
            const meta = PLACE_TYPE_LABELS[p.type] ?? PLACE_TYPE_LABELS.other;
            const Icon = meta.icon;
            return (
              <button
                key={i}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs hover:bg-teal/10 hover:border-teal/40 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--green))]"
                onClick={() => onSelect(p)}
                aria-label={`Select ${p.name}`}
              >
                <Icon className="h-3 w-3 text-[hsl(var(--green))]" aria-hidden="true" />
                {p.name}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex justify-between pt-2 border-t">
        <Button variant="ghost" size="sm" onClick={onBack}>← Back</Button>
        <Button variant="outline" size="sm" onClick={() => onSelect({ name: "", address: "" })}>Enter manually →</Button>
      </div>
    </div>
  );
}

function FormStep({
  selectedPlace, onChangePlace, visitType, onVisitTypeChange,
  notes, onNotesChange, onSubmit, saving, onCancel,
}: {
  selectedPlace: { name: string; address: string } | null;
  onChangePlace: () => void;
  visitType: string;
  onVisitTypeChange: (v: string) => void;
  notes: string;
  onNotesChange: (v: string) => void;
  onSubmit: (manualName?: string, manualAddress?: string) => void;
  saving: boolean;
  onCancel: () => void;
}) {
  const [placeName, setPlaceName] = useState(selectedPlace?.name ?? "");
  const [placeAddress, setPlaceAddress] = useState(selectedPlace?.address ?? "");

  const canSubmit = placeName.trim() && visitType;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border bg-muted/30 p-3 space-y-1">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Selected place</p>
        {selectedPlace?.name ? (
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-medium text-navy">{selectedPlace.name}</p>
              {selectedPlace.address && <p className="text-xs text-muted-foreground">{selectedPlace.address}</p>}
            </div>
            <Button variant="ghost" size="sm" onClick={onChangePlace} className="text-xs h-7 shrink-0">Change</Button>
          </div>
        ) : (
          <div className="space-y-2">
            <div>
              <Label htmlFor="visit-place-name">Place name <span aria-hidden="true">*</span></Label>
              <Input
                id="visit-place-name"
                value={placeName}
                onChange={(e) => setPlaceName(e.target.value)}
                placeholder="e.g. Downtown YMCA, Dr. Smith's Office, Sunrise Yoga"
                aria-required="true"
              />
            </div>
            <div>
              <Label htmlFor="visit-place-addr">Address (optional)</Label>
              <Input
                id="visit-place-addr"
                value={placeAddress}
                onChange={(e) => setPlaceAddress(e.target.value)}
                placeholder="e.g. 123 Main St, Chicago, IL"
              />
            </div>
            <Button variant="outline" size="sm" onClick={onChangePlace} className="text-xs">
              ← Pick from map instead
            </Button>
          </div>
        )}
      </div>

      <div>
        <Label htmlFor="visit-type">Visit type <span aria-hidden="true">*</span></Label>
        <Select value={visitType} onValueChange={onVisitTypeChange}>
          <SelectTrigger id="visit-type" aria-required="true">
            <SelectValue placeholder="What kind of visit was this?" />
          </SelectTrigger>
          <SelectContent>
            {VISIT_TYPES.map((t) => <SelectItem key={t} value={t}>{t}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>

      <div>
        <Label htmlFor="visit-notes">Notes (optional)</Label>
        <Textarea
          id="visit-notes"
          rows={3}
          value={notes}
          onChange={(e) => onNotesChange(e.target.value)}
          placeholder="How did it go? What did you work on?"
        />
      </div>

      <div className="flex justify-between pt-2">
        <Button variant="ghost" onClick={onCancel}>Cancel</Button>
        <Button
          className="bg-[hsl(var(--green))] hover:bg-[hsl(var(--green))]/90"
          onClick={() => selectedPlace?.name ? onSubmit() : onSubmit(placeName, placeAddress)}
          disabled={!canSubmit || saving}
        >
          {saving
            ? <><Loader2 className="h-4 w-4 animate-spin mr-1.5" aria-hidden="true" /> Saving…</>
            : <><Check className="h-4 w-4 mr-1.5" aria-hidden="true" /> Confirm Visit</>}
        </Button>
      </div>
    </div>
  );
}
