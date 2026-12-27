export const camp = "Beltola Health Camp";
export const clinic = "Dispur Clinic";
export const methods = ["Phone", "Details", "Mobilab ID", "ABHA"] as const;
export type Method = (typeof methods)[number];
export type Details = {
  name: string;
  age: string;
  sex: string;
  locality: string;
  phone: string;
  approx: boolean;
};
export type Query = Details & { code: string; abha: string };
export type Person = Query & { id: string; site: string };
export type Visit = {
  id: string;
  patient: string;
  test: string;
  delivery: string;
  code: string;
  at: number;
  pending: boolean;
  consent: string;
};
export type Status = "Pending" | "Linked" | "Separate";
export type Review = { id: string; a: string; b: string; status: Status };
export type Activity = {
  id: string;
  at: number;
  title: string;
  detail: string;
  actor: string;
  consent?: string;
};
export type Registry = {
  people: Person[];
  visits: Visit[];
  reviews: Review[];
  events: Activity[];
  online: boolean;
  prefix: string;
  next: number;
};
export const tests = [
  "Glucose",
  "Lipid panel",
  "Haemoglobin",
  "Liver function",
  "Thyroid panel",
  "Complete blood count",
];
export const blank: Query = {
  name: "",
  sex: "",
  age: "",
  locality: "",
  phone: "",
  code: "",
  abha: "",
  approx: false,
};
function profile(
  name: string,
  age: number,
  sex: string,
  locality: string,
  phone = "",
): Query {
  return { ...blank, name, age: String(age), sex, locality, phone };
}
const familyPhone = "9000000011";
type Scenario = {
  label: string;
  tip: string;
  method: Method;
  query: Query;
  test: (typeof tests)[number];
  delivery: "Beltola pickup" | "Dispur pickup" | "Phone notification";
  offline?: boolean;
};
const mira = profile("Mira Sarma", 39, "Female", "Beltola", familyPhone);
const riya = profile("Riya Das", 31, "Female", "Beltola", "9000000022");
const amit = {
  ...profile("Amit Bora", 42, "Male", "Dispur", "9000000044"),
  abha: "99000000000042",
};
export const scenarios: Scenario[] = [
  {
    label: "Shared family phone",
    method: "Phone",
    query: mira,
    test: "Thyroid panel",
    delivery: "Phone notification",
    tip: "Five people share this number. Find Mira by checking her name and age.",
  },
  {
    label: "Changed number",
    method: "Details",
    query: { ...riya, phone: "9000000033" },
    test: "Haemoglobin",
    delivery: "Beltola pickup",
    tip: "Use Riya’s new number. Confirm her age and locality, then arrange pickup.",
  },
  {
    label: "Offline duplicate",
    method: "Details",
    offline: true,
    query: { ...amit, abha: "", phone: "9000000066" },
    test: "Glucose",
    delivery: "Dispur pickup",
    tip: "Amit’s clinic record is outside the camp cache. Register him offline, then reconnect to review the match.",
  },
  {
    label: "Verified ABHA",
    method: "ABHA",
    query: amit,
    test: "Lipid panel",
    delivery: "Phone notification",
    tip: "Search with the 14-digit demo ABHA number. Confirm Amit’s details before using his clinic record.",
  },
  {
    label: "No phone",
    method: "Details",
    query: profile("Anita Deka", 55, "Female", "Khanapara"),
    test: "Complete blood count",
    delivery: "Beltola pickup",
    tip: "Leave the phone blank. Arrange for Anita to collect her printed report at Beltola.",
  },
];
export const uid = () => crypto.randomUUID();
export function event(
  title: string,
  detail: string,
  actor = "Front desk",
  consent?: string,
): Activity {
  return { id: uid(), at: Date.now(), title, detail, actor, consent };
}
export function seed(): Registry {
  const household = [
    ["Ravi", 44, "Male"],
    ["Nina", 19, "Female"],
    ["Kiran", 22, "Male"],
    ["Uma", 68, "Female"],
  ] as const;
  const records = [
    mira,
    ...household.map(([name, age, sex]) =>
      profile(name + " Sarma", age, sex, "Beltola", familyPhone),
    ),
    riya,
    amit,
    profile("Aparna Roy", 29, "Female", "Six Mile", "9000000123"),
    profile("Rahul Barua", 36, "Male", "Basistha", "9000000124"),
    profile("Jonali Nath", 47, "Female", "Beltola"),
    profile("Arup Dutta", 62, "Male", "Survey", "9000000125"),
    profile("Meghna Saikia", 24, "Female", "Beltola", "9000000126"),
    profile("Kabir Ali", 58, "Male", "Dispur", "9000000127"),
    profile("Arup Dutta", 62, "Male", "Survey", "9000000128"),
  ];
  const people = records.map((p, i) => ({
    ...p,
    id: uid(),
    code: "GHY-" + (1001 + i),
    site: [6, 13].includes(i) ? clinic : camp,
  }));
  const visits = [7, 8, 9, 0, 10, 11, 12, 5].map((i, index) => ({
    id: uid(),
    at: Date.now() - (4 + index * 11) * 60000,
    patient: people[i].id,
    code: uid().slice(0, 8).toUpperCase(),
    test: tests[(index + 1) % tests.length],
    delivery: people[i].phone ? "Phone notification" : "Beltola pickup",
    pending: false,
    consent: uid(),
  }));
  const reviews: Review[] = [
    { id: uid(), a: people[13].id, b: people[10].id, status: "Pending" },
  ];
  const events = visits.map((v) => ({
    ...event(
      "Visit registered",
      people.find((p) => p.id === v.patient)!.code + " · " + v.test,
      "Front desk",
      v.consent,
    ),
    at: v.at,
  }));
  return {
    people,
    visits,
    reviews,
    events,
    online: true,
    prefix: uid().slice(0, 5).toUpperCase(),
    next: 1,
  };
}
export function person(db: Registry, id: string) {
  return db.people.find((p) => p.id === id)!;
}
function clean(s: string) {
  return s.toLowerCase().replace(/[^\p{L}\p{M}]/gu, "");
}
function similar(a: Details, b: Details) {
  const sameName = clean(a.name) === clean(b.name);
  const sameFirst =
    clean(a.name.trim().split(/\s+/)[0]) ===
    clean(b.name.trim().split(/\s+/)[0]);
  const closeAge = Math.abs(Number(a.age) - Number(b.age)) <= 1;
  const local = clean(a.locality) === clean(b.locality);
  return (
    a.sex === b.sex &&
    ((sameName && (closeAge || local)) || (sameFirst && closeAge && local))
  );
}
export function lookup(db: Registry, query: Query, method: Method) {
  return db.people.filter((p) => {
    if (!db.online && p.site !== camp) return false;
    if (method === "Phone") return p.phone === query.phone;
    if (method === "ABHA") return p.abha === query.abha;
    if (method === "Mobilab ID")
      return (
        p.code.replaceAll("-", "") ===
        query.code.toUpperCase().trim().replaceAll("-", "")
      );
    return similar(p, query) || (!!query.phone && p.phone === query.phone);
  });
}
// Phone-only matches belong in lookup, never in the supervisor queue.
function flagDuplicates(db: Registry, p: Person) {
  for (const peer of db.people) {
    if (peer.id === p.id || !similar(peer, p)) continue;
    if (
      db.reviews.some(
        (r) => [r.a, r.b].includes(peer.id) && [r.a, r.b].includes(p.id),
      )
    )
      continue;
    db.reviews.unshift({ id: uid(), a: peer.id, b: p.id, status: "Pending" });
    db.events.unshift(
      event("Possible duplicate", peer.code + " and " + p.code, "Sync"),
    );
  }
}
export function connection(db: Registry, online: boolean) {
  if (db.online === online) return db;
  const state = structuredClone(db);
  state.online = online;
  const pending = state.visits.filter((v) => v.pending);
  state.events.unshift(
    event(
      online ? "Reconnected" : "Offline mode",
      online ? pending.length + " visits synced" : "Using camp records only",
      "Tablet",
    ),
  );
  if (online)
    for (const visit of pending) {
      flagDuplicates(state, person(state, visit.patient));
      visit.pending = false;
    }
  return state;
}
export type CheckIn = {
  existing?: Person;
  query: Query;
  test: string;
  delivery: string;
  consent: string;
};
export function checkIn(db: Registry, input: CheckIn) {
  const state = structuredClone(db);
  let p = input.existing;
  if (!p) {
    p = {
      ...input.query,
      abha: "",
      id: uid(),
      code: state.prefix + "-" + String(state.next++).padStart(4, "0"),
      site: camp,
    };
    state.people.push(p);
    state.events.unshift(
      event("Profile created", p.code, "Front desk", input.consent),
    );
  }
  const visit: Visit = {
    id: uid(),
    patient: p.id,
    test: input.test,
    delivery: input.delivery,
    consent: input.consent,
    code: uid().slice(0, 8).toUpperCase(),
    at: Date.now(),
    pending: !state.online,
  };
  state.visits.unshift(visit);
  state.events.unshift(
    event(
      "Visit registered",
      p.code + " · " + input.test,
      "Front desk",
      input.consent,
    ),
  );
  if (state.online) flagDuplicates(state, p);
  return state;
}
export function decide(db: Registry, id: string, status: Status) {
  const state = structuredClone(db);
  const review = state.reviews.find((r) => r.id === id);
  if (!state.online || !review) return db;
  const codes = [review.a, review.b]
    .map((x) => person(state, x).code)
    .join(" and ");
  state.events.unshift(
    event(
      "Link decision",
      codes + " · " + review.status + " → " + status,
      "Supervisor",
    ),
  );
  review.status = status;
  return state;
}
export function links(db: Registry, id: string) {
  const ids = new Set([id]);
  for (const current of ids)
    for (const r of db.reviews) {
      if (r.status !== "Linked") continue;
      if (current === r.a) ids.add(r.b);
      if (current === r.b) ids.add(r.a);
    }
  ids.delete(id);
  return Array.from(ids, (x) => person(db, x).code);
}
