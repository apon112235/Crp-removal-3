export function isHeadsetOrBluetoothLabel(label: string): boolean {
  const lower = label.toLowerCase();
  return (
    lower.includes('bluetooth') ||
    lower.includes('headset') ||
    lower.includes('headphone') ||
    lower.includes('earphone') ||
    lower.includes('airpods') ||
    lower.includes('buds') ||
    lower.includes('hands-free') ||
    lower.includes('handsfree') ||
    lower.includes('usb') ||
    lower.includes('external')
  );
}

export async function enumerateStudioDevices(): Promise<{ audioInputs: MediaDeviceInfo[] }> {
  if (typeof navigator === 'undefined' || !navigator.mediaDevices?.enumerateDevices) {
    return { audioInputs: [] };
  }
  const all = await navigator.mediaDevices.enumerateDevices();
  const audioInputs = all.filter((d) => d.kind === 'audioinput');
  return { audioInputs };
}

export function formatDeviceLabel(
  device: MediaDeviceInfo,
  index: number,
  _kind: 'audio' | 'video',
  lang: 'bn' | 'en'
): string {
  if (device.label && device.label.trim().length > 0) {
    return device.label.trim();
  }
  return lang === 'bn'
    ? `মাইক্রোফোন / হেডসেট ${index + 1}`
    : `Microphone / Headset ${index + 1}`;
}

export function pickPreferredHeadsetMicId(audioInputs: MediaDeviceInfo[]): string {
  if (audioInputs.length === 0) return '';
  const headset = audioInputs.find((d) => isHeadsetOrBluetoothLabel(d.label));
  return headset ? headset.deviceId : audioInputs[0].deviceId;
}
