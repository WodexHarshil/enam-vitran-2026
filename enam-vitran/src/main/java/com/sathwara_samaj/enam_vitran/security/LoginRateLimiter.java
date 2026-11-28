package com.sathwara_samaj.enam_vitran.security;

import java.time.Instant;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;

@Component
public class LoginRateLimiter {

    private static final int MAX_ATTEMPTS = 15;
    private static final long WINDOW_SECONDS = 300;
    private static final int MAX_TRACKED_IPS = 5000;

    private final Map<String, AttemptWindow> attempts = new ConcurrentHashMap<>();

    public boolean isBlocked(String clientIp) {
        AttemptWindow w = attempts.get(clientIp);
        if (w == null) {
            return false;
        }
        long now = Instant.now().getEpochSecond();
        if (now - w.windowStartEpoch > WINDOW_SECONDS) {
            attempts.remove(clientIp);
            return false;
        }
        return w.count >= MAX_ATTEMPTS;
    }

    public void recordFailure(String clientIp) {
        long now = Instant.now().getEpochSecond();
        if (attempts.size() > MAX_TRACKED_IPS) {
            attempts.entrySet().removeIf(e -> now - e.getValue().windowStartEpoch > WINDOW_SECONDS);
        }
        attempts.compute(clientIp, (k, existing) -> {
            if (existing == null || now - existing.windowStartEpoch > WINDOW_SECONDS) {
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
