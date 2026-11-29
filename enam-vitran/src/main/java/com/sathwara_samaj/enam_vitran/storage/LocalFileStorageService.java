package com.sathwara_samaj.enam_vitran.storage;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class LocalFileStorageService {

    private final AppProperties appProperties;

    public void store(String key, byte[] bytes) throws IOException {
        Path base = Path.of(appProperties.getStorage().getLocalDir()).toAbsolutePath().normalize();
        Path target = base.resolve(key).normalize();
        if (!target.startsWith(base)) {
            throw new SecurityException("Invalid storage key path");
        }
        Files.createDirectories(target.getParent());
        Files.write(target, bytes);
    }

    public InputStream loadStream(String key) throws IOException {
        Path base = Path.of(appProperties.getStorage().getLocalDir()).toAbsolutePath().normalize();
        Path target = base.resolve(key).normalize();
        if (!target.startsWith(base) || !Files.exists(target)) {
            throw new FileNotFoundException("માર્કશીટ ફાઈલ મળી નથી: " + key);
        }
        return Files.newInputStream(target);
    }

    public void delete(String key) throws IOException {
        Path base = Path.of(appProperties.getStorage().getLocalDir()).toAbsolutePath().normalize();
        Path target = base.resolve(key).normalize();
        if (!target.startsWith(base)) {
            throw new SecurityException("Invalid storage key path");
        }
        Files.deleteIfExists(target);
    }
}
