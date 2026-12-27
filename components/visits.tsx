import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowRight,
  Check,
  ChevronLeft,
  ChevronRight,
  CloudCheck,
  CloudOff,
  Copy,
  Eye,
  EyeOff,
  Printer,
  Search,
  X,
  UserRound,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { camp, person, links, type Registry, type Visit } from "@/lib/registry";
import { cn } from "@/lib/utils";

export function time(at: number) {
  return new Date(at)
    .toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    })
    .toUpperCase();
}
function Slip({
  db,
  visit,
  review,
  reconnect,
}: {
  db: Registry;
  visit: Visit;
  review: () => void;
  reconnect: () => void;
}) {
  const p = person(db, visit.patient);
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState(false);
  const flagged = db.reviews.some(
    (r) => r.status === "Pending" && (r.a === p.id || r.b === p.id),
  );
  const linked = links(db, p.id);
  async function copy() {
    try {
      await navigator.clipboard.writeText(p.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1700);
    } catch {
      setError(true);
    }
  }
  return (
    <aside className="preview" id="slip">
      <div className="slip-card">
        <div className="preview-title">
          <h2>Visit slip</h2>
          <span>
            {visit.pending ? (
              <>
                <CloudOff />
                Pending
              </>
            ) : (
              <>
                <CloudCheck />
                Synced
              </>
            )}
          </span>
        </div>
        <section className="ticket">
          <div className="ticket-head">
            <strong>{camp}</strong>
            <span>Provisional</span>
          </div>
          <div className="ticket-body">
            <h3>{p.name}</h3>
            <p>
              {p.approx ? "~" : ""}
              {p.age} years · {p.sex}
            </p>
            <dl>
              <div>
                <dt>Test</dt>
                <dd>{visit.test}</dd>
              </div>
              <div>
                <dt>Check-in</dt>
                <dd>
                  {new Date(visit.at).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                  })}
                  , {time(visit.at)}
                </dd>
              </div>
              <div>
                <dt>Collection</dt>
                <dd>{visit.delivery}</dd>
              </div>
            </dl>
          </div>
          <div className="perforation" />
          <div className="ticket-code">
            <QRCodeSVG
              title="Patient ID QR code"
              value={p.code}
              size={96}
              marginSize={3}
              level="M"
              fgColor="#101010"
            />
            <div>
              <small>Mobilab ID</small>
              <button
                className="code"
                type="button"
                onClick={copy}
                title="Copy patient ID"
              >
                {p.code}
                {copied ? <Check /> : <Copy />}
              </button>
              <small>Report code</small>
              <button
                className="code"
                aria-label={visible ? "Hide report code" : "Reveal report code"}
                onClick={() => setVisible(!visible)}
              >
                <span className="screen-code">
                  {visible ? visit.code : "••••••••"}
                </span>
                <span className="print-code">{visit.code}</span>
                {visible ? <EyeOff /> : <Eye />}
              </button>
            </div>
          </div>
          <div className="print-code">
            Demo visit · Keep this code private. No medical results.
          </div>
        </section>
        {error && <p>Select the patient ID to copy it manually.</p>}
        <Button size="lg" variant="outline" onClick={() => window.print()}>
          <Printer />
          Print slip
        </Button>
        {visit.pending ? (
          <Button onClick={reconnect}>Reconnect & sync</Button>
        ) : flagged ? (
          <Button variant="secondary" onClick={review}>
            Review possible duplicate <ArrowRight />
          </Button>
        ) : linked.length > 0 ? (
          <p>Linked to {linked.join(", ")}</p>
        ) : null}
      </div>
    </aside>
  );
}
export function Visits({
  heading,
  db,
  review,
  reconnect,
  start,
}: {
  heading: React.ReactNode;
  db: Registry;
  review: () => void;
  reconnect: () => void;
  start: () => void;
}) {
  const [filter, setFilter] = useState("All visits");
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const [selected, select] = useState(db.visits[0].id);
  const normalized = query.toLowerCase().trim();
  const filtered = db.visits.filter((v) => {
    const patient = person(db, v.patient);
    return (
      (filter === "All visits" || v.pending) &&
      [patient.name, patient.code, v.test].some((t) =>
        t.toLowerCase().includes(normalized),
      )
    );
  });
  const perPage = 6;
  const page = Math.min(
    index,
    Math.max(0, Math.ceil(filtered.length / perPage) - 1),
  );
  const rows = filtered.slice(page * perPage, (page + 1) * perPage);
  const active = rows.find((v) => v.id === selected) ?? rows[0];
  const pending = db.visits.filter((v) => v.pending).length;
  return (
    <div className={cn("register", !active && "empty-register")}>
      <section className="worklist">
        {heading}
        <div className="tools">
          <div className="filter">
            <Search />
            <Input
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setIndex(0);
              }}
              placeholder="Search name, ID or test"
              aria-label="Search visit register"
            />
            {query && (
              <button aria-label="Clear search" onClick={() => setQuery("")}>
                <X />
              </button>
            )}
          </div>
          <Tabs
            items={["All visits", "Pending sync"]}
            value={filter}
            onChange={(f) => {
              setFilter(f);
              setIndex(0);
            }}
            label="Visit filter"
          />
        </div>
        <div className="list-head visit-grid">
          <span>Patient</span>
          <span>Test ordered</span>
          <span>Check-in</span>
          <span />
        </div>
        {rows.map((v) => {
          const p = person(db, v.patient);
          const initials = p.name
            .split(/\s+/)
            .slice(0, 2)
            .map((s) => s[0])
            .join("");
          return (
            <button
              className={cn("visit-grid visit", active.id === v.id && "chosen")}
              key={v.id}
              aria-pressed={active.id === v.id}
              onClick={() => {
                select(v.id);
                if (window.matchMedia("(max-width: 900px)").matches)
                  document
                    .getElementById("slip")
                    ?.scrollIntoView({ block: "start" });
              }}
            >
              <span className="patient">
                <span
                  className={
                    "avatar tone" + ((p.name.charCodeAt(0) + p.name.length) % 5)
                  }
                >
                  {initials}
                </span>
                <span>
                  <strong>{p.name}</strong>
                  <small>{p.code}</small>
                </span>
              </span>
              <span className="test">{v.test}</span>
              <span className="time">
                {v.pending && <CloudOff aria-label="Pending sync" />}
                {time(v.at)}
              </span>
              <ChevronRight />
            </button>
          );
        })}
        {!rows.length && (
          <div className="empty">
            <UserRound />
            <h2>{query ? "No matching visits" : "All visits synced"}</h2>
            {query ? (
              <Button variant="outline" onClick={start}>
                Start registration
              </Button>
            ) : (
              <Button variant="outline" onClick={() => setFilter("All visits")}>
                View all visits
              </Button>
            )}
          </div>
        )}
        <div className="pager">
          <span>
            {rows.length
              ? `${page * perPage + 1}–${page * perPage + rows.length} of `
              : ""}
            {filtered.length} {filtered.length === 1 ? "visit" : "visits"}
            {pending > 0 ? " · " + pending + " pending" : ""}
          </span>
          <div>
            <Button
              size="icon"
              variant="outline"
              disabled={!page}
              aria-label="Previous page"
              onClick={() => setIndex(page - 1)}
            >
              <ChevronLeft />
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="Next page"
              disabled={(page + 1) * perPage >= filtered.length}
              onClick={() => setIndex(page + 1)}
            >
              <ChevronRight />
            </Button>
          </div>
        </div>
      </section>
      {active && (
        <Slip
          key={active.id}
          db={db}
          visit={active}
          review={review}
          reconnect={reconnect}
        />
      )}
    </div>
  );
}
