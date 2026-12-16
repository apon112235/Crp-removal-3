import JSZip from 'jszip';

export interface ApkInspectionResult {
  fileName: string;
  fileSizeBytes: number;
  isApk: boolean;
  entryCount: number;
  isSigned: boolean;
  hasCapacitorConfig: boolean;
  hasWebAssets: boolean;
  hasDexCode: boolean;
  abis: string[];
  detectedAppName: string;
  detectedAppId: string;
  detectedVersionName: string;
  detectedVersionCode: number;
  detectedServerUrl: string;
}

export interface ApkUpdateConfig {
  appName: string;
  appId: string;
  versionName: string;
  versionCode: number;
  serverUrl: string;
}

/**
 * Extracts printable ASCII/UTF-16LE ASCII-like sequences from binary AndroidManifest.xml
 * to detect package IDs (e.g. com.clearframe.studio) when no JSON config is bundled.
 */
function extractReadableStringsFromBinary(bytes: Uint8Array): string[] {
  const results: string[] = [];
  let current = '';
  for (let i = 0; i < bytes.length; i++) {
    const b = bytes[i];
    if (b >= 32 && b <= 126) {
      current += String.fromCharCode(b);
    } else if (b === 0 && i + 1 < bytes.length && bytes[i + 1] >= 32 && bytes[i + 1] <= 126) {
      // skip null byte in UTF-16LE interleaving
    } else {
      if (current.length >= 4) results.push(current);
      current = '';
    }
  }
  if (current.length >= 4) results.push(current);
  return results;
}

export function bumpPatchVersion(version: string): string {
  const parts = version.split('.').map((p) => parseInt(p, 10));
  if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) {
    return `${parts[0]}.${parts[1]}.${parts[2] + 1}`;
  }
  if (parts.length === 2 && parts.every((n) => Number.isFinite(n))) {
    return `${parts[0]}.${parts[1] + 1}.0`;
  }
  return '1.0.1';
}

export async function inspectUploadedApk(file: File): Promise<ApkInspectionResult> {
  const zip = await JSZip.loadAsync(file);
  const paths = Object.keys(zip.files);

  const isSigned = paths.some((p) => /^META-INF\/.*\.(RSA|DSA|EC|SF)$/i.test(p));
  const hasDexCode = paths.some((p) => /^classes\d*\.dex$/i.test(p));
  const hasWebAssets = paths.some((p) => p.startsWith('assets/public/') || p === 'dist/index.html');

  const abiSet = new Set<string>();
  for (const p of paths) {
    const m = /^lib\/([^/]+)\//.exec(p);
    if (m) abiSet.add(m[1]);
  }

  let detectedAppName = 'CRP Remove apk';
  let detectedAppId = 'com.crpremove.apk';
  let detectedVersionName = '1.0.0';
  let detectedVersionCode = 1;
  let detectedServerUrl = window.location.origin;
  let hasCapacitorConfig = false;

  const capEntry = zip.file('assets/capacitor.config.json') || zip.file('capacitor.config.json');
  if (capEntry) {
    hasCapacitorConfig = true;
    try {
      const raw = await capEntry.async('string');
      const parsed = JSON.parse(raw) as {
        appId?: string;
        appName?: string;
        server?: { url?: string };
      };
      if (parsed.appId) detectedAppId = parsed.appId;
      if (parsed.appName) detectedAppName = parsed.appName;
      if (parsed.server?.url) detectedServerUrl = parsed.server.url;
    } catch {
      // ignore malformed JSON
    }
  }

  const pkgEntry = zip.file('package.json');
  if (pkgEntry) {
    try {
      const rawPkg = await pkgEntry.async('string');
      const parsedPkg = JSON.parse(rawPkg) as { version?: string };
      if (parsedPkg.version) detectedVersionName = parsedPkg.version;
    } catch {
      // ignore
    }
  }

  const updateMetaEntry = zip.file('assets/clearframe-update.json');
  if (updateMetaEntry) {
    try {
      const rawMeta = await updateMetaEntry.async('string');
      const meta = JSON.parse(rawMeta) as { versionName?: string; versionCode?: number };
      if (meta.versionName) detectedVersionName = meta.versionName;
      if (typeof meta.versionCode === 'number') detectedVersionCode = meta.versionCode;
    } catch {
      // ignore
    }
  }

  const manifestEntry = zip.file('AndroidManifest.xml');
  if (manifestEntry && !hasCapacitorConfig) {
    try {
      const bytes = await manifestEntry.async('uint8array');
      const strings = extractReadableStringsFromBinary(bytes);
      const pkgCandidate = strings.find(
        (s) =>
          /^[a-z][a-z0-9_]*(\.[a-z0-9_]+){1,4}$/.test(s) &&
          !s.startsWith('android.') &&
          !s.startsWith('androidx.') &&
          !s.startsWith('com.google.')
      );
      if (pkgCandidate) detectedAppId = pkgCandidate;
      const verCandidate = strings.find((s) => /^\d+\.\d+(\.\d+)?$/.test(s));
      if (verCandidate) detectedVersionName = verCandidate;
    } catch {
      // ignore binary parse errors
    }
  }

  return {
    fileName: file.name,
    fileSizeBytes: file.size,
    isApk: file.name.toLowerCase().endsWith('.apk') || hasDexCode || Boolean(manifestEntry),
    entryCount: paths.length,
    isSigned,
    hasCapacitorConfig,
    hasWebAssets,
    hasDexCode,
    abis: Array.from(abiSet),
    detectedAppName,
    detectedAppId,
    detectedVersionName,
    detectedVersionCode,
    detectedServerUrl,
  };
}

