export type Device = {
  userAgent: string
  maxTouchPoints: number
  standalone: boolean // true when opened from the Home Screen icon
}

// iPads report themselves as Macs, but Macs have no touch screen.
export function isAppleMobile({ userAgent, maxTouchPoints }: Device): boolean {
  return /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1)
}

// iOS has no install pop-up, so we show the steps ourselves until the app is installed.
export function needsInstallGuide(device: Device): boolean {
  return isAppleMobile(device) && !device.standalone
}

export function currentDevice(): Device {
  return {
    userAgent: navigator.userAgent,
    maxTouchPoints: navigator.maxTouchPoints,
    standalone: window.matchMedia('(display-mode: standalone)').matches,
  }
}
