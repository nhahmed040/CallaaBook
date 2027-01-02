package com.nhahmed.cashbook;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Requests to Google Drive, and to nothing else. Plain Java, so it is tested without a phone (tests/java/DriveHttpTest.java). */
final class DriveHttp {

    static final class Answer {
        final int status;           // 0 = no connection
        final String text;
        Answer(int status, String text) { this.status = status; this.text = text; }
    }

    private static final int MAX = 200 * 1024 * 1024;
    private final String base;

    DriveHttp() { this("https://www.googleapis.com"); }

    DriveHttp(String base) { this.base = base; }

    /** path: what follows /drive/v3/, for example "files?q=..." */
    Answer call(String token, String method, String path, String body) {
        boolean known = method != null && (method.equals("GET") || method.equals("POST") || method.equals("DELETE"));
        if (!known || path == null || !path.matches("(files|about)([/?][\\x21-\\x7e]*)?") || path.contains("..")) return new Answer(400, "");
        try {
            HttpURLConnection c = open(base + "/drive/v3/" + path, method, token);
            if (body != null && !method.equals("GET")) send(c, "application/json; charset=UTF-8", body.getBytes(StandardCharsets.UTF_8));
            return answer(c);
        } catch (IOException e) {
            return new Answer(0, "");
        }
    }

    /** A new file: first its description, then the content to the address Drive gives. A broken upload leaves no file behind. */
    Answer upload(String token, String meta, String text) {
        try {
            byte[] data = text.getBytes(StandardCharsets.UTF_8);
            HttpURLConnection c = open(base + "/upload/drive/v3/files?uploadType=resumable&fields=id,size", "POST", token);
            c.setRequestProperty("X-Upload-Content-Type", "application/json");
            c.setRequestProperty("X-Upload-Content-Length", String.valueOf(data.length));
            send(c, "application/json; charset=UTF-8", meta.getBytes(StandardCharsets.UTF_8));
            Answer a = answer(c);
            if (a.status != 200) return a;
            String to = c.getHeaderField("Location");
            if (to == null || !to.startsWith(base + "/")) return new Answer(502, "");      // the data goes to Google only
            HttpURLConnection u = open(to, "PUT", token);
            send(u, "application/json", data);
            a = answer(u);
            if (a.status != 200 && a.status != 201) return a;
            return a.text.matches("(?s).*\"size\"\\s*:\\s*\"" + data.length + "\".*") ? a : new Answer(502, a.text);
        } catch (IOException e) {
            return new Answer(0, "");
        }
    }

    private static HttpURLConnection open(String url, String method, String token) throws IOException {
        HttpURLConnection c = (HttpURLConnection) new URL(url).openConnection();
        c.setInstanceFollowRedirects(false);
        c.setRequestMethod(method);
        c.setConnectTimeout(20000);
        c.setReadTimeout(120000);
        c.setUseCaches(false);
        c.setRequestProperty("Authorization", "Bearer " + token);
        return c;
    }

    private static void send(HttpURLConnection c, String type, byte[] data) throws IOException {
        c.setDoOutput(true);
        c.setRequestProperty("Content-Type", type);
        c.setFixedLengthStreamingMode(data.length);
        try (OutputStream o = c.getOutputStream()) { o.write(data); }
    }

    private static Answer answer(HttpURLConnection c) throws IOException {
        int s = c.getResponseCode();
        InputStream in = s >= 400 ? c.getErrorStream() : c.getInputStream();
        if (in == null) return new Answer(s, "");
        try (InputStream i = in; ByteArrayOutputStream b = new ByteArrayOutputStream()) {
            byte[] part = new byte[65536];
            for (int n; (n = i.read(part)) > 0; ) {
                b.write(part, 0, n);
                if (b.size() > MAX) throw new IOException("too big");
            }
            return new Answer(s, new String(b.toByteArray(), StandardCharsets.UTF_8));
        }
    }
}
