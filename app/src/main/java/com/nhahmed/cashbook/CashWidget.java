package com.nhahmed.cashbook;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;

import org.json.JSONObject;

/** Home screen widget: the balance of a book, and buttons for cash in and cash out.
    The page writes what is shown (web/widget.js), so this knows nothing about books or the PIN. A button only opens the app: the PIN is asked there. */
public class CashWidget extends AppWidgetProvider {
    static final String EXTRA = "widget";
    private static final String PREFS = "widget", KEY = "data";

    @Override
    public void onUpdate(Context c, AppWidgetManager m, int[] ids) {
        for (int id : ids) m.updateAppWidget(id, views(c));
    }

    static void set(Context c, String json) {
        c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).edit().putString(KEY, json).apply();
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        if (m == null) return;                       // a phone without widgets
        int[] ids = m.getAppWidgetIds(me(c));
        if (ids.length > 0) m.updateAppWidget(ids, views(c));
    }

    static boolean canAdd(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        return m != null && m.isRequestPinAppWidgetSupported();
    }

    static boolean add(Context c) {
        return canAdd(c) && AppWidgetManager.getInstance(c).requestPinAppWidget(me(c), null, null);
    }

    private static ComponentName me(Context c) { return new ComponentName(c, CashWidget.class); }

    private static RemoteViews views(Context c) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_cash);
        JSONObject d;
        try {
            d = new JSONObject(c.getSharedPreferences(PREFS, Context.MODE_PRIVATE).getString(KEY, "{}"));
        } catch (Exception e) {
            d = new JSONObject();
        }
        boolean ready = d.has("b");                  // before the app was opened once there is nothing to show
        String amount = d.optString("a");
        v.setTextViewText(R.id.wgName, ready ? d.optString("n") : c.getString(R.string.app_name));
        v.setTextViewText(R.id.wgLabel, ready ? d.optString("l") : c.getString(R.string.widget_first));
        v.setTextViewText(R.id.wgAmount, amount.isEmpty() ? "••••" : amount);
        v.setViewVisibility(R.id.wgAmount, ready ? View.VISIBLE : View.GONE);
        v.setTextViewText(R.id.wgIn, "+ " + (ready ? d.optString("i") : c.getString(R.string.widget_in)));
        v.setTextViewText(R.id.wgOut, "− " + (ready ? d.optString("o") : c.getString(R.string.widget_out)));
        v.setOnClickPendingIntent(R.id.wgTop, open(c, 1, "open"));
        v.setOnClickPendingIntent(R.id.wgIn, open(c, 2, "in"));
        v.setOnClickPendingIntent(R.id.wgOut, open(c, 3, "out"));
        return v;
    }

    /** The same intent as the app's icon has, so that Android always brings back the one open app and never starts a second. */
    private static PendingIntent open(Context c, int n, String what) {
        Intent i = new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER).setClass(c, MainActivity.class).putExtra(EXTRA, what);
        i.setFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 7100 + n, i, PendingIntent.FLAG_IMMUTABLE | PendingIntent.FLAG_UPDATE_CURRENT);
    }
}
