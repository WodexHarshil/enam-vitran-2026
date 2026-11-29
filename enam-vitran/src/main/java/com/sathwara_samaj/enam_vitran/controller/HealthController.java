package com.sathwara_samaj.enam_vitran.controller;

import com.sathwara_samaj.enam_vitran.service.DatabaseHeartbeatService;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/health")
@RequiredArgsConstructor
public class HealthController {

    private final ObjectProvider<DatabaseHeartbeatService> heartbeatServiceProvider;

    @GetMapping
    public Map<String, Object> health() {
        Map<String, Object> response = new LinkedHashMap<>();
        response.put("status", "UP");
        response.put("service", "shree-satwara-social-group-ratanpar-enam-vitran");
        response.put("timestamp", Instant.now().toString());

        DatabaseHeartbeatService heartbeatService = heartbeatServiceProvider.getIfAvailable();
        if (heartbeatService != null) {
            response.put("database", heartbeatService.pingDatabase() ? "UP" : "DOWN");
        }
        return response;
    }
}
