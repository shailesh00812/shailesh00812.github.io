export const RELEASE_FEED = 'https://raw.githubusercontent.com/shailesh00812/Family-Ledger-Releases/main/update-v2.json';
const PAIRING_CODE = /^FL-[A-Z0-9]{6,24}$/;

function validCode(value) {
  const code = typeof value === 'string' ? value.trim().toUpperCase() : '';
  return PAIRING_CODE.test(code) ? code : null;
}

export function readPairingCode(page) {
  // The fragment never goes to the host. Legacy query and path links are accepted
  // if served by the configured host's legacy route or rewrite.
  const query = new URLSearchParams(page.search).get('invite');
  return validCode(page.hash?.slice(1))
    ?? validCode(query)
    ?? validCode(page.pathname?.match(/(?:^|\/)invite\/(FL-[A-Z0-9]+)\/?$/i)?.[1]);
}

export function androidOpenUrl(code) {
  const p = validCode(code);
  return p ? `familyledger://invite/${p}` : null;
}

export function verifiedDownload(feed) {
  if (!feed || feed.schemaVersion !== 2 || feed.packageId !== 'com.example' ||
      feed.stable !== true || feed.qaApproved !== true || feed.updateCompatible !== true ||
      !Number.isSafeInteger(feed.versionCode) || feed.versionCode <= 0 ||
      typeof feed.versionName !== 'string' || !/^\d+\.\d+\.\d+$/.test(feed.versionName) ||
      typeof feed.sha256 !== 'string' || !/^[a-f0-9]{64}$/i.test(feed.sha256) ||
      !Number.isSafeInteger(feed.apkSize) || feed.apkSize <= 0 ||
      typeof feed.fileName !== 'string' || !/^[A-Za-z0-9_.-]+\.apk$/.test(feed.fileName) ||
      typeof feed.gofileShareUrl !== 'string' || !/^https:\/\/gofile\.io\/d\/[A-Za-z0-9]{6,8}$/.test(feed.gofileShareUrl)) {
    return null;
  }
  return {url: feed.gofileShareUrl, label: `Get Android APK ${feed.versionName}`};
}

async function setup() {
  const get = (id) => document.getElementById(id);
  const code = readPairingCode(window.location);
  if (code) {
    get('invitation').hidden = false;
    get('download-title').textContent = 'Not installed yet?';
    get('open-app').href = androidOpenUrl(code);
    const input = get('pairing-code');
    input.value = code;
    get('copy-code').addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(code);
        get('copy-status').textContent = 'Pairing code copied.';
      } catch {
        input.focus();
        input.select();
        get('copy-status').textContent = 'Select and copy the pairing code shown above.';
      }
    });
  }
  try {
    const response = await fetch(RELEASE_FEED, {
      credentials: 'omit',
      redirect: 'error',
      referrerPolicy: 'no-referrer',
      cache: 'no-store',
      signal: typeof AbortSignal.timeout === 'function' ? AbortSignal.timeout(8500) : undefined,
    });
    const update = response.ok ? verifiedDownload(await response.json()) : null;
    if (!update) throw new Error('No eligible APK');
    const download = get('download-apk');
    download.href = update.url;
    download.textContent = update.label;
    download.hidden = false;
    get('download-status').textContent = 'This link opens the current approved GoFile release.';
  } catch {
    get('download-status').textContent = 'The approved download could not be checked. Reload to try again or ask the group owner for the verified APK.';
  }
}

if (typeof document !== 'undefined') void setup();
