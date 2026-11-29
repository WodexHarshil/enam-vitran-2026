package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.model.AppSetting;
import com.sathwara_samaj.enam_vitran.repository.AppSettingRepository;
import java.time.Instant;
import java.util.concurrent.atomic.AtomicReference;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Slf4j
@Service
@RequiredArgsConstructor
public class RegistrationStatusService {

    public static final String KEY_REGISTRATIONS_OPEN = "registrations_open";

    private final AppSettingRepository settingRepository;
    private final AtomicReference<RegistrationStatus> cachedStatus = new AtomicReference<>();

    @EventListener(ApplicationReadyEvent.class)
    public void warmStatusCache() {
        try {
            RegistrationStatus loaded = loadFromDb();
            cachedStatus.set(loaded);
        } catch (Exception ex) {
            log.warn("Could not warm registration status cache on startup: {}", ex.getMessage());
        }
    }

    @Transactional(readOnly = true)
    public RegistrationStatus getStatus() {
        RegistrationStatus cached = cachedStatus.get();
        if (cached != null) {
            return cached;
        }
        RegistrationStatus loaded = loadFromDb();
        cachedStatus.set(loaded);
        return loaded;
    }

    @Transactional(readOnly = true)
    public boolean isRegistrationsOpen() {
        return getStatus().open();
    }

    @Transactional
    public RegistrationStatus setRegistrationsOpen(boolean open) {
        Instant now = Instant.now();
        AppSetting setting = new AppSetting(KEY_REGISTRATIONS_OPEN, String.valueOf(open), now);
        settingRepository.save(setting);
        RegistrationStatus updated = new RegistrationStatus(open, now);
        cachedStatus.set(updated);
        return updated;
    }

    private RegistrationStatus loadFromDb() {
        return settingRepository.findById(KEY_REGISTRATIONS_OPEN)
                .map(setting -> new RegistrationStatus(
                        !"false".equalsIgnoreCase(setting.getSettingValue().trim()),
                        setting.getUpdatedAt()))
                .orElseGet(() -> new RegistrationStatus(true, Instant.now()));
    }

    public record RegistrationStatus(boolean open, Instant updatedAt) {
    }
}
