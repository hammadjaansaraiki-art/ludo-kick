package com.ludokick.fununlimited;

import android.os.Handler;
import android.os.Looper;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdListener;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.AdSize;
import com.google.android.gms.ads.AdView;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.RequestConfiguration;
import com.google.android.gms.ads.interstitial.InterstitialAd;
import com.google.android.gms.ads.interstitial.InterstitialAdLoadCallback;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

/**
 * The three ads of the game: a video for coins, a full ad between games and a strip under the menu.
 * These are Google's own TEST ads: safe to tap, and they earn nothing.
 * Before real ads go in: put the real numbers here and in AndroidManifest.xml, and ask for consent first where the law wants it (Google UMP).
 */
@CapacitorPlugin(name = "LudoAds")
public class LudoAds extends Plugin {

    private static final String REWARD = "ca-app-pub-3940256099942544/5224354917";
    private static final String FULL = "ca-app-pub-3940256099942544/1033173712";
    private static final String STRIP = "ca-app-pub-3940256099942544/9214589741";

    private final Handler ui = new Handler(Looper.getMainLooper());
    private boolean started, ready, rewardLoading, fullLoading, stripOn;
    private RewardedAd reward;
    private InterstitialAd full;
    private AdView strip;
    private PluginCall waiting; // the player tapped before the video was here

    @PluginMethod
    public void start(PluginCall call) {
        if (started) {
            call.resolve();
            return;
        }
        started = true;
        MobileAds.setRequestConfiguration(
            new RequestConfiguration.Builder().setMaxAdContentRating(RequestConfiguration.MAX_AD_CONTENT_RATING_PG).build()
        );
        new Thread(() ->
            MobileAds.initialize(getContext(), status ->
                ui.post(() -> {
                    ready = true;
                    loadReward();
                    loadFull();
                    if (stripOn) showStrip();
                })
            )
        ).start();
        call.resolve();
    }

    /** The camera hole, in the page's own pixels. */
    @PluginMethod
    public void cut(PluginCall call) {
        float d = getContext().getResources().getDisplayMetrics().density;
        JSObject r = new JSObject();
        r.put("ct", MainActivity.cut.top / d);
        r.put("cl", MainActivity.cut.left / d);
        r.put("cr", MainActivity.cut.right / d);
        call.resolve(r);
    }

    /* ---- Video for coins ---- */

