package com.forgeofcolossi.legends;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.content.res.AssetFileDescriptor;
import android.content.res.AssetManager;
import android.graphics.Color;
import android.graphics.Typeface;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.VibrationEffect;
import android.os.Vibrator;
import android.os.VibratorManager;
import android.util.Log;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;

public class MainActivity extends Activity {

    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String ENTRY_URL = "https://" + APP_HOST + "/www/index.html";
    private WebView webView;
    private long lastBackPressMs = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            getWindow().setBackgroundDrawableResource(R.color.obsidian_bg);
        } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }

        try {
            webView = new WebView(this);
            webView.setBackgroundColor(Color.parseColor("#090605"));
            webView.setOverScrollMode(View.OVER_SCROLL_NEVER);
            webView.setHorizontalScrollBarEnabled(false);
            webView.setVerticalScrollBarEnabled(false);

            WebSettings s = webView.getSettings();
            s.setJavaScriptEnabled(true);
            s.setDomStorageEnabled(true);
            s.setDatabaseEnabled(true);
            s.setMediaPlaybackRequiresUserGesture(false);
            s.setUseWideViewPort(true);
            s.setLoadWithOverviewMode(true);
            s.setAllowFileAccess(false);
            s.setAllowContentAccess(false);
            s.setCacheMode(WebSettings.LOAD_DEFAULT);

            final AssetManager assetManager = getAssets();

            webView.setWebViewClient(new WebViewClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    if (request == null || request.getUrl() == null) {
                        return null;
                    }
                    Uri uri = request.getUrl();
                    if (!APP_HOST.equalsIgnoreCase(uri.getHost())) {
                        return null;
                    }
                    return serveLocalAsset(assetManager, uri, request.getRequestHeaders());
                }

                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    if (request == null || request.getUrl() == null) {
                        return true;
                    }
                    return !APP_HOST.equalsIgnoreCase(request.getUrl().getHost());
                }

                @Override
                public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                    boolean crashed = Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
                            && detail != null && detail.didCrash();
                    final String msg = "WebView render process stopped (didCrash=" + crashed + ")";
                    runOnUiThread(() -> showCrashScreen(msg, null));
                    return true;
                }
            });
            webView.setWebChromeClient(new WebChromeClient());
            webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

            setContentView(webView);
            scheduleImmersiveMode();
            webView.loadUrl(ENTRY_URL);
        } catch (Throwable t) {
            showCrashScreen("Startup crash in MainActivity.onCreate", t);
        }
    }

    private WebResourceResponse serveLocalAsset(AssetManager am, Uri uri, Map<String, String> reqHeaders) {
        String rawPath = uri.getPath();
        if (rawPath == null || rawPath.isEmpty() || "/".equals(rawPath)) {
            rawPath = "/www/index.html";
        }
        String rel = rawPath.startsWith("/") ? rawPath.substring(1) : rawPath;
        if (rel.startsWith("www/")) {
            rel = rel.substring(4);
        }
        if (rel.isEmpty()) {
            rel = "index.html";
        }

        if (rel.contains("..")) {
            return emptyResponse("text/plain", "UTF-8", 403, "Forbidden");
        }

        String[] candidates = new String[]{"www/" + rel, rel};
        String foundPath = null;
        InputStream stream = null;
        for (String cand : candidates) {
            try {
                stream = am.open(cand);
                foundPath = cand;
                break;
            } catch (IOException ignored) { Log.w("FCL", "Handled exception", ignored); }
        }

        if (foundPath == null || stream == null) {
            if ("index.html".equals(rel)) {
                return buildMissingIndexResponse(am, rawPath);
            }
            return emptyResponse("text/plain", "UTF-8", 404, "Not Found");
        }

        String mime = guessMime(rel);
        String encoding = isTextMime(mime) ? "UTF-8" : null;
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        headers.put("Cache-Control", "public, max-age=3600");

        String rangeHeader = findHeaderIgnoreCase(reqHeaders, "range");
        if (rangeHeader != null && rangeHeader.startsWith("bytes=")) {
            WebResourceResponse partial = tryServeRange(am, foundPath, mime, encoding, headers, rangeHeader);
            if (partial != null) {
                try {
                    stream.close();
                } catch (IOException ignored) { Log.w("FCL", "Handled exception", ignored); }
                return partial;
            }
        }

        headers.put("Accept-Ranges", "bytes");
        return new WebResourceResponse(mime, encoding, 200, "OK", headers, stream);
    }

    private WebResourceResponse tryServeRange(
            AssetManager am,
            String assetPath,
            String mime,
            String encoding,
            Map<String, String> baseHeaders,
            String rangeHeader
    ) {
        long total = -1L;
        AssetFileDescriptor afd = null;
        try {
            afd = am.openFd(assetPath);
            total = afd.getLength();
        } catch (IOException ignored) {
            return null;
        } finally {
            if (afd != null) {
                try {
                    afd.close();
                } catch (IOException ignored) { Log.w("FCL", "Handled exception", ignored); }
            }
        }

        if (total <= 0) {
            return null;
        }

        InputStream rangeStream = null;
        try {
            String spec = rangeHeader.substring("bytes=".length()).trim();
            int comma = spec.indexOf(',');
            if (comma >= 0) {
                spec = spec.substring(0, comma).trim();
            }
            int dash = spec.indexOf('-');
            if (dash < 0) {
                return null;
            }
            String s0 = spec.substring(0, dash).trim();
            String s1 = spec.substring(dash + 1).trim();
            long start;
            long end;
            if (s0.isEmpty()) {
                long suffix = Long.parseLong(s1);
                start = Math.max(0L, total - suffix);
                end = total - 1L;
            } else {
                start = Long.parseLong(s0);
                end = s1.isEmpty() ? (total - 1L) : Math.min(Long.parseLong(s1), total - 1L);
            }
            if (start < 0L || start > end || end >= total) {
                return null;
            }
            long len = end - start + 1L;
            if (len > 4L * 1024L * 1024L) {
                return null;
            }

            rangeStream = am.open(assetPath);
            long skipped = 0L;
            while (skipped < start) {
                long s = rangeStream.skip(start - skipped);
                if (s <= 0L) {
                    if (rangeStream.read() == -1) {
                        return null;
                    }
                    skipped += 1L;
                } else {
                    skipped += s;
                }
            }

            ByteArrayOutputStream out = new ByteArrayOutputStream((int) len);
            byte[] buf = new byte[8192];
            long remaining = len;
            while (remaining > 0L) {
                int toRead = (int) Math.min(buf.length, remaining);
                int r = rangeStream.read(buf, 0, toRead);
                if (r < 0) {
                    break;
                }
                out.write(buf, 0, r);
                remaining -= r;
            }

            byte[] data = out.toByteArray();
            if (data.length == 0) {
                return null;
            }
            Map<String, String> headers = new HashMap<>(baseHeaders);
            headers.put("Accept-Ranges", "bytes");
            headers.put("Content-Range", "bytes " + start + "-" + (start + data.length - 1L) + "/" + total);
            headers.put("Content-Length", String.valueOf(data.length));
            return new WebResourceResponse(mime, encoding, 206, "Partial Content", headers, new ByteArrayInputStream(data));
        } catch (Throwable ignored) {
            return null;
        } finally {
            if (rangeStream != null) {
                try {
                    rangeStream.close();
                } catch (IOException ignored) { Log.w("FCL", "Handled exception", ignored); }
            }
        }
    }

    private WebResourceResponse buildMissingIndexResponse(AssetManager am, String requestedPath) {
        String rootList = listSafe(am, "");
        String wwwList = listSafe(am, "www");
        String html = "<!DOCTYPE html><html><head><meta charset='UTF-8'></head>"
                + "<body style='background:#1a0c0c;color:#ffd6d6;font-family:monospace;padding:24px;font-size:13px;'>"
                + "<h2>FORGE OF COLOSSI — INDEX.HTML NOT FOUND IN APK</h2>"
                + "<p>Requested: " + escapeHtml(requestedPath) + "</p>"
                + "<p>Checked: assets/www/index.html and assets/index.html</p>"
                + "<p><b>assets/ :</b> " + escapeHtml(rootList) + "</p>"
                + "<p><b>assets/www/ :</b> " + escapeHtml(wwwList) + "</p>"
                + "</body></html>";
        byte[] bytes = html.getBytes(StandardCharsets.UTF_8);
        Map<String, String> headers = new HashMap<>();
        headers.put("Cache-Control", "no-store");
        return new WebResourceResponse("text/html", "UTF-8", 200, "OK", headers, new ByteArrayInputStream(bytes));
    }

    private String listSafe(AssetManager am, String dir) {
        try {
            String[] items = am.list(dir);
            if (items == null || items.length == 0) {
                return "(empty)";
            }
            return Arrays.toString(items);
        } catch (Throwable t) {
            return "(error: " + t.getMessage() + ")";
        }
    }

    private String escapeHtml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;");
    }

    private WebResourceResponse emptyResponse(String mime, String encoding, int code, String reason) {
        Map<String, String> headers = new HashMap<>();
        headers.put("Access-Control-Allow-Origin", "*");
        return new WebResourceResponse(mime, encoding, code, reason, headers, new ByteArrayInputStream(new byte[0]));
    }

    private String findHeaderIgnoreCase(Map<String, String> headers, String key) {
        if (headers == null || key == null) return null;
        for (Map.Entry<String, String> entry : headers.entrySet()) {
            if (entry.getKey() != null && entry.getKey().equalsIgnoreCase(key)) {
                return entry.getValue();
            }
        }
        return null;
    }

    private String guessMime(String rel) {
        String low = rel.toLowerCase(Locale.ROOT);
        if (low.endsWith(".html") || low.endsWith(".htm")) return "text/html";
        if (low.endsWith(".js") || low.endsWith(".mjs")) return "application/javascript";
        if (low.endsWith(".css")) return "text/css";
        if (low.endsWith(".json")) return "application/json";
        if (low.endsWith(".webp")) return "image/webp";
        if (low.endsWith(".png")) return "image/png";
        if (low.endsWith(".jpg") || low.endsWith(".jpeg")) return "image/jpeg";
        if (low.endsWith(".gif")) return "image/gif";
        if (low.endsWith(".svg")) return "image/svg+xml";
        if (low.endsWith(".ico")) return "image/x-icon";
        if (low.endsWith(".mp3")) return "audio/mpeg";
        if (low.endsWith(".ogg")) return "audio/ogg";
        if (low.endsWith(".wav")) return "audio/wav";
        if (low.endsWith(".woff2")) return "font/woff2";
        if (low.endsWith(".woff")) return "font/woff";
        if (low.endsWith(".ttf")) return "font/ttf";
        if (low.endsWith(".txt")) return "text/plain";
        return "application/octet-stream";
    }

    private boolean isTextMime(String mime) {
        return mime.startsWith("text/")
                || "application/javascript".equals(mime)
                || "application/json".equals(mime)
                || "image/svg+xml".equals(mime);
    }

    private void showCrashScreen(String title, Throwable t) {
        try {
            if (webView != null) {
                try {
                    webView.destroy();
                } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
                webView = null;
            }
            ScrollView scroll = new ScrollView(this);
            scroll.setBackgroundColor(Color.parseColor("#1a0c0c"));
            TextView tv = new TextView(this);
            int pad = 32;
            tv.setPadding(pad, pad, pad, pad);
            tv.setTextColor(Color.parseColor("#ffd6d6"));
            tv.setTextSize(12f);
            tv.setTypeface(Typeface.MONOSPACE);
            tv.setTextIsSelectable(true);
            StringBuilder sb = new StringBuilder();
            sb.append("FORGE OF COLOSSI — STARTUP ERROR\n");
            sb.append("Android SDK: ").append(Build.VERSION.SDK_INT)
              .append(" (").append(Build.VERSION.RELEASE).append(")\n");
            sb.append("Device: ").append(Build.MANUFACTURER)
              .append(" ").append(Build.MODEL).append("\n\n");
            sb.append(title).append("\n\n");
            if (t != null) {
                sb.append(Log.getStackTraceString(t));
            }
            tv.setText(sb.toString());
            scroll.addView(tv);
            setContentView(scroll);
        } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
    }

    private void scheduleImmersiveMode() {
        try {
            View decor = getWindow().getDecorView();
            if (decor != null) {
                decor.post(this::applyImmersiveMode);
            }
        } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
    }

    private void applyImmersiveMode() {
        try {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                getWindow().setDecorFitsSystemWindows(false);
                WindowInsetsController ctrl = getWindow().getInsetsController();
                if (ctrl != null) {
                    ctrl.hide(WindowInsets.Type.statusBars() | WindowInsets.Type.navigationBars());
                    ctrl.setSystemBarsBehavior(WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                }
            } else {
                @SuppressWarnings("deprecation")
                int flags = View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_FULLSCREEN;
                getWindow().getDecorView().setSystemUiVisibility(flags);
            }
        } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            scheduleImmersiveMode();
        }
    }

    @Override
    protected void onPause() {
        try {
            if (webView != null) {
                webView.evaluateJavascript("if(window.FCL&&FCL.AUDIO&&FCL.AUDIO.setAppPaused){FCL.AUDIO.setAppPaused(true);}", null);
                webView.onPause();
            }
        } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        scheduleImmersiveMode();
        try {
            if (webView != null) {
                webView.onResume();
                webView.evaluateJavascript("if(window.FCL&&FCL.AUDIO&&FCL.AUDIO.setAppPaused){FCL.AUDIO.setAppPaused(false);}", null);
            }
        } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            try {
                webView.destroy();
            } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
            webView = null;
        }
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView == null) {
            super.onBackPressed();
            return;
        }
        try {
            webView.evaluateJavascript(
                    "(function(){return (window.FCL&&FCL.UI&&FCL.UI.handleHardwareBack)?FCL.UI.handleHardwareBack():false;})()",
                    value -> {
                        if ("true".equals(value)) {
                            return;
                        }
                        long now = System.currentTimeMillis();
                        if (now - lastBackPressMs < 2000L) {
                            finish();
                        } else {
                            lastBackPressMs = now;
                            Toast.makeText(MainActivity.this, "Нажмите «Назад» ещё раз для выхода", Toast.LENGTH_SHORT).show();
                        }
                    }
            );
        } catch (Throwable t) {
            super.onBackPressed();
        }
    }

    private class AndroidBridge {
        @JavascriptInterface
        public boolean isNativeApp() {
            return true;
        }

        @JavascriptInterface
        public void vibrate(int ms) {
            int dur = Math.max(8, Math.min(120, ms));
            try {
                Vibrator vib = null;
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    VibratorManager vm = (VibratorManager) getSystemService(Context.VIBRATOR_MANAGER_SERVICE);
                    if (vm != null) vib = vm.getDefaultVibrator();
                } else {
                    @SuppressWarnings("deprecation")
                    Vibrator v = (Vibrator) getSystemService(Context.VIBRATOR_SERVICE);
                    vib = v;
                }
                if (vib != null && vib.hasVibrator()) {
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                        vib.vibrate(VibrationEffect.createOneShot(dur, VibrationEffect.DEFAULT_AMPLITUDE));
                    } else {
                        @SuppressWarnings("deprecation")
                        boolean ignored = true;
                        vib.vibrate(dur);
                    }
                }
            } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
        }

        @JavascriptInterface
        public void setKeepScreenOn(final boolean on) {
            runOnUiThread(() -> {
                try {
                    if (on) {
                        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    } else {
                        getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                    }
                } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
            });
        }

        @JavascriptInterface
        public void shareSave(final String code) {
            runOnUiThread(() -> {
                try {
                    Intent sendIntent = new Intent(Intent.ACTION_SEND);
                    sendIntent.setType("text/plain");
                    sendIntent.putExtra(Intent.EXTRA_SUBJECT, "Forge of Colossi — Сохранение");
                    sendIntent.putExtra(Intent.EXTRA_TEXT, code);
                    startActivity(Intent.createChooser(sendIntent, "Сохранить код прогресса"));
                } catch (Throwable ignored) { Log.w("FCL", "Handled exception", ignored); }
            });
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(MainActivity.this::finish);
        }
    }
}
