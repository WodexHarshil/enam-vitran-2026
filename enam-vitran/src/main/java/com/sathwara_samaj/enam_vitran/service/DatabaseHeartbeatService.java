package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.model.AppSetting;
import com.sathwara_samaj.enam_vitran.repository.AppSettingRepository;
import java.sql.Connection;
import java.sql.ResultSet;
import java.sql.Statement;
import java.time.Instant;
import java.util.Map;
import javax.sql.DataSource;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

/**
 * Periodically executes a lightweight SELECT 1 query every 4 minutes so Neon PostgreSQL
 * remains warm and never suspends due to inactivity, and seeds keep-alive configuration
 * metadata in app_settings.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class DatabaseHeartbeatService {

    private static final String HEARTBEAT_QUERY = "SELECT 1";

    private final ObjectProvider<DataSource> dataSourceProvider;
    private final ObjectProvider<AppSettingRepository> settingRepositoryProvider;

    @Value("${app.heartbeat.enabled:true}")
    private boolean heartbeatEnabled = true;

    @Value("${app.heartbeat.interval-ms:240000}")
    private long heartbeatIntervalMs = 240_000L;

    @EventListener(ApplicationReadyEvent.class)
    public void warmUpOnStartup() {
        seedKeepaliveConfig();
        pingDatabase();
    }

    @Scheduled(
            fixedRateString = "${app.heartbeat.interval-ms:240000}",
            initialDelayString = "${app.heartbeat.initial-delay-ms:240000}"
    )
    public void scheduledHeartbeat() {
        boolean ok = pingDatabase();
        if (ok) {
            log.debug("Database heartbeat SELECT 1 succeeded");
        }
    }

    public boolean pingDatabase() {
        DataSource dataSource = dataSourceProvider.getIfAvailable();
        if (dataSource == null) {
            return false;
        }
        try (Connection connection = dataSource.getConnection();
             Statement statement = connection.createStatement();
             ResultSet rs = statement.executeQuery(HEARTBEAT_QUERY)) {
            return rs.next();
        } catch (Exception ex) {
            log.warn("Database heartbeat query failed: {}", ex.getMessage());
            return false;
        }
    }

    public void seedKeepaliveConfig() {
        AppSettingRepository settingRepo = settingRepositoryProvider.getIfAvailable();
        if (settingRepo == null) {
            return;
        }
        try {
            Instant now = Instant.now();
            Map<String, String> defaults = Map.of(
                    "db_heartbeat_enabled", String.valueOf(heartbeatEnabled),
                    "db_heartbeat_interval_ms", String.valueOf(heartbeatIntervalMs),
                    "db_heartbeat_query", HEARTBEAT_QUERY,
                    "health_check_path", "/api/health",
                    "external_monitor_interval_minutes", "4"
            );
            for (Map.Entry<String, String> entry : defaults.entrySet()) {
                settingRepo.save(new AppSetting(entry.getKey(), entry.getValue(), now));
            }
        } catch (Exception ex) {
            log.warn("Could not seed keepalive settings in database: {}", ex.getMessage());
        }
    }
}
