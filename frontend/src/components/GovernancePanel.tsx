import { useEffect, useState } from "react";
import type { GovernanceProposal } from "../lib/governance";
import { proposalIsExpired, proposalVoteLabel } from "../lib/governance";

export function GovernancePanel({ proposals, isAdmin, onVote }: { proposals: GovernanceProposal[]; isAdmin: boolean; onVote: (id: string) => Promise<void> }) {
  const [, setNow] = useState(Date.now());
  useEffect(() => { const timer = window.setInterval(() => setNow(Date.now()), 1000); return () => window.clearInterval(timer); }, []);
  if (!isAdmin) return null;
  return <section className="panel" aria-label="Governance proposals"><div className="panel-heading"><div><div className="section-kicker">ADMIN</div><h2>Governance</h2></div></div><ul>{proposals.map((proposal) => { const expired = proposalIsExpired(proposal); return <li key={proposal.id}><strong>{proposal.title}</strong><span>{proposalVoteLabel(proposal)}</span><span>{expired ? "Timelock expired" : `Timelock until ${new Date(proposal.expiresAt).toLocaleString()}`}</span><button type="button" disabled={expired || proposal.voted} onClick={() => void onVote(proposal.id)}>{proposal.voted ? "Vote submitted" : "Submit vote"}</button></li>; })}</ul></section>;
}
