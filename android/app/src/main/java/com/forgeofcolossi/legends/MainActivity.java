package com.forgeofcolossi.legends;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.graphics.Typeface;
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

import androidx.webkit.WebViewAssetLoader;

public class MainActivity extends Activity {

    private static final String ENTRY_URL = "https://appassets.androidplatform.net/www/index.html";
    private WebView webView;
    private long lastBackPressMs = 0L;

    @SuppressLint("SetJavaScriptEnabled")
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        try {
            getWindow().setBackgroundDrawableResource(R.color.obsidian_bg);
        } catch (Throwable ignored) {
        }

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

            final WebViewAssetLoader assetLoader = new WebViewAssetLoader.Builder()
                    .setDomain("appassets.androidplatform.net")
                    .addPathHandler("/www/", new WebViewAssetLoader.AssetsPathHandler(this))
                    .build();

            webView.setWebViewClient(new WebViewClient() {
                @Override
                public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                    if (request == null || request.getUrl() == null) {
                        return null;
                    }
                    try {
                        return assetLoader.shouldInterceptRequest(request.getUrl());
                    } catch (Throwable t) {
                        return null;
                    }
                }

                @Override
                public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                    if (request == null || request.getUrl() == null) {
                        return true;
                    }
                    String url = request.getUrl().toString();
                    return !url.startsWith("https://appassets.androidplatform.net/");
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

    private void showCrashScreen(String title, Throwable t) {
        try {
            if (webView != null) {
                try {
                    webView.destroy();
                } catch (Throwable ignored) {
                }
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
        } catch (Throwable ignored) {
        }
    }

    private void scheduleImmersiveMode() {
        try {
            View decor = getWindow().getDecorView();
            if (decor != null) {
                decor.post(this::applyImmersiveMode);
            }
        } catch (Throwable ignored) {
        }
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
        } catch (Throwable ignored) {
        }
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
        } catch (Throwable ignored) {
        }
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
        } catch (Throwable ignored) {
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            try {
                webView.destroy();
            } catch (Throwable ignored) {
            }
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
            } catch (Throwable ignored) {
            }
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
                } catch (Throwable ignored) {
                }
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
                } catch (Throwable ignored) {
                }
            });
        }

        @JavascriptInterface
        public void exitApp() {
            runOnUiThread(MainActivity.this::finish);
        }
    }
}

