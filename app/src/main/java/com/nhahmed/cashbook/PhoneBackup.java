package com.nhahmed.cashbook;

import android.content.ContentResolver;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.UriPermission;
import android.database.Cursor;
import android.net.Uri;
import android.os.ParcelFileDescriptor;
import android.provider.DocumentsContract;

import org.json.JSONObject;

import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/**
 * Automatic backup files in a folder the user chose once (web/autobackup.js decides when).
 * Only files written by this installation are ever deleted: their addresses are kept here. What an earlier installation left in the folder stays.
 */
final class PhoneBackup {

    private static final int KEEP = 5;
    private static final int RW = Intent.FLAG_GRANT_READ_URI_PERMISSION | Intent.FLAG_GRANT_WRITE_URI_PERMISSION;

    private PhoneBackup() { }

    private static SharedPreferences prefs(Context c) { return c.getSharedPreferences("phonebackup", Context.MODE_PRIVATE); }

    private static Uri tree(Context c) {
        String s = prefs(c).getString("tree", "");
        return s.isEmpty() ? null : Uri.parse(s);
    }

    private static Uri root(Uri tree) { return DocumentsContract.buildDocumentUriUsingTree(tree, DocumentsContract.getTreeDocumentId(tree)); }

    /** The folder picker; it starts in Documents, where a folder survives uninstalling the app. */
    static Intent picker() {
        Intent i = new Intent(Intent.ACTION_OPEN_DOCUMENT_TREE);
        i.addFlags(RW | Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION);
        i.putExtra(DocumentsContract.EXTRA_INITIAL_URI,
                DocumentsContract.buildDocumentUri("com.android.externalstorage.documents", "primary:Documents"));
        return i;
    }

    /** Remembers the chosen folder. False when Android does not let us keep it. */
    static synchronized boolean choose(Context c, Uri tree) {
        try {
            c.getContentResolver().takePersistableUriPermission(tree, RW);
        } catch (Exception e) {
            return false;
        }
        Uri old = tree(c);
        if (tree.equals(old)) return true;
        release(c, old);
        prefs(c).edit().clear().putString("tree", tree.toString()).commit();
        return true;
    }

    /** Switched off: the files stay where they are. */
    static synchronized void forget(Context c) {
        release(c, tree(c));
        prefs(c).edit().clear().commit();
    }

    private static void release(Context c, Uri tree) {
        if (tree == null) return;
        try { c.getContentResolver().releasePersistableUriPermission(tree, RW); } catch (Exception ignored) { /* already gone */ }
    }

    /** { folder: its name or "", ok: it can be written to, last: the newest file is still there } */
    static synchronized String state(Context c) {
        JSONObject o = new JSONObject();
        try {
            Uri tree = tree(c);
            String name = tree == null ? null : name(c, root(tree));
            List<String> files = files(c);
            o.put("set", tree != null);
            o.put("folder", name == null ? "" : name);
            o.put("ok", name != null && allowed(c, tree));
            o.put("last", !files.isEmpty() && name(c, Uri.parse(files.get(files.size() - 1))) != null);
        } catch (Exception ignored) { /* then it is not ok */ }
        return o.toString();
    }

    private static boolean allowed(Context c, Uri tree) {
        for (UriPermission p : c.getContentResolver().getPersistedUriPermissions()) {
            if (p.getUri().equals(tree) && p.isWritePermission()) return true;
        }
        return false;
    }

    /** The name of a file or folder; null when it is not there or may not be read. */
    private static String name(Context c, Uri doc) {
        try (Cursor q = c.getContentResolver().query(doc, new String[]{DocumentsContract.Document.COLUMN_DISPLAY_NAME}, null, null, null)) {
            return q != null && q.moveToFirst() ? String.valueOf(q.getString(0)) : null;
        } catch (Exception e) {
            return null;
        }
    }

    private static List<String> files(Context c) {
        List<String> l = new ArrayList<>();
        for (String s : prefs(c).getString("files", "").split("\n")) if (!s.isEmpty()) l.add(s);
        return l;
    }

    /**
     * Writes a new file, checks its size, and only then deletes the oldest ones over KEEP.
     * keepOld: much data is missing compared with the last time, so the files of before are left alone for good.
     * Gives "" or what went wrong: "folder" or "write".
     */
    static synchronized String write(Context c, String name, String text, boolean keepOld) {
        Uri tree = tree(c);
        if (tree == null || !allowed(c, tree) || name(c, root(tree)) == null) return "folder";
        ContentResolver r = c.getContentResolver();
        SharedPreferences p = prefs(c);
        String half = p.getString("pending", "");          // the phone went off while this one was written
        if (!half.isEmpty()) { delete(r, half); p.edit().remove("pending").commit(); }
        Uri doc = null;
        try {
            byte[] data = text.getBytes(StandardCharsets.UTF_8);
            doc = DocumentsContract.createDocument(r, root(tree), "application/json", name);
            if (doc == null) return "write";
            p.edit().putString("pending", doc.toString()).commit();
            try (ParcelFileDescriptor fd = r.openFileDescriptor(doc, "w"); FileOutputStream out = new FileOutputStream(fd.getFileDescriptor())) {
                out.write(data);
                out.flush();
                out.getFD().sync();
            }
            try (ParcelFileDescriptor fd = r.openFileDescriptor(doc, "r")) {
                if (fd.getStatSize() != data.length) throw new java.io.IOException("size");
            }
        } catch (Throwable e) {                            // also out of memory
            if (doc != null) { delete(r, doc.toString()); p.edit().remove("pending").commit(); }
            return "write";
        }
        List<String> files = keepOld ? new ArrayList<>() : files(c);
        files.add(doc.toString());
        List<String> old = new ArrayList<>();
        while (files.size() > KEEP) old.add(files.remove(0));
        p.edit().remove("pending").putString("files", String.join("\n", files)).commit();
        for (String s : old) delete(r, s);
        return "";
    }

    private static void delete(ContentResolver r, String uri) {
        try { DocumentsContract.deleteDocument(r, Uri.parse(uri)); } catch (Exception ignored) { /* the user deleted or moved it */ }
    }
}