/**
 * Patches an uploaded .apk archive with updated Capacitor server.url / app metadata & ClearFrame update manifest,
 * strips outdated v1 signature files (META-INF/*.SF/*.RSA/*.MF) so Android accepts re-signing cleanly,
 * and exports ClearFrame_Updated_vX.Y.Z_unsigned.apk.
 */
export async function exportPatchedApkArchive(
  originalApkFile: File,
  config: ApkUpdateConfig
): Promise<{ filename: string; url: string; sizeBytes: number }> {
  const zip = await JSZip.loadAsync(originalApkFile);

  // Strip old signature files since modifying archive entries invalidates existing APK signatures
  for (const path of Object.keys(zip.files)) {
    if (/^META-INF\/.*\.(SF|RSA|DSA|EC|MF)$/i.test(path)) {
      zip.remove(path);
    }
  }

  const nextCapConfig = {
    appId: config.appId.trim() || 'com.crpremove.apk',
    appName: config.appName.trim() || 'CRP Remove apk',
    webDir: 'dist',
    server: {
      url: config.serverUrl.trim() || window.location.origin,
      cleartext: false,
    },
    android: {
      allowMixedContent: false,
      captureInput: true,
      webContentsDebuggingEnabled: false,
    },
  };

  const updateManifest = {
    appName: nextCapConfig.appName,
    appId: nextCapConfig.appId,
    versionName: config.versionName,
    versionCode: config.versionCode,
    serverUrl: nextCapConfig.server.url,
    updatedAt: new Date().toISOString(),
    features: [
      'video-4k-remix',
      'strong-anti-match-shield',
      'headset-bluetooth-voiceover',
      'royalty-free-music-library',
      'social-post-composer',
      'auto-save-downloads',
    ],
  };

  zip.file('assets/capacitor.config.json', JSON.stringify(nextCapConfig, null, 2));
  zip.file('assets/clearframe-update.json', JSON.stringify(updateManifest, null, 2));

  const blob = await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
  const filename = `CRP_Remove_apk_v${config.versionName.replace(/[^a-zA-Z0-9._-]/g, '_')}_unsigned.apk`;
  const url = URL.createObjectURL(blob);
  return { filename, url, sizeBytes: blob.size };
}

