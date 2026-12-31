package com.ludokick.fununlimited;

import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.view.WindowManager;
import androidx.core.graphics.Insets;
import androidx.core.view.ViewCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    static Insets cut = Insets.NONE; // where the camera hole is

    @Override
    public void onCreate(Bundle state) {
        registerPlugin(LudoAds.class);
        super.onCreate(state);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); // people think between turns
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        // the picture fills the whole phone, also around the camera hole
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams w = getWindow().getAttributes();
            w.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30
                ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(w);
        }
        View root = findViewById(android.R.id.content);
        root.setBackgroundColor(0xFF0F3A9F);
        // the page itself keeps its buttons clear of the camera hole; only the keyboard makes it shorter
        ViewCompat.setOnApplyWindowInsetsListener(root, (view, insets) -> {
            Insets was = cut;
            cut = insets.getInsets(WindowInsetsCompat.Type.displayCutout());
            view.setPadding(0, 0, 0, insets.getInsets(WindowInsetsCompat.Type.ime()).bottom);
            if (!cut.equals(was) && getBridge() != null) getBridge().triggerWindowJSEvent("cutchange");
            return WindowInsetsCompat.CONSUMED;
        });
        fullScreen();
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullScreen();
    }

    private void fullScreen() {
        WindowInsetsControllerCompat bars = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        bars.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
        bars.hide(WindowInsetsCompat.Type.systemBars());
    }
}
