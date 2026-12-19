export function stellarExpertTransactionUrl(hash: string, network: string): string {
  const domain = network.toLowerCase() === "mainnet" ? "stellar.expert" : "testnet.stellar.expert";
  return `https://${domain}/explorer/public/tx/${encodeURIComponent(hash)}`;
}
