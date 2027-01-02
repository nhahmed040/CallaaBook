package com.nhahmed.cashbook;

import com.sun.net.httpserver.HttpServer;

import java.net.InetSocketAddress;
import java.util.ArrayList;
import java.util.List;

/* A pretended Drive:  javac -d /tmp/dt app/src/main/java/com/nhahmed/cashbook/DriveHttp.java tests/java/DriveHttpTest.java && java -cp /tmp/dt com.nhahmed.cashbook.DriveHttpTest */
public class DriveHttpTest {
    static void is(Object a, Object b, String what) { if (!String.valueOf(a).equals(String.valueOf(b))) throw new AssertionError(what + ": " + a + " instead of " + b); System.out.println("ok " + what); }

    public static void main(String[] x) throws Exception {
        HttpServer s = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        String base = "http://127.0.0.1:" + s.getAddress().getPort();
        List<String> seen = new ArrayList<>();
        String[] to = {base + "/session/1"}; int[] lie = {0};
        s.createContext("/", q -> {
            byte[] in = q.getRequestBody().readAllBytes(); String p = q.getRequestURI().toString(); int code = 200; String out = "{}";
            seen.add(q.getRequestMethod() + " " + p + " " + q.getRequestHeaders().getFirst("Authorization") + " " + in.length);
            if (p.startsWith("/upload/")) q.getResponseHeaders().add("Location", to[0]);
            else if (p.startsWith("/session/")) out = "{\n \"id\": \"f1\",\n \"size\": \"" + (in.length + lie[0]) + "\"\n}";
            else if (p.contains("deny")) { code = 403; out = "{\"error\":\"storageQuotaExceeded\"}"; }
            else if (q.getRequestMethod().equals("DELETE")) { q.sendResponseHeaders(204, -1); q.close(); return; }
            byte[] b = out.getBytes("UTF-8"); q.sendResponseHeaders(code, b.length); q.getResponseBody().write(b); q.close();
        });
        s.start();
        DriveHttp d = new DriveHttp(base);
        String text = "{\"n\":\"ሱቅ — Shop\"}"; int size = text.getBytes("UTF-8").length;
        DriveHttp.Answer a = d.upload("T", "{}", text);
        is(a.status, 200, "upload"); is(seen.get(1), "PUT /session/1 Bearer T " + size, "the bytes arrive, Amharic too");
        lie[0] = -1; is(d.upload("T", "{}", text).status, 502, "another size is no success"); lie[0] = 0;
        int n = seen.size(); to[0] = "http://example.com/x"; is(d.upload("T", "{}", text).status, 502, "another address is refused"); is(seen.size(), n + 1, "and gets no data");
        is(d.call("T", "GET", "files?q=deny", null).status, 403, "a refusal"); is(d.call("T", "GET", "files?q=deny", null).text.contains("storageQuota"), true, "with its reason");
        is(d.call("T", "DELETE", "files/f1", null).status, 204, "delete");
        n = seen.size(); for (String p : new String[]{"../oauth", "files/../../x", "changes", "files x", ""}) is(d.call("T", "GET", p, null).status, 400, "not allowed: " + p); is(seen.size(), n, "nothing was sent");
        s.stop(0); is(d.call("T", "GET", "files", null).status, 0, "no connection");
    }
}
