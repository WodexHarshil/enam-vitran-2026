package com.sathwara_samaj.enam_vitran.security;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS_PER_IP = 5;
    private static final long IP_WINDOW_SECONDS = 900; // 15 minutes
    private static final int MAX_GLOBAL_ATTEMPTS = 25;
    private static final long GLOBAL_WINDOW_SECONDS = 300; // 5 minutes
    private static final int MAX_TRACKED_IPS = 5000;

    private final Map<String, AttemptWindow> attempts = new ConcurrentHashMap<>();
    private volatile AttemptWindow globalWindow = new AttemptWindow(0, 0);

    public boolean isBlocked(String clientIp) {
        long now = Instant.now().getEpochSecond();
        AttemptWindow global = this.globalWindow;
        if (now - global.windowStartEpoch <= GLOBAL_WINDOW_SECONDS && global.count >= MAX_GLOBAL_ATTEMPTS) {
            return true;
        }
        AttemptWindow w = attempts.get(clientIp);
        if (w == null) {
            return false;
        }
        if (now - w.windowStartEpoch > IP_WINDOW_SECONDS) {
            attempts.remove(clientIp);
            return false;
        }
        return w.count >= MAX_ATTEMPTS_PER_IP;
    }

    public synchronized void recordFailure(String clientIp) {
        long now = Instant.now().getEpochSecond();
        if (now - globalWindow.windowStartEpoch > GLOBAL_WINDOW_SECONDS) {
            globalWindow = new AttemptWindow(now, 1);
        } else {
            globalWindow = new AttemptWindow(globalWindow.windowStartEpoch, globalWindow.count + 1);
        }

        if (attempts.size() > MAX_TRACKED_IPS) {
            attempts.entrySet().removeIf(e -> now - e.getValue().windowStartEpoch > IP_WINDOW_SECONDS);
        }
        attempts.compute(clientIp, (k, existing) -> {
            if (existing == null || now - existing.windowStartEpoch > IP_WINDOW_SECONDS) {
                return new AttemptWindow(now, 1);
            }
            return new AttemptWindow(existing.windowStartEpoch, existing.count + 1);
        });
    }

    public void reset(String clientIp) {
        attempts.remove(clientIp);
    }

    private record AttemptWindow(long windowStartEpoch, int count) {
    }
}
