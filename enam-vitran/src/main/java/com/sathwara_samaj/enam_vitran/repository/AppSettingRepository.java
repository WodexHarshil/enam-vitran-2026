package com.sathwara_samaj.enam_vitran.repository;

import com.sathwara_samaj.enam_vitran.model.AppSetting;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AppSettingRepository extends JpaRepository<AppSetting, String> {
}
