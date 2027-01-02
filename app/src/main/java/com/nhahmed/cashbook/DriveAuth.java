package com.nhahmed.cashbook;

import android.app.Activity;
import android.content.Intent;
import android.content.Context;

import com.google.android.gms.auth.GoogleAuthUtil;
import com.google.android.gms.auth.api.identity.AuthorizationRequest;
import com.google.android.gms.auth.api.identity.AuthorizationResult;
import com.google.android.gms.auth.api.identity.Identity;
import com.google.android.gms.common.api.ApiException;
import com.google.android.gms.common.api.CommonStatusCodes;
import com.google.android.gms.common.api.Scope;
import com.google.android.gms.tasks.Tasks;

import java.util.Collections;
import java.util.concurrent.TimeUnit;
import java.util.function.Consumer;

/** Permission for Google Drive, only for files this app made (drive.file). The token never reaches the page. */
final class DriveAuth {

    private static final String SCOPE = "https://www.googleapis.com/auth/drive.file";

    private DriveAuth() { }

    private static AuthorizationRequest request() {
        return AuthorizationRequest.builder().setRequestedScopes(Collections.singletonList(new Scope(SCOPE))).build();
    }

    /** In Google's window the user can leave the Drive box empty: then there is a token, but not for Drive. */
    private static boolean allowed(AuthorizationResult r) {
        return r.getAccessToken() != null && r.getGrantedScopes() != null && r.getGrantedScopes().contains(SCOPE);
    }

    /** Asks the user when needed. done: "ok", "net", "setup" or "auth"; nothing when Google's window opened (then finish()). */
    static void connect(Activity a, int code, Consumer<String> done) {
        Identity.getAuthorizationClient(a).authorize(request())
                .addOnSuccessListener(r -> {
                    if (!r.hasResolution() || r.getPendingIntent() == null) { done.accept(allowed(r) ? "ok" : "auth"); return; }
                    try {
                        a.startIntentSenderForResult(r.getPendingIntent().getIntentSender(), code, null, 0, 0, 0);
                    } catch (Exception e) {
                        done.accept("auth");
                    }
                })
                .addOnFailureListener(e -> done.accept(why(e)));
    }

    static String finish(Activity a, int result, Intent data) {
        try {
            return allowed(Identity.getAuthorizationClient(a).getAuthorizationResultFromIntent(data)) ? "ok" : "auth";
        } catch (Exception e) {
            return result == Activity.RESULT_OK ? why(e) : "setup".equals(why(e)) ? "setup" : "cancel";
        }
    }

    static String why(Throwable e) {
        int c = e instanceof ApiException ? ((ApiException) e).getStatusCode() : 0;
        if (c == CommonStatusCodes.NETWORK_ERROR || c == CommonStatusCodes.TIMEOUT) return "net";
        if (c == CommonStatusCodes.CANCELED) return "cancel";
        return c == CommonStatusCodes.DEVELOPER_ERROR ? "setup" : "auth";
    }

    /** In the background, without asking anything. Runs on a worker thread. */
    static String token(Context c) throws DriveException {
        try {
            AuthorizationResult r = Tasks.await(Identity.getAuthorizationClient(c).authorize(request()), 40, TimeUnit.SECONDS);
            if (r.hasResolution() || !allowed(r)) throw new DriveException("auth");
            return r.getAccessToken();
        } catch (DriveException e) {
            throw e;
        } catch (java.util.concurrent.TimeoutException e) {
            throw new DriveException("net");
        } catch (Exception e) {
            throw new DriveException(why(e.getCause() == null ? e : e.getCause()));
        }
    }

    /** Google did not accept the token any more: the next one is a new one. */
    static void drop(Context c, String token) {
        try { GoogleAuthUtil.clearToken(c, token); } catch (Exception ignored) { /* then the user is asked again */ }
    }

    static final class DriveException extends Exception {
        DriveException(String m) { super(m); }
    }
}
