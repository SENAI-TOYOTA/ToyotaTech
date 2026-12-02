export function canUseCorollaAltisImage(model?: string) {
  return (model ?? "").toLowerCase().includes("corolla altis");
}

export function canUseHiluxSrxImage(model?: string) {
  return (model ?? "").toLowerCase().includes("hilux srx");
}
