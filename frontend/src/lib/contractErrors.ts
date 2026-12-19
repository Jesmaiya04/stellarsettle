const contractErrors: Record<string, string> = {
  "1": "The contract is already initialized.",
  "2": "The contract has not been initialized.",
  "3": "You are not authorized to perform this action.",
  "4": "The requested stream or shipment was not found.",
  "5": "The amount must be greater than zero.",
  "6": "The duration is invalid.",
  "7": "The stream is no longer active.",
  "8": "There is not enough balance for this operation.",
  "9": "The contract rejected the operation because of an arithmetic overflow.",
  "10": "The recipient address is invalid.",
};

export function contractErrorMessage(code: string | number): string {
  const key = String(code);
  return contractErrors[key] || `The contract rejected the operation (error ${key}).`;
}

export function extractContractErrorCode(error: unknown): string {
  if (error && typeof error === "object") {
    const value = error as { code?: unknown; errorCode?: unknown; message?: unknown };
    if (typeof value.code === "string" || typeof value.code === "number") return String(value.code);
    if (typeof value.errorCode === "string" || typeof value.errorCode === "number") return String(value.errorCode);
    if (typeof value.message === "string") {
      const match = value.message.match(/(?:error|code)\s*[:#]?\s*(\d+)/i);
      if (match) return match[1];
    }
  }
  const text = typeof error === "string" ? error : "UNKNOWN";
  return text.match(/(?:error|code)\s*[:#]?\s*(\d+)/i)?.[1] || text;
}
