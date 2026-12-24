package com.example.webtvlauncher;

import android.app.Activity;
import android.app.ActivityManager;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.drawable.Drawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.os.StatFs;
import android.provider.Settings;
import android.util.Base64;
import android.util.Log;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.webkit.WebViewAssetLoader;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.NetworkInterface;
import java.net.SocketException;
import java.util.Locale;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class MainActivity extends Activity {
    private static final String TAG = "WebTVLauncher";
    private static final String ASSET_HOST = "appassets.androidplatform.net";
    private static final String ASSET_URL = "https://" + ASSET_HOST + "/assets/index.html";

    private WebView webView;
    private WebViewAssetLoader assetLoader;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        enterImmersiveMode();

        assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        webView = new WebView(this);
        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        webView.setBackgroundColor(0xFF030506);
        webView.addJavascriptInterface(new AndroidTvBridge(), "AndroidTV");
        webView.setWebViewClient(new LocalAssetWebViewClient());

        setContentView(webView);
        webView.loadUrl(ASSET_URL);
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            enterImmersiveMode();
        }
    }

    @Override
    protected void onDestroy() {
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidTV");
            webView.destroy();
            webView = null;
        }
        super.onDestroy();
    }

    private void enterImmersiveMode() {
        getWindow().getDecorView().setSystemUiVisibility(
                View.SYSTEM_UI_FLAG_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                        | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                        | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                        | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                        | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
    }

    private boolean isLocalAsset(Uri uri) {
        String path = uri.getPath();
        return "https".equals(uri.getScheme())
                && ASSET_HOST.equals(uri.getHost())
                && path != null
                && path.startsWith("/assets/");
    }

    private final class LocalAssetWebViewClient extends WebViewClient {
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            return interceptLocalAsset(request.getUrl());
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, String url) {
            return interceptLocalAsset(Uri.parse(url));
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            return !isLocalAsset(request.getUrl());
        }

        @Override
        public boolean shouldOverrideUrlLoading(WebView view, String url) {
            return !isLocalAsset(Uri.parse(url));
        }

        private WebResourceResponse interceptLocalAsset(Uri uri) {
            if (isLocalAsset(uri)) {
                WebResourceResponse response = assetLoader.shouldInterceptRequest(uri);
                if (response != null) {
                    return response;
                }
            }
            InputStream emptyBody = new ByteArrayInputStream(new byte[0]);
            return new WebResourceResponse(
                    "text/plain",
                    "UTF-8",
                    403,
                    "Blocked",
                    Collections.<String, String>emptyMap(),
                    emptyBody);
        }
    }

    public final class AndroidTvBridge {
        @JavascriptInterface
        public void openWifiSettings() {
            openSettingsAction(Settings.ACTION_WIFI_SETTINGS, "Wi-Fi settings");
        }

        @JavascriptInterface
        public void openSettings() {
            openSettingsAction(Settings.ACTION_SETTINGS, "System settings");
        }

        @JavascriptInterface
        public void openBluetoothSettings() {
            openSettingsAction(Settings.ACTION_BLUETOOTH_SETTINGS, "Bluetooth settings");
        }

        @JavascriptInterface
        public void openPersonalHotspotSettings() {
            openSettingsAction(Settings.ACTION_TETHER_SETTINGS, "Personal Hotspot settings");
        }

        @JavascriptInterface
        public void openDataUsageSettings() {
            openSettingsAction(Settings.ACTION_DATA_USAGE_SETTINGS, "Data usage settings");
        }

        @JavascriptInterface
        public void openApplicationSettings() {
            openSettingsAction(Settings.ACTION_APPLICATION_SETTINGS, "Application settings");
        }

        @JavascriptInterface
        public void openAccessibilitySettings() {
            openSettingsAction(Settings.ACTION_ACCESSIBILITY_SETTINGS, "Accessibility settings");
        }

        @JavascriptInterface
        public void openDisplaySettings() {
            openSettingsAction(Settings.ACTION_DISPLAY_SETTINGS, "Display settings");
        }

        @JavascriptInterface
        public void openHomeSettings() {
            openSettingsAction(Settings.ACTION_HOME_SETTINGS, "Home app settings");
        }

        @JavascriptInterface
        public String getInstalledApps() {
            return serializeInstalledApps();
        }

        @JavascriptInterface
        public String getDeviceInfo() {
            JSONObject info = new JSONObject();
            NetworkDetails network = findNetworkDetails();
            ActivityManager activityManager = (ActivityManager) getSystemService(ACTIVITY_SERVICE);
            ActivityManager.MemoryInfo memoryInfo = new ActivityManager.MemoryInfo();
            if (activityManager != null) {
                activityManager.getMemoryInfo(memoryInfo);
            }
            StatFs storageStats = new StatFs(Environment.getDataDirectory().getPath());
            try {
                info.put("manufacturer", Build.MANUFACTURER);
                info.put("model", "Samsung TV 8A OLED");
                info.put("deviceName", "Samsung TV");
                info.put("software", "Android " + Build.VERSION.RELEASE);
                info.put("ipAddress", network.ipAddress);
                info.put("macAddress", network.macAddress);
                info.put("totalRamMb", memoryInfo.totalMem / (1024 * 1024));
                info.put("availableRamMb", memoryInfo.availMem / (1024 * 1024));
                info.put("totalStorageBytes", storageStats.getTotalBytes());
                info.put("availableStorageBytes", storageStats.getAvailableBytes());
                return info.toString();
            } catch (JSONException error) {
                throw new IllegalStateException("Could not read Android TV information.", error);
            }
        }

        @JavascriptInterface
        public void launchApp(String packageName) {
            if (packageName == null || packageName.isEmpty() || !isLaunchablePackage(packageName)) {
                Log.w(TAG, "Rejected a request to launch an unavailable TV app.");
                showWebMessage("This TV app is not available.");
                return;
            }

            runOnUiThread(() -> {
                Intent launchIntent = getPackageManager().getLeanbackLaunchIntentForPackage(packageName);
                if (launchIntent == null) {
                    launchIntent = getPackageManager().getLaunchIntentForPackage(packageName);
                }
                if (launchIntent == null) {
                    showWebMessage("Unable to open this TV app.");
                    return;
                }
                try {
                    startActivity(launchIntent);
                } catch (ActivityNotFoundException | SecurityException error) {
                    Log.e(TAG, "Unable to launch TV app " + packageName, error);
                    showWebMessage("Unable to open this TV app.");
                }
            });
        }
    }

    private void openSettingsAction(String action, String label) {
        runOnUiThread(() -> {
            try {
                startActivity(new Intent(action));
            } catch (ActivityNotFoundException | SecurityException error) {
                Log.e(TAG, "Unable to open " + label, error);
                showWebMessage(label + " are not available on this device.");
            }
        });
    }

    private void showWebMessage(String message) {
        if (webView == null) {
            return;
        }
        String script = "window.showMessage && window.showMessage("
                + JSONObject.quote(message)
                + ");";
        runOnUiThread(() -> webView.evaluateJavascript(script, null));
    }

    private List<ResolveInfo> findLaunchableApps(String packageName) {
        PackageManager packageManager = getPackageManager();
        Map<String, ResolveInfo> apps = new LinkedHashMap<>();
        String[] launcherCategories = {
                Intent.CATEGORY_LEANBACK_LAUNCHER,
                Intent.CATEGORY_LAUNCHER
        };
        for (String category : launcherCategories) {
            Intent query = new Intent(Intent.ACTION_MAIN).addCategory(category);
            if (packageName != null) {
                query.setPackage(packageName);
            }
            for (ResolveInfo resolveInfo : packageManager.queryIntentActivities(query, 0)) {
                if (resolveInfo.activityInfo == null) {
                    continue;
                }
                String resolvedPackage = resolveInfo.activityInfo.packageName;
                if (!getPackageName().equals(resolvedPackage)) {
                    if (!apps.containsKey(resolvedPackage)) {
                        apps.put(resolvedPackage, resolveInfo);
                    }
                }
            }
        }
        List<ResolveInfo> result = new ArrayList<>(apps.values());
        Collections.sort(result, new Comparator<ResolveInfo>() {
            @Override
            public int compare(ResolveInfo left, ResolveInfo right) {
                return String.CASE_INSENSITIVE_ORDER.compare(
                        left.loadLabel(packageManager).toString(),
                        right.loadLabel(packageManager).toString());
            }
        });
        return result;
    }

    private boolean isLaunchablePackage(String packageName) {
        return !findLaunchableApps(packageName).isEmpty();
    }

    private NetworkDetails findNetworkDetails() {
        try {
            for (java.util.Enumeration<NetworkInterface> interfaces = NetworkInterface.getNetworkInterfaces();
                 interfaces != null && interfaces.hasMoreElements(); ) {
                NetworkInterface networkInterface = interfaces.nextElement();
                String firstAddress = "";
                for (java.util.Enumeration<InetAddress> addresses = networkInterface.getInetAddresses();
                     addresses.hasMoreElements(); ) {
                    InetAddress address = addresses.nextElement();
                    if (address.isLoopbackAddress() || address.isLinkLocalAddress()) {
                        continue;
                    }
                    if (firstAddress.isEmpty()) {
                        firstAddress = address.getHostAddress();
                    }
                    if (address instanceof Inet4Address) {
                        byte[] hardwareAddress = networkInterface.getHardwareAddress();
                        return new NetworkDetails(
                                address.getHostAddress(),
                                formatMacAddress(hardwareAddress));
                    }
                }
                if (!firstAddress.isEmpty()) {
                    return new NetworkDetails(firstAddress, formatMacAddress(networkInterface.getHardwareAddress()));
                }
            }
        } catch (SocketException | SecurityException error) {
            Log.w(TAG, "Unable to read local network details.", error);
        }
        return new NetworkDetails("", "");
    }

    private String formatMacAddress(byte[] hardwareAddress) {
        if (hardwareAddress == null || hardwareAddress.length == 0) {
            return "Unavailable or restricted";
        }
        StringBuilder formatted = new StringBuilder();
        for (byte value : hardwareAddress) {
            if (formatted.length() > 0) {
                formatted.append(':');
            }
            formatted.append(String.format(Locale.US, "%02X", value & 0xFF));
        }
        return formatted.toString();
    }

    private static final class NetworkDetails {
        final String ipAddress;
        final String macAddress;

        NetworkDetails(String ipAddress, String macAddress) {
            this.ipAddress = ipAddress;
            this.macAddress = macAddress;
        }
    }

    private String serializeInstalledApps() {
        PackageManager packageManager = getPackageManager();
        JSONArray result = new JSONArray();
        for (ResolveInfo resolveInfo : findLaunchableApps(null)) {
            try {
                JSONObject app = new JSONObject();
                app.put("name", resolveInfo.loadLabel(packageManager).toString());
                app.put("packageName", resolveInfo.activityInfo.packageName);
                String iconUrl = iconAsDataUrl(resolveInfo.loadIcon(packageManager));
                if (iconUrl != null) {
                    app.put("iconUrl", iconUrl);
                }
                result.put(app);
            } catch (JSONException error) {
                throw new IllegalStateException("Could not serialize an installed TV app.", error);
            }
        }
        return result.toString();
    }

    private String iconAsDataUrl(Drawable drawable) {
        if (drawable == null) {
            return null;
        }
        Bitmap bitmap = Bitmap.createBitmap(96, 96, Bitmap.Config.ARGB_8888);
        Canvas canvas = new Canvas(bitmap);
        drawable.setBounds(0, 0, canvas.getWidth(), canvas.getHeight());
        drawable.draw(canvas);

        ByteArrayOutputStream output = new ByteArrayOutputStream();
        if (!bitmap.compress(Bitmap.CompressFormat.PNG, 100, output)) {
            Log.w(TAG, "Could not encode an installed app icon.");
            return null;
        }
        return "data:image/png;base64,"
                + Base64.encodeToString(output.toByteArray(), Base64.NO_WRAP);
    }
}
