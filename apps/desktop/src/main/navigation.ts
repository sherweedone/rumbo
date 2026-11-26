// Solo la propia interfaz de Rumbo puede cargarse en la ventana. Un archivo soltado fuera de la zona
// de arrastre o un enlace externo no debe sacar al usuario de la app.
export function isInternalUrl(url: string, devServerUrl?: string): boolean {
  if (devServerUrl && url.startsWith(devServerUrl)) return true
  return url.startsWith('file://') && url.includes('/renderer/index.html')
}
