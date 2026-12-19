import { useState } from "react";
import { LoaderCircle, ShieldAlert } from "lucide-react";
import type { Milestone } from "../lib/stellar";

/** Milestone states the contract accepts in `raise_dispute`. */
const disputableStatuses = ["ProofSubmitted", "ConfirmedHeld"];

type DisputeFormProps = {
  milestones: Milestone[];
  busy: boolean;
  onSubmit: (milestoneIndex: number, reason: string, disputedAmount?: number) => Promise<boolean>;
};

export function DisputeForm({ milestones, busy, onSubmit }: DisputeFormProps) {
  const disputable = milestones
    .map((milestone, index) => ({ milestone, index }))
    .filter(({ milestone }) => disputableStatuses.includes(milestone.status));
  const [selected, setSelected] = useState("");
  const [reason, setReason] = useState("");
  const [partial, setPartial] = useState(false);
  const [disputedAmount, setDisputedAmount] = useState("");
  const milestoneIndex = selected === "" ? disputable[0]?.index : Number(selected);
  const activeMilestone = milestoneIndex === undefined ? undefined : milestones[milestoneIndex];
  const totalAmount = activeMilestone ? Number(activeMilestone.amount) : 0;
  const parsedDisputed = partial ? Number(disputedAmount) : totalAmount;
  const disputedValid = !partial || (disputedAmount.trim() !== "" && Number.isFinite(parsedDisputed) && parsedDisputed > 0 && parsedDisputed <= totalAmount);
  const undisputedAmount = disputedValid ? Math.max(totalAmount - parsedDisputed, 0) : 0;

  if (!disputable.length) {
    return <p className="form-hint">No milestone has a submitted proof to dispute.</p>;
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (milestoneIndex === undefined || !reason.trim() || !disputedValid) return;
    const amount = partial ? parsedDisputed : undefined;
    if (await onSubmit(milestoneIndex, reason.trim(), amount)) {
      setReason("");
      setSelected("");
      setPartial(false);
      setDisputedAmount("");
    }
  }

  return (
    <form className="action-form dispute-form" onSubmit={handleSubmit} aria-label="Raise dispute">
      <select aria-label="Milestone to dispute" value={milestoneIndex ?? ""} onChange={(event) => setSelected(event.target.value)}>
        {disputable.map(({ milestone, index }) => <option key={index} value={index}>Milestone {index + 1} · {milestone.name}</option>)}
      </select>
      <label className="checkbox-field">
        <input type="checkbox" checked={partial} onChange={(event) => { setPartial(event.target.checked); if (!event.target.checked) setDisputedAmount(""); }} />
        Partial dispute
      </label>
      {partial && (
        <input
          type="number"
          aria-label="Disputed amount"
          placeholder={`Amount to dispute (max ${totalAmount})`}
          value={disputedAmount}
          min={0}
          max={totalAmount}
          step="any"
          onChange={(event) => setDisputedAmount(event.target.value)}
          required
        />
      )}
      {activeMilestone && (
        <div className="dispute-split" aria-label="Dispute amount split">
          <span>Disputed: {disputedValid ? parsedDisputed : 0}</span>
          <span>Undisputed: {undisputedAmount}</span>
        </div>
      )}
      <textarea aria-label="Dispute reason" placeholder="Why is this proof being disputed?" value={reason} onChange={(event) => setReason(event.target.value)} maxLength={280} required />
      <button className="primary-button danger-button" disabled={busy || !reason.trim() || !disputedValid}>{busy ? <LoaderCircle className="spin" size={15} /> : <ShieldAlert size={15} />}{busy ? "Signing" : "Raise dispute"}</button>
    </form>
  );
}
