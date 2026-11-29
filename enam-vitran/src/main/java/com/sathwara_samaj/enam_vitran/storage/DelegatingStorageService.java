package com.sathwara_samaj.enam_vitran.storage;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import com.sathwara_samaj.enam_vitran.model.StorageType;
import java.io.IOException;
import java.io.InputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

@Primary
@Service
@RequiredArgsConstructor
public class DelegatingStorageService implements MarksheetStorageService {

    private final AppProperties appProperties;
    private final S3SigV4StorageService s3Storage;
    private final DatabaseBlobStorageService dbStorage;
    private final LocalFileStorageService localStorage;

    @Override
    public StorageType store(String key, byte[] bytes, String contentType) throws IOException {
        StorageType target = resolveActiveStorageType();
        switch (target) {
            case S3 -> s3Storage.store(key, bytes, contentType);
            case LOCAL -> localStorage.store(key, bytes);
            case DATABASE -> dbStorage.store(key, bytes, contentType);
        }
        return target;
    }

    @Override
    public InputStream loadStream(StorageType storageType, String key) throws IOException {
        return switch (storageType) {
            case S3 -> s3Storage.loadStream(key);
            case LOCAL -> localStorage.loadStream(key);
            case DATABASE -> dbStorage.loadStream(key);
        };
    }

    @Override
    public void delete(StorageType storageType, String key) throws IOException {
        if (storageType == null || key == null || key.isBlank()) {
            return;
        }
        switch (storageType) {
            case S3 -> s3Storage.delete(key);
            case LOCAL -> localStorage.delete(key);
            case DATABASE -> dbStorage.delete(key);
        }
    }

    private StorageType resolveActiveStorageType() {
        String mode = appProperties.getStorage().getMode();
        if ("s3".equalsIgnoreCase(mode)) {
            if (!appProperties.getStorage().getS3().isConfigured()) {
                throw new IllegalStateException("S3 storage mode is enabled but S3 credentials are incomplete.");
            }
            return StorageType.S3;
        }
        if ("local".equalsIgnoreCase(mode)) {
            return StorageType.LOCAL;
        }
        if ("database".equalsIgnoreCase(mode)) {
            return StorageType.DATABASE;
        }
        // 'auto' mode: prefer S3 when configured (recommended for 10,000+ marksheets), else PostgreSQL blob fallback.
        if (appProperties.getStorage().getS3().isConfigured()) {
            return StorageType.S3;
        }
        return StorageType.DATABASE;
    }
}
