export type GovernanceProposal = { id: string; title: string; yesVotes: number; noVotes: number; expiresAt: number; voted?: boolean };
export function proposalIsExpired(proposal: GovernanceProposal, now = Date.now()): boolean { return proposal.expiresAt <= now; }
export function proposalVoteLabel(proposal: GovernanceProposal): string { return `${proposal.yesVotes} yes · ${proposal.noVotes} no`; }
