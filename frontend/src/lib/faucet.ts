export async function requestTestnetXlm(address: string): Promise<void> {
  if (!address.trim()) throw new Error("Connect a wallet before requesting testnet XLM.");
  const response = await fetch(`https://friendbot.stellar.org/?addr=${encodeURIComponent(address)}`);
  if (!response.ok) throw new Error(`Friendbot rejected the funding request (${response.status}).`);
}
