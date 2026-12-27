import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ClipboardPaste,
  ChevronRight,
  Info,
  Search,
  WifiOff,
  UserPlus,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs } from "@/components/ui/tabs";
import {
  blank,
  camp,
  methods,
  tests,
  lookup,
  links,
  uid,
  scenarios,
  type Method,
  type Person,
  type Query,
  type Registry,
  type CheckIn,
} from "@/lib/registry";

export function Identity({ p, db }: { p: Person; db: Registry }) {
  const linked = links(db, p.id);
  return (
    <div className="identity">
      <strong>{p.name}</strong> ·{" "}
      <span>
        {p.approx ? "~" : ""}
        {p.age} · {p.sex}
      </span>
      <p>
        {p.locality} · {p.phone ? "•••• " + p.phone.slice(-4) : "No phone"}
      </p>
      <small>
        {p.code} · {p.site}
        {p.abha ? " · ABHA" : ""}
      </small>
      {linked.length > 0 && (
        <p className="good">Linked to {linked.join(", ")}</p>
      )}
    </div>
  );
}

function Fields({
  query,
  method,
  update,
}: {
  query: Query;
  method: Method;
  update: (q: Query) => void;
}) {
  const bind = (field: keyof Query) => ({
    value: String(query[field]),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
      update({ ...query, [field]: e.target.value }),
  });
  if (method === "ABHA")
    return (
      <label>
        Demo ABHA number
        <Input
          required
          inputMode="numeric"
          pattern="[0-9]{14}"
          placeholder="14 digits"
          maxLength={14}
          {...bind("abha")}
        />
      </label>
    );
  if (method === "Mobilab ID")
    return (
      <label>
        Patient ID
        <Input
          required
          maxLength={35}
          placeholder="GHY-1001"
          {...bind("code")}
        />
      </label>
    );
  const phone = (
    <label>
      Mobile number {method === "Details" ? "(optional)" : ""}
      <Input
        inputMode="numeric"
        required={method === "Phone"}
        maxLength={10}
        pattern="[0-9]{10}"
        placeholder="10 digits"
        {...bind("phone")}
      />
    </label>
  );
  if (method === "Phone") return phone;
  return (
    <div className="fields">
      <label>
        Full name
        <Input
          {...bind("name")}
          required
          maxLength={64}
          pattern=".*[\p{L}].*"
        />
      </label>
      <label>
        Locality
        <Input
          {...bind("locality")}
          required
          maxLength={60}
          pattern=".*[\p{L}].*"
        />
      </label>
      <label>
        Age in years
        <Input {...bind("age")} required type="number" min={0} max={120} />
      </label>
      <label>
        Sex
        <select {...bind("sex")} required>
          <option value="">Choose</option>
          {["Female", "Male", "Other", "Unknown"].map((item) => (
            <option key={item}>{item}</option>
          ))}
        </select>
      </label>
      {phone}
      <label className="inline-check">
        <Checkbox
          checked={query.approx}
          onCheckedChange={(v) => update({ ...query, approx: v === true })}
        />
        Approximate age
      </label>
    </div>
  );
}
function SampleDetails({ example }: { example: (typeof scenarios)[number] }) {
  const { query: q, method } = example;
  return (
    <aside className="sample" aria-label="Sample details">
      <small>Demo · Sample details</small>
      <h3>{example.label}</h3>
      <p>{example.tip}</p>
      <dl>
        <div>
          <dt>Full name</dt>
          <dd>{q.name}</dd>
        </div>
        <div>
          <dt>Locality</dt>
          <dd>{q.locality}</dd>
        </div>
        <div>
          <dt>Age</dt>
          <dd>{q.age}</dd>
        </div>
        <div>
          <dt>Sex</dt>
          <dd>{q.sex}</dd>
        </div>
        <div className="identifier">
          <dt>{method === "ABHA" ? "Demo ABHA number" : "Mobile number"}</dt>
          <dd>{method === "ABHA" ? q.abha : q.phone || "Leave blank"}</dd>
        </div>
        <div className="sample-order">
          <dt>Test</dt>
          <dd>{example.test}</dd>
        </div>
        <div className="sample-order">
          <dt>Collection</dt>
          <dd>{example.delivery}</dd>
        </div>
      </dl>
    </aside>
  );
}