    private void loadReward() {
        if (!ready || rewardLoading || reward != null) return;
        rewardLoading = true;
        RewardedAd.load(getContext(), REWARD, new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
            @Override
            public void onAdLoaded(RewardedAd ad) {
                rewardLoading = false;
                reward = ad;
                PluginCall c = waiting;
                waiting = null;
                if (c != null) showReward(c);
            }

            @Override
            public void onAdFailedToLoad(LoadAdError e) {
                rewardLoading = false;
                PluginCall c = waiting;
                waiting = null;
                if (c != null) answer(c, false);
            }
        });
    }

    @PluginMethod
    public void reward(PluginCall call) {
        ui.post(() -> {
            if (reward != null) {
                showReward(call);
                return;
            }
            if (!ready || waiting != null) {
                answer(call, false);
                return;
            }
            waiting = call;
            loadReward();
            ui.postDelayed(() -> {
                if (waiting != call) return;
                waiting = null;
                answer(call, false);
            }, 12000);
        });
    }

    private void showReward(PluginCall call) {
        RewardedAd ad = reward;
        reward = null;
        boolean[] earned = { false };
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
            @Override
            public void onAdDismissedFullScreenContent() {
                answer(call, earned[0]);
                loadReward();
            }

            @Override
            public void onAdFailedToShowFullScreenContent(AdError e) {
                answer(call, false);
                loadReward();
            }
        });
        ad.show(getActivity(), item -> earned[0] = true);
    }

    /* ---- Full ad between games ---- */

    private void loadFull() {
        if (!ready || fullLoading || full != null) return;
        fullLoading = true;
        InterstitialAd.load(getContext(), FULL, new AdRequest.Builder().build(), new InterstitialAdLoadCallback() {
            @Override
            public void onAdLoaded(InterstitialAd ad) {
                fullLoading = false;
                full = ad;
            }

            @Override
            public void onAdFailedToLoad(LoadAdError e) {
                fullLoading = false;
            }
        });
    }

    /** Never makes the player wait: without a loaded ad it answers at once. */
    @PluginMethod
    public void full(PluginCall call) {
        ui.post(() -> {
            InterstitialAd ad = full;
            if (ad == null) {
                loadFull();
                answer(call, false);
                return;
            }
            full = null;
            ad.setFullScreenContentCallback(new FullScreenContentCallback() {
                @Override
                public void onAdDismissedFullScreenContent() {
                    answer(call, true);
                    loadFull();
                }

                @Override
                public void onAdFailedToShowFullScreenContent(AdError e) {
                    answer(call, false);
                    loadFull();
                }
            });
            ad.show(getActivity());
        });
    }

    /* ---- Strip under the menu: the game gets shorter, so the strip never covers a button ---- */

    @PluginMethod
    public void strip(PluginCall call) {
        boolean on = Boolean.TRUE.equals(call.getBoolean("on", false));
        ui.post(() -> {
            stripOn = on;
            if (on) showStrip();
            else hideStrip();
            call.resolve();
        });
    }

    private void showStrip() {
        if (!ready || getActivity() == null) return;
        if (strip == null) {
            FrameLayout root = getActivity().findViewById(android.R.id.content);
            int width = (int) (root.getWidth() / getContext().getResources().getDisplayMetrics().density);
            if (width < 100) return;
            strip = new AdView(getActivity());
            strip.setAdUnitId(STRIP);
            strip.setAdSize(AdSize.getCurrentOrientationAnchoredAdaptiveBannerAdSize(getContext(), width));
            strip.setVisibility(View.GONE);
            strip.setAdListener(new AdListener() {
                @Override
                public void onAdLoaded() {
                    if (stripOn) place();
                }
            });
            root.addView(strip, new FrameLayout.LayoutParams(ViewGroup.LayoutParams.WRAP_CONTENT, ViewGroup.LayoutParams.WRAP_CONTENT, Gravity.BOTTOM | Gravity.CENTER_HORIZONTAL));
            strip.loadAd(new AdRequest.Builder().build());
            return;
        }
        strip.resume();
        if (strip.getResponseInfo() != null) place();
        else strip.loadAd(new AdRequest.Builder().build());
    }

    private void place() {
        strip.setVisibility(View.VISIBLE);
        gap(strip.getAdSize() == null ? 0 : strip.getAdSize().getHeightInPixels(getContext()));
    }

    private void hideStrip() {
        gap(0);
        if (strip == null) return;
        strip.setVisibility(View.GONE);
        strip.pause();
    }

    private void gap(int px) {
        View web = getBridge().getWebView();
        ViewGroup.MarginLayoutParams p = (ViewGroup.MarginLayoutParams) web.getLayoutParams();
        if (p.bottomMargin == px) return;
        p.bottomMargin = px;
        web.setLayoutParams(p);
    }

    /** The phone was turned: a strip of the new width is needed. */
    @Override
    protected void handleOnConfigurationChanged(android.content.res.Configuration c) {
        if (strip == null) return;
        gap(0);
        ((ViewGroup) strip.getParent()).removeView(strip);
        strip.destroy();
        strip = null;
        if (stripOn) ui.postDelayed(() -> {
            if (stripOn && strip == null) showStrip();
        }, 400);
    }

    @Override
    protected void handleOnPause() {
        if (strip != null) strip.pause();
    }

    @Override
    protected void handleOnResume() {
        if (strip != null && stripOn) strip.resume();
    }

    @Override
    protected void handleOnDestroy() {
        if (strip != null) strip.destroy();
        strip = null;
    }

    private void answer(PluginCall call, boolean ok) {
        JSObject r = new JSObject();
        r.put("ok", ok);
        call.resolve(r);
    }
}
