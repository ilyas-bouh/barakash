import * as LocalAuthentication from 'expo-local-authentication';

/** True while the system prompt is open, so the app does not lock itself behind it. */
export const authState = { prompting: false };

export type BiometricSupport = 'ready' | 'notEnrolled' | 'unavailable';

export const biometricSupport = async (): Promise<BiometricSupport> => {
  if (!(await LocalAuthentication.hasHardwareAsync())) return 'unavailable';
  return (await LocalAuthentication.isEnrolledAsync()) ? 'ready' : 'notEnrolled';
};

/** Without an app PIN, the phone's own screen lock is the fallback for a failed fingerprint. */
export const askFingerprint = async (promptMessage: string, cancelLabel: string, hasPin: boolean): Promise<boolean> => {
  if (authState.prompting) return false;
  authState.prompting = true;
  try {
    // The phone no longer has any lock, which only its owner can remove. Asking would lock them out for good.
    if (!hasPin && (await LocalAuthentication.getEnrolledLevelAsync()) === LocalAuthentication.SecurityLevel.NONE) return true;
    const result = await LocalAuthentication.authenticateAsync({ promptMessage, cancelLabel, disableDeviceFallback: hasPin });
    return result.success;
  } catch {
    return false;
  } finally {
    // The app becomes active a moment after the prompt closes.
    setTimeout(() => { authState.prompting = false; }, 600);
  }
};