type Props = {
  db: Registry;
  scenario: number;
  close: () => void;
  onLog: (title: string, detail: string, id: string) => void;
  onRegister: (input: CheckIn) => void;
};
export default function Registration({
  db,
  scenario,
  close,
  onLog,
  onRegister,
}: Props) {
  const example = scenarios[scenario];
  const [method, setMethod] = useState<Method>(example?.method ?? "Phone");
  const [consent, setConsent] = useState("");
  const [query, setQuery] = useState(blank);
  const [searched, setSearched] = useState(false);
  const [choice, setChoice] = useState<Person | "new" | null>(null);
  const [confirmed, setConfirmed] = useState(false);
  const matches = searched ? lookup(db, query, method) : [];
  const existing = choice && choice !== "new" ? choice : undefined;
  const changed = existing && query.phone && existing.phone !== query.phone;
  const phone = existing ? existing.phone : query.phone;
  const shared =
    phone &&
    db.people.some(
      (p) =>
        p.phone === phone &&
        p.id !== existing?.id &&
        (db.online || p.site === camp),
    );
  function update(q: Query) {
    setQuery(q);
    setSearched(false);
  }
  function changeMethod(value: Method) {
    if (method === value) return;
    setMethod(value);
    update(blank);
  }
  function fillExample() {
    if (!example || !consent) return;
    setMethod(example.method);
    const { query: q, method: m } = example;
    update(
      m === "Phone"
        ? { ...blank, phone: q.phone }
        : m === "ABHA"
          ? { ...blank, abha: q.abha }
          : { ...q },
    );
  }
  function permission(allow: boolean) {
    const id = allow ? uid() : "";
    setConsent(id);
    update(blank);
    onLog(
      allow ? "Consent recorded" : "Consent withdrawn",
      "Profile lookup and visit registration",
      id || consent,
    );
  }
  function search(e: FormEvent) {
    e.preventDefault();
    if (!consent) return;
    setQuery({
      ...query,
      name: query.name.trim(),
      locality: query.locality.trim(),
    });
    setSearched(true);
    onLog(
      "Patient lookup",
      method + " · " + (db.online ? "All sites" : "Cached records"),
      consent,
    );
  }
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!confirmed || !consent || !choice) return;
    const form = new FormData(e.currentTarget);
    onRegister({
      existing,
      query,
      test: String(form.get("test")),
      delivery: String(form.get("delivery")),
      consent,
    });
  }
  return (
    <Dialog
      open
      onOpenChange={(v) => {
        if (!v) close();
      }}
    >
      <DialogContent
        className={example ? "checkin guided" : "checkin sm:max-w-xl"}
      >
        {example && <SampleDetails example={example} />}
        <div
          className="workflow"
          key={choice ? "visit" : searched ? "matches" : "lookup"}
        >
          <DialogHeader>
            <DialogTitle>
              {choice
                ? "Confirm visit"
                : searched
                  ? matches.length
                    ? "Patient matches"
                    : "No matching profile"
                  : "New registration"}
            </DialogTitle>
            <DialogDescription>
              {choice
                ? "Check the patient and collection preference before saving."
                : searched
                  ? matches.length
                    ? matches.length +
                      " possible match" +
                      (matches.length === 1 ? "" : "es") +
                      " · Confirm identity with the patient."
                    : db.online
                      ? "Try another identifier or register by details."
                      : "After reconnecting, the tablet will check new profiles against other sites."
                  : example
                    ? "Record consent, then type the sample details or fill them in with one click."
                    : "Start with consent, then look up the patient before creating a profile."}
            </DialogDescription>
          </DialogHeader>
          {!db.online && (
            <div className="notice">
              <WifiOff />
              Offline · Only cached camp records are available.
            </div>
          )}
          {choice ? (
            <form onSubmit={submit} className="stack">
              <button
                type="button"
                className="back"
                onClick={() => {
                  setChoice(null);
                  setConfirmed(false);
                }}
              >
                <ArrowLeft />
                Back to search results
              </button>
              <div className="person-block">
                {existing ? (
                  <Identity p={existing} db={db} />
                ) : (
                  <>
                    <strong>{query.name}</strong>
                    <p>
                      {query.approx ? "~" : ""}
                      {query.age} · {query.sex} · {query.locality} · New patient
                    </p>
                  </>
                )}
              </div>
              {changed ? (
                <p className="notice">
                  The phone differs from the saved contact. Verify identity and
                  arrange in-person pickup.
                </p>
              ) : shared ? (
                <p className="notice">
                  Shared phone. Send only a generic notice and give the patient
                  their own visit code.
                </p>
              ) : null}
              {choice === "new" && matches.length > 0 && (
                <p className="notice">
                  The new record will remain separate. Similar identities go to
                  a supervisor.
                </p>
              )}
              <div className="fields">
                <label>
                  Requested test
                  <select name="test" defaultValue={example?.test}>
                    {tests.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <label>
                  Report collection
                  <select name="delivery" defaultValue={example?.delivery}>
                    {phone && !changed && <option>Phone notification</option>}
                    <option>Beltola pickup</option>
                    <option>Dispur pickup</option>
                  </select>
                </label>
              </div>
              <label className="permission">
                <Checkbox
                  checked={confirmed}
                  onCheckedChange={(v) => setConfirmed(v === true)}
                />
                I confirmed the patient’s identity and collection preference.
              </label>
              <Button disabled={!confirmed} size="lg">
                <Check />
                Register visit
              </Button>
            </form>
          ) : (
            <>
              {!searched ? (
                <>
                  <label className="permission">
                    <Checkbox
                      checked={!!consent}
                      onCheckedChange={(v) => permission(v === true)}
                    />
                    <span>
                      Patient consent obtained
                      <small>
                        I explained how their details will be used to find their
                        profile and register this visit.
                      </small>
                    </span>
                  </label>
                  <Tabs
                    items={methods}
                    value={method}
                    onChange={changeMethod}
                    label="Search by"
                  />
                  <form className="stack" onSubmit={search} autoComplete="off">
                    {example && (
                      <button
                        type="button"
                        className="fill-sample"
                        disabled={!consent}
                        onClick={fillExample}
                      >
                        <ClipboardPaste />
                        Fill sample details
                      </button>
                    )}
                    <fieldset disabled={!consent}>
                      <Fields method={method} query={query} update={update} />
                    </fieldset>
                    <Button size="lg" disabled={!consent}>
                      <Search />
                      Search patients
                    </Button>
                  </form>
                </>
              ) : (
                <section id="matches" className="matches">
                  <button
                    type="button"
                    className="back"
                    onClick={() => setSearched(false)}
                  >
                    <ArrowLeft />
                    Back to lookup
                  </button>
                  {matches.length > 1 && method === "Phone" && (
                    <p className="notice">
                      <Info />
                      Shared number. Confirm name and age before selecting.
                    </p>
                  )}
                  {matches.length > 0 && (
                    <div className="match-list">
                      {matches.map((p) => (
                        <button
                          key={p.id}
                          className="match"
                          onClick={() => setChoice(p)}
                        >
                          <Identity p={p} db={db} />
                          <ChevronRight />
                        </button>
                      ))}
                    </div>
                  )}
                  {method === "Details" ? (
                    <Button variant="outline" onClick={() => setChoice("new")}>
                      <UserPlus />
                      {matches.length
                        ? "Create a separate profile"
                        : "Create new profile"}
                    </Button>
                  ) : (
                    <Button
                      variant="link"
                      onClick={() => {
                        setMethod("Details");
                        update({ ...blank, phone: query.phone });
                      }}
                    >
                      Search by details to register <ArrowRight />
                    </Button>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
