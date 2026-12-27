export const serverAddress = 'play.mineplace.me';

export async function copyServerAddress() {
  try {
    await navigator.clipboard.writeText(serverAddress);
    return 'copied';
  } catch {
    // Clipboard access can be missing, blocked, or require a newer user gesture.
    return 'manual';
  }
}
