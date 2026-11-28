package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.model.AppSetting;
import com.sathwara_samaj.enam_vitran.repository.AppSettingRepository;
import java.time.Instant;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class RegistrationStatusService {

    public static final String KEY_REGISTRATIONS_OPEN = "registrations_open";

    private final AppSettingRepository settingRepository;

    @Transactional(readOnly = true)
    public RegistrationStatus getStatus() {
        return settingRepository.findById(KEY_REGISTRATIONS_OPEN)
                .map(setting -> new RegistrationStatus(
                        !"false".equalsIgnoreCase(setting.getSettingValue().trim()),
                        setting.getUpdatedAt()))
                .orElseGet(() -> new RegistrationStatus(true, Instant.now()));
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
        return new RegistrationStatus(open, now);
    }

    public record RegistrationStatus(boolean open, Instant updatedAt) {
    }
}
