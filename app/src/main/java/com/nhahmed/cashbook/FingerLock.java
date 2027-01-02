package com.nhahmed.cashbook;

import android.annotation.SuppressLint;
import android.annotation.TargetApi;
import android.app.Activity;
import android.content.Context;
import android.hardware.biometrics.BiometricManager;
import android.hardware.biometrics.BiometricPrompt;
import android.hardware.fingerprint.FingerprintManager;
import android.os.Build;
import android.os.CancellationSignal;
import android.security.keystore.KeyGenParameterSpec;
import android.security.keystore.KeyPermanentlyInvalidatedException;
import android.security.keystore.KeyProperties;

import java.security.Key;
import java.security.KeyStore;
import java.security.UnrecoverableKeyException;
import java.util.function.Consumer;

import javax.crypto.Cipher;
import javax.crypto.KeyGenerator;

/** Asks Android for a fingerprint in place of the PIN of the app. Android 9 and newer.
    A key in the phone's key store goes with it: Android destroys it when a fingerprint is added, so a new finger cannot open the books without the PIN. */
final class FingerLock {

    private static final String KEY = "callaabook-finger";
    private CancellationSignal running;

    /** "ok", "none" (no fingerprint saved in the phone's settings) or "no" (not possible on this phone) */
    @SuppressLint("MissingPermission")
    @SuppressWarnings("deprecation")
    static String state(Context c) {
        try {
            if (Build.VERSION.SDK_INT >= 30) {
                int r = c.getSystemService(BiometricManager.class).canAuthenticate(BiometricManager.Authenticators.BIOMETRIC_STRONG);
                return r == BiometricManager.BIOMETRIC_SUCCESS ? "ok" : r == BiometricManager.BIOMETRIC_ERROR_NONE_ENROLLED ? "none" : "no";
            }
            if (Build.VERSION.SDK_INT < 28) return "no";
            FingerprintManager m = c.getSystemService(FingerprintManager.class);
            return m == null || !m.isHardwareDetected() ? "no" : m.hasEnrolledFingerprints() ? "ok" : "none";
        } catch (Exception e) {
            return "no";
        }
    }

    /** done: "ok", "pin" (the user wants the PIN), "locked" (too many tries), "changed" (fingerprints were added), "none" or "err". Call on the main thread. */
    @TargetApi(28)
    void ask(Activity a, boolean first, String title, String usePin, Consumer<String> done) {
        if (Build.VERSION.SDK_INT < 28) { done.accept("err"); return; }
        if (running != null) running.cancel();
        final Cipher cipher;
        try {
            if (first) makeKey();
            Key k = store().getKey(KEY, null);
            if (k == null) { done.accept("changed"); return; }
            cipher = Cipher.getInstance("AES/CBC/PKCS7Padding");
            cipher.init(Cipher.ENCRYPT_MODE, k);
        } catch (KeyPermanentlyInvalidatedException | UnrecoverableKeyException e) {
            done.accept("changed");
            return;
        } catch (Exception e) {
            done.accept("err");
            return;
        }
        BiometricPrompt.Builder b = new BiometricPrompt.Builder(a).setTitle(title)
                .setNegativeButton(usePin, a.getMainExecutor(), (d, w) -> done.accept("pin"));
        if (Build.VERSION.SDK_INT >= 29) b.setConfirmationRequired(false);
        if (Build.VERSION.SDK_INT >= 30) b.setAllowedAuthenticators(BiometricManager.Authenticators.BIOMETRIC_STRONG);
        running = new CancellationSignal();
        b.build().authenticate(new BiometricPrompt.CryptoObject(cipher), running, a.getMainExecutor(), new BiometricPrompt.AuthenticationCallback() {
            @Override
            public void onAuthenticationSucceeded(BiometricPrompt.AuthenticationResult r) {
                try {
                    r.getCryptoObject().getCipher().doFinal(new byte[16]);      // works only after a real fingerprint
                    done.accept("ok");
                } catch (Exception e) {
                    done.accept("err");
                }
            }

            @Override
            public void onAuthenticationError(int code, CharSequence text) {
                done.accept(code == BiometricPrompt.BIOMETRIC_ERROR_USER_CANCELED || code == BiometricPrompt.BIOMETRIC_ERROR_TIMEOUT ? "pin"
                        : code == BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT || code == BiometricPrompt.BIOMETRIC_ERROR_LOCKOUT_PERMANENT ? "locked"
                        : code == BiometricPrompt.BIOMETRIC_ERROR_NO_BIOMETRICS ? "none" : "err");
            }
        });
    }

    static void forget() {
        try { store().deleteEntry(KEY); } catch (Exception ignored) { /* a new one replaces it */ }
    }

    private static KeyStore store() throws Exception {
        KeyStore s = KeyStore.getInstance("AndroidKeyStore");
        s.load(null);
        return s;
    }

    private static void makeKey() throws Exception {
        KeyGenerator g = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore");
        g.init(new KeyGenParameterSpec.Builder(KEY, KeyProperties.PURPOSE_ENCRYPT)
                .setBlockModes(KeyProperties.BLOCK_MODE_CBC)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_PKCS7)
                .setUserAuthenticationRequired(true)
                .setInvalidatedByBiometricEnrollment(true)
                .build());
        g.generateKey();
    }
}
