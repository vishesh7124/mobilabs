import { useState } from "react";
import { ShieldCheck, Link2, Unlink, Undo2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { decide, person, type Registry, type Status } from "@/lib/registry";
import { Identity } from "./registration";
export function Review({
  db,
  update,
  supervisor,
  enter,
  reconnect,
}: {
  db: Registry;
  update: (next: Registry) => void;
  supervisor: boolean;
  enter: () => void;
  reconnect: () => void;
}) {
  const [decision, setDecision] = useState<{
    id: string;
    status: Status;
  } | null>(null);
  if (!db.online)
    return (
      <div className="empty">
        <h2>Link review requires a connection</h2>
        <Button onClick={reconnect}>Reconnect & sync</Button>
      </div>
    );
  if (!supervisor)
    return (
      <div className="empty role">
        <ShieldCheck />
        <h2>Supervisor access</h2>
        <p>
          Compare likely duplicates and approve or undo links in a demo
          supervisor session.
        </p>
        <Button onClick={enter}>Continue as supervisor</Button>
      </div>
    );
  const labels = {
    Linked: "Link records",
    Separate: "Keep separate",
    Pending: "Reopen review",
  };
  return (
    <div className="reviews">
      {db.reviews.map((r) => {
        const a = person(db, r.a),
          b = person(db, r.b);
        const nameAge = a.name === b.name && a.age === b.age;
        return (
          <section key={r.id} className="review">
            <div className="spread">
              <h2>
                {r.status === "Pending"
                  ? "Possible duplicate"
                  : r.status === "Linked"
                    ? "Linked records"
                    : "Separate records"}
              </h2>
              <span className="label-status">{r.status}</span>
            </div>
            <div className="compare">
              <Identity p={a} db={db} />
              <Identity p={b} db={db} />
            </div>
            <p>
              {nameAge ? "Same name and age. " : "Confirm the name and age. "}
              {a.phone !== b.phone
                ? "Different phone details. "
                : "Shared contact details. "}
              Verify identity with the patient before linking.
            </p>
            <div className="buttons">
              {r.status === "Pending" ? (
                <>
                  <Button
                    variant="outline"
                    onClick={() =>
                      setDecision({ id: r.id, status: "Separate" })
                    }
                  >
                    <Unlink />
                    Keep separate
                  </Button>
                  <Button
                    onClick={() => setDecision({ id: r.id, status: "Linked" })}
                  >
                    <Link2 />
                    Link records
                  </Button>
                </>
              ) : (
                <Button
                  variant="outline"
                  onClick={() => setDecision({ id: r.id, status: "Pending" })}
                >
                  <Undo2 />
                  {r.status === "Linked" ? "Undo link" : "Reopen decision"}
                </Button>
              )}
            </div>
          </section>
        );
      })}
      {decision && (
        <Dialog
          open
          onOpenChange={(v) => {
            if (!v) setDecision(null);
          }}
        >
          <DialogContent>
            <DialogTitle>{labels[decision.status]}?</DialogTitle>
            <DialogDescription>
              {decision.status === "Linked"
                ? "Confirm that both records belong to the same person. Both original IDs are retained."
                : "This decision keeps both original profiles and is recorded in the activity log."}
            </DialogDescription>
            <div className="buttons">
              <Button variant="outline" onClick={() => setDecision(null)}>
                Cancel
              </Button>
              <Button
                onClick={() => {
                  update(decide(db, decision.id, decision.status));
                  setDecision(null);
                }}
              >
                Confirm decision
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
