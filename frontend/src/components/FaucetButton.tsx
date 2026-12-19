import { useState } from "react";
import { requestTestnetXlm } from "../lib/faucet";

export function FaucetButton({ address, network, onFunded }: { address: string; network: string; onFunded?: () => void }) {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  if (network.toLowerCase() !== "testnet") return null;
  return <div><button type="button" disabled={loading} onClick={async () => { setLoading(true); setMessage(""); try { await requestTestnetXlm(address); setMessage("Testnet XLM requested."); onFunded?.(); } catch (error) { setMessage(error instanceof Error ? error.message : "Friendbot request failed."); } finally { setLoading(false); } }}>{loading ? "Requesting…" : "Get testnet XLM"}</button>{message && <span role="status">{message}</span>}</div>;
}
