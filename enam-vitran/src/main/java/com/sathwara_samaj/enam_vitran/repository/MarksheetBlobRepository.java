package com.sathwara_samaj.enam_vitran.repository;

import com.sathwara_samaj.enam_vitran.model.MarksheetBlob;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface MarksheetBlobRepository extends JpaRepository<MarksheetBlob, Long> {
    Optional<MarksheetBlob> findByStorageKey(String storageKey);

    void deleteByStorageKey(String storageKey);
}