export async function downloadAndroidApkProjectBundle(
  appUrl: string,
  customConfig?: Partial<ApkUpdateConfig>
): Promise<string> {
  const zip = new JSZip();

  const appId = customConfig?.appId?.trim() || 'com.crpremove.apk';
  const appName = customConfig?.appName?.trim() || 'CRP Remove apk';
  const versionName = customConfig?.versionName?.trim() || '1.0.0';
  const versionCode = customConfig?.versionCode ?? 1;
  const serverUrl = customConfig?.serverUrl?.trim() || appUrl;

  const capacitorConfig = {
    appId,
    appName,
    webDir: 'dist',
    server: {
      url: serverUrl,
      cleartext: false,
    },
    android: {
      allowMixedContent: false,
      captureInput: true,
      webContentsDebuggingEnabled: false,
    },
  };

  const packageJson = {
    name: 'crp-remove-apk-wrapper',
    version: versionName,
    private: true,
    scripts: {
      'cap:sync': 'npx cap sync android',
      'cap:open': 'npx cap open android',
    },
    dependencies: {
      '@capacitor/android': '^6.1.0',
      '@capacitor/core': '^6.1.0',
    },
    devDependencies: {
      '@capacitor/cli': '^6.1.0',
    },
  };

  const githubWorkflow = `name: Build Updated CRP Remove APK

on:
  workflow_dispatch:
  push:
    branches: [ main ]

jobs:
  build-apk:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
      - uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'
      - name: Install dependencies
        run: npm install
      - name: Create minimal webDir placeholder
        run: mkdir -p dist && echo "<html><body>Loading ${appName}</body></html>" > dist/index.html
      - name: Add Android platform
        run: npx cap add android
      - name: Enable Microphone, Audio & Storage Permissions
        run: |
          MANIFEST="android/app/src/main/AndroidManifest.xml"
          sed -i 's|<uses-permission android:name="android.permission.INTERNET" />|<uses-permission android:name="android.permission.INTERNET" />\n    <uses-permission android:name="android.permission.RECORD_AUDIO" />\n    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />\n    <uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />|' "$MANIFEST"
      - name: Apply App Version ${versionName} (${versionCode})
        run: |
          sed -i 's/versionCode [0-9]*/versionCode ${versionCode}/g' android/app/build.gradle
          sed -i 's/versionName "[^"]*"/versionName "${versionName}"/g' android/app/build.gradle
      - name: Build Signed Debug APK
        run: |
          cd android
          chmod +x gradlew
          ./gradlew assembleDebug
      - name: Upload CRP Remove APK
        uses: actions/upload-artifact@v4
        with:
          name: CRP-Remove-apk-v${versionName}
          path: android/app/build/outputs/apk/debug/app-debug.apk
`;

  const guide = `# ${appName} (v${versionName} / Code ${versionCode}) — Android APK Build & Update Guide

## Option 1: Instant Live Sync Inside Installed APK
If your existing APK uses \`server.url: "${serverUrl}"\`, any new options added in CRP Remove apk load automatically inside the APK without needing a rebuild!

## Option 2: Compile Updated Signed .apk via GitHub Actions
1. Upload this folder to a GitHub repository.
2. Open the **Actions** tab and run **Build Updated CRP Remove APK**.
3. Download **CRP-Remove-apk-v${versionName}** (\`app-debug.apk\`) and install it over your previous APK (same \`appId: ${appId}\` preserves app data).

## Option 3: Build Locally with Android Studio
\`\`\`bash
npm install
mkdir -p dist && echo "<html></html>" > dist/index.html
npx cap add android
npx cap sync android
npx cap open android
\`\`\`
`;

  zip.file('capacitor.config.json', JSON.stringify(capacitorConfig, null, 2));
  zip.file('package.json', JSON.stringify(packageJson, null, 2));
  zip.file('BUILD_APK_GUIDE.md', guide);
  zip.file('.github/workflows/build-apk.yml', githubWorkflow);

  const blob = await zip.generateAsync({ type: 'blob' });
  const filename = `CRP_Remove_apk_Project_v${versionName.replace(/[^a-zA-Z0-9._-]/g, '_')}.zip`;
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
  return filename;
}
