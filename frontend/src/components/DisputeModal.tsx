import { useMemo, useState } from "react";
import { AlertTriangle, LoaderCircle, X } from "lucide-react";
import {
  openDisputeWithEvidence,
  openPartialDisputeWithEvidence,
  type Wallet,
} from "../lib/stellar";
import { errorMessage } from "../lib/format";
import "./DisputeModal.css";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  wallet: Wallet;
  shipmentId: string;
  milestoneIndex: number;
  milestoneName: string;
  /** Total amount of the milestone payment, in the token's base units. */
  milestoneAmount?: number;
  /** Human-readable token symbol used when displaying amounts. */
  tokenSymbol?: string;
  onSuccess?: (txHash: string, evidenceHash: string) => Promise<void> | void;
  onError?: (message: string) => void;
  onNotice?: (message: string) => void;
};

function formatAmount(value: number, symbol?: string): string {
  const rounded = Number.isFinite(value) ? value : 0;
  const text = rounded.toLocaleString(undefined, { maximumFractionDigits: 7 });
  return symbol ? `${text} ${symbol}` : text;
}

export function DisputeModal({
  isOpen,
  onClose,
  wallet,
  shipmentId,
  milestoneIndex,
  milestoneName,
  milestoneAmount,
  tokenSymbol,
  onSuccess,
  onError,
  onNotice,
}: Props) {
  const [description, setDescription] = useState("");
  const [disputedAmount, setDisputedAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const total = milestoneAmount ?? 0;
  const supportsPartial = typeof milestoneAmount === "number" && milestoneAmount > 0;

  const parsedAmount = useMemo(() => {
    const raw = disputedAmount.trim();
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  }, [disputedAmount]);

  const amountError = useMemo(() => {
    if (!supportsPartial) return null;
    if (disputedAmount.trim() === "") return null;
    if (parsedAmount === null) return "Enter a valid number.";
    if (parsedAmount <= 0) return "Disputed amount must be greater than zero.";
    if (parsedAmount > total) return "Disputed amount cannot exceed the milestone payment.";
    return null;
  }, [supportsPartial, disputedAmount, parsedAmount, total]);

  const isPartial =
    supportsPartial &&
    parsedAmount !== null &&
    parsedAmount > 0 &&
    parsedAmount < total;

  const undisputedAmount =
    supportsPartial && parsedAmount !== null && parsedAmount > 0 && parsedAmount <= total
      ? total - parsedAmount
      : null;

  const disputedPercent =
    supportsPartial && parsedAmount !== null && parsedAmount > 0 && parsedAmount <= total
      ? (parsedAmount / total) * 100
      : null;

  if (!isOpen) return null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const text = description.trim();
    if (!text || submitting) return;
    if (amountError) return;

    setSubmitting(true);
    onError?.("");
    onNotice?.("");

    try {
      const { txHash, evidenceHash } = isPartial
        ? await openPartialDisputeWithEvidence(
            wallet,
            shipmentId,
            milestoneIndex,
            parsedAmount as number,
            text,
          )
        : await openDisputeWithEvidence(
            wallet,
            shipmentId,
            milestoneIndex,
            text,
          );
      onNotice?.(
        isPartial
          ? `Partial dispute raised on milestone ${milestoneIndex + 1} for ${formatAmount(
              parsedAmount as number,
              tokenSymbol,
            )} · SHA-256: ${evidenceHash.slice(0, 10)}…`
          : `Dispute raised on milestone ${milestoneIndex + 1} · SHA-256: ${evidenceHash.slice(0, 10)}…`,
      );
      if (onSuccess) {
        await onSuccess(txHash, evidenceHash);
      }
      onClose();
    } catch (cause) {
      onError?.(errorMessage(cause, "Dispute transaction failed."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="dispute-modal-backdrop" onClick={onClose} data-testid="dispute-modal-backdrop">
      <div
        className="dispute-modal"
        role="dialog"
        aria-modal="true"
        aria-label="Open dispute modal"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="dispute-modal-header">
          <div className="dispute-modal-title">
            <AlertTriangle className="dispute-modal-icon" size={20} />
            <div>
              <h3>Open Dispute</h3>
              <p className="dispute-modal-subtitle">
                Milestone {milestoneIndex + 1}: {milestoneName}
              </p>
            </div>
          </div>
          <button
            type="button"
            className="dispute-modal-close"
            onClick={onClose}
            aria-label="Close modal"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="dispute-modal-form" aria-label="Dispute form">
          <p className="dispute-modal-hint">
            Provide a description of the issue. The description will be hashed client-side
            using WebCrypto SHA-256 and recorded on-chain via a Soroban transaction with your Freighter wallet.
          </p>

          {supportsPartial && (
            <div className="dispute-modal-amount">
              <label htmlFor="disputed-amount" className="dispute-modal-label">
                Disputed Amount
              </label>
              <input
                id="disputed-amount"
                aria-label="Disputed amount"
                className="dispute-modal-input"
                type="number"
                inputMode="decimal"
                min={0}
                max={total}
                step="any"
                placeholder={`Up to ${formatAmount(total, tokenSymbol)}`}
                value={disputedAmount}
                onChange={(e) => setDisputedAmount(e.target.value)}
                disabled={submitting}
              />
              <p className="dispute-modal-hint">
                Leave blank to dispute the full milestone payment of{" "}
                {formatAmount(total, tokenSymbol)}.
              </p>
              {amountError && (
                <p className="dispute-modal-error" role="alert">
                  {amountError}
                </p>
              )}
              {undisputedAmount !== null && disputedPercent !== null && (
                <div className="dispute-modal-split" data-testid="dispute-amount-split">
                  <div className="dispute-modal-split-row">
                    <span>Disputed</span>
                    <strong data-testid="disputed-amount-value">
                      {formatAmount(parsedAmount as number, tokenSymbol)} (
                      {disputedPercent.toFixed(1)}%)
                    </strong>
                  </div>
                  <div className="dispute-modal-split-row">
                    <span>Undisputed</span>
                    <strong data-testid="undisputed-amount-value">
                      {formatAmount(undisputedAmount, tokenSymbol)} (
                      {(100 - disputedPercent).toFixed(1)}%)
                    </strong>
                  </div>
                </div>
              )}
            </div>
          )}

          <label htmlFor="evidence-description" className="dispute-modal-label">
            Evidence Description
          </label>
          <textarea
            id="evidence-description"
            aria-label="Evidence description"
            className="dispute-modal-textarea"
            placeholder="Describe the discrepancy, defective goods, or missing delivery proof..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            disabled={submitting}
            required
            rows={4}
          />

          <div className="dispute-modal-actions">
            <button
              type="button"
              className="secondary-button"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="primary-button danger-button"
              disabled={submitting || !description.trim() || Boolean(amountError)}
              aria-label="Submit dispute transaction"
            >
              {submitting ? (
                <>
                  <LoaderCircle className="spin" size={15} />
                  Signing & Submitting...
                </>
              ) : isPartial ? (
                "Submit Partial Dispute"
              ) : (
                "Submit Dispute"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
