"use client";
import { useEffect, useState } from "react";
import {
  BadgeCheck,
  CloudCheck,
  CloudOff,
  Phone,
  Play,
  ChevronRight,
  Plus,
  RotateCcw,
  ShieldCheck,
  Smartphone,
  Users,
  WifiOff,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { NumberTicker } from "@/components/ui/number-ticker";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { Visits, time } from "@/components/visits";
import Registration from "@/components/registration";
import { Review } from "@/components/review";
import {
  camp,
  checkIn,
  connection,
  seed,
  event,
  scenarios,
  type Registry,
  type CheckIn,
} from "@/lib/registry";

const storageKey = "mobilab-demo-next-v1";
const pages = ["Visit register", "Link review", "Activity log"] as const;
const scenarioIcons = [Users, Phone, WifiOff, BadgeCheck, Smartphone];
function load(): Registry {
  const value = localStorage.getItem(storageKey);
  return value ? JSON.parse(value) : seed();
}
function Brand() {
  return (
    <div className="brand">
      <span className="mark" aria-hidden="true" />
      MobiLab
    </div>
  );
}
export default function Desk() {
  const [db, setDb] = useState<Registry>();
  const [screen, setScreen] = useState(0);
  const [registration, setRegistration] = useState<number | null>(null);
  const [reset, setReset] = useState(false);
  const [demos, setDemos] = useState(false);
  const [supervisor, setSupervisor] = useState(false);
  const [notice, setNotice] = useState("");
  const [saved, setSaved] = useState(true);
  function save(next: Registry) {
    setDb(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }
  useEffect(() => {
    try {
      save(load());
    } catch {
      setDb(seed());
      setSaved(false);
    }
    function refresh(e: StorageEvent) {
      if (e.key !== storageKey) return;
      setDb(load());
      setRegistration(null);
      setReset(false);
      setSupervisor(false);
      setNotice(
        "The demo changed in another tab. Please check the current records.",
      );
    }
    window.addEventListener("storage", refresh);
    return () => window.removeEventListener("storage", refresh);
  }, []);
  if (!db)
    return (
      <div className="boot">
        <Brand />
      </div>
    );
  const state = db;
  const pending = db.reviews.filter((r) => r.status === "Pending").length;
  const unsynced = db.visits.filter((v) => v.pending).length;
  function navigate(index: number) {
    setDemos(false);
    setSupervisor(false);
    setNotice("");
    setScreen(index);
  }
  function toggle(online: boolean) {
    const next = connection(state, online);
    save(next);
    setSupervisor(false);
    if (online)
      setNotice(
        unsynced
          ? `${unsynced} visit(s) synced. ${next.reviews.filter((r) => r.status === "Pending").length} possible duplicate(s) to review.`
          : "Back online. All visits synced.",
      );
    else setNotice("");
  }
  function start(index = -1) {
    navigate(0);
    if (index >= 0) save(connection(state, !scenarios[index].offline));
    setRegistration(index);
  }
  function complete(input: CheckIn) {
    save(checkIn(state, input));
    if (window.matchMedia("(max-width: 900px)").matches)
      requestAnimationFrame(() =>
        document.getElementById("slip")?.scrollIntoView({ block: "start" }),
      );
    setRegistration(null);
    setNotice(
      state.online
        ? "Visit registered. Your slip is ready to print."
        : "Visit saved locally. Reconnect to check for duplicate profiles.",
    );
  }
  const heading = (
    <div className="page-heading">
      <p>
        {camp} <span>·</span>{" "}
        {new Date().toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        })}
      </p>
      <div className="spread">
        <h1>{pages[screen]}</h1>
        <Button
          variant="outline"
          className="launch"
          onClick={() => setDemos(true)}
        >
          <Play />
          Demo scenarios
        </Button>
      </div>
    </div>
  );
  return (
    <div className="desk">
      <header className="topbar">
        <div className="frame">
          <Brand />
          <nav aria-label="Main">
            {pages.map((label, i) => (
              <button
                key={label}
                aria-current={screen === i ? "page" : undefined}
                onClick={() => navigate(i)}
              >
                {label}
                {i === 1 && pending > 0 && (
                  <NumberTicker
                    startValue={pending}
                    value={pending}
                    aria-label={pending + " pending"}
                  />
                )}
              </button>
            ))}
          </nav>
          <label className="connection">
            {db.online ? <CloudCheck /> : <CloudOff />}
            {db.online ? "Online" : "Offline"}
            <Switch
              aria-label="Simulate connectivity"
              checked={db.online}
              onCheckedChange={toggle}
            />
          </label>
          <Button size="lg" onClick={() => start()}>
            <Plus />
            New registration
          </Button>
        </div>
      </header>
      <main>
        <div className="canvas frame">
          {screen !== 0 && heading}
          {!saved && (
            <div className="notice">
              Storage unavailable. Your changes will last until this page
              closes.
            </div>
          )}
          {!db.online && (
            <div className="notice">
              <WifiOff />
              Offline demo · {unsynced} waiting to sync. Search is limited to
              this tablet.
            </div>
          )}
          {notice && (
            <div className="flash" role="status">
              {notice}
              <button
                aria-label="Dismiss message"
                onClick={() => setNotice("")}
              >
                <X />
              </button>
            </div>
          )}
          {screen === 0 && (
            <Visits
              heading={heading}
              key={db.visits[0].id}
              db={db}
              start={() => start()}
              reconnect={() => toggle(true)}
              review={() => navigate(1)}
            />
          )}
          {screen === 1 && (
            <Review
              db={db}
              supervisor={supervisor}
              enter={() => {
                setSupervisor(true);
                save({
                  ...db,
                  events: [
                    event(
                      "Supervisor session",
                      "Opened identity review",
                      "Supervisor",
                    ),
                    ...db.events,
                  ],
                });
              }}
              update={save}
              reconnect={() => toggle(true)}
            />
          )}
          {screen === 2 && (
            <section className="events">
              {db.events.map((e) => (
                <div className="event" key={e.id}>
                  <time>{time(e.at)}</time>
                  <div>
                    <strong>{e.title}</strong>
                    <p>{e.detail}</p>
                  </div>
                  <span>{e.actor}</span>
                </div>
              ))}
            </section>
          )}
          <footer>
            <span>
              <ShieldCheck />
              Fictional records · Saved in this browser
            </span>
            <span>Network and ABHA verification simulated</span>
            <button onClick={() => setReset(true)}>
              <RotateCcw />
              Reset demo
            </button>
          </footer>
        </div>
      </main>
      <Dialog open={demos} onOpenChange={setDemos}>
        <DialogContent className="scenarios">
          <DialogTitle>Demo scenarios</DialogTitle>
          <DialogDescription>
            Choose a fictional patient to practise registration. Each example
            includes the details to enter.
          </DialogDescription>
          <div>
            {scenarios.map(({ label, query, method }, i) => {
              const Icon = scenarioIcons[i];
              return (
                <button key={label} aria-label={label} onClick={() => start(i)}>
                  <Icon />
                  <span>
                    <strong>{label}</strong>
                    <small>
                      {query.name} ·{" "}
                      {method === "Details" ? "Personal details" : method}{" "}
                      lookup
                    </small>
                  </span>
                  <ChevronRight />
                </button>
              );
            })}
          </div>
        </DialogContent>
      </Dialog>
      {registration !== null && (
        <Registration
          db={db}
          scenario={registration}
          close={() => setRegistration(null)}
          onRegister={complete}
          onLog={(title, details, consent) =>
            save({
              ...db,
              events: [
                event(title, details, "Front desk", consent),
                ...db.events,
              ],
            })
          }
        />
      )}
      <Dialog open={reset} onOpenChange={setReset}>
        <DialogContent>
          <DialogTitle>Reset this demo?</DialogTitle>
          <DialogDescription>
            Restore the fictional camp register and clear your demo visits,
            activity and link decisions in this browser.
          </DialogDescription>
          <div className="buttons">
            <Button variant="outline" onClick={() => setReset(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                save(seed());
                navigate(0);
                setReset(false);
              }}
            >
              Reset demo
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
