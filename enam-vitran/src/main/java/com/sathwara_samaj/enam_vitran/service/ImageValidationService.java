package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import java.io.IOException;
import java.util.Locale;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ImageValidationService {

    private final AppProperties appProperties;

    public ValidatedImage validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("મૂળ માર્કશીટનો ફોટો અપલોડ કરવો ફરજિયાત છે.");
        }

        long maxSize = appProperties.getMaxMarksheetSizeBytes();
        if (file.getSize() > maxSize) {
            throw new IllegalArgumentException("માર્કશીટ ફાઈલનું કદ 2 MB થી વધુ ન હોવું જોઈએ.");
        }

        byte[] bytes;
        try {
            bytes = file.getBytes();
        } catch (IOException e) {
            throw new IllegalArgumentException("માર્કશીટ ફાઈલ વાંચી શકાઈ નથી. કૃપા કરીને ફરી પ્રયાસ કરો.");
        }

        if (bytes.length == 0) {
            throw new IllegalArgumentException("ખાલી ફાઈલ અપલોડ કરી શકાતી નથી.");
        }
        if (bytes.length > maxSize) {
            throw new IllegalArgumentException("માર્કશીટ ફાઈલનું કદ 2 MB થી વધુ ન હોવું જોઈએ.");
        }

        DetectedType detected = detectImageType(bytes);
        if (detected == null) {
            throw new IllegalArgumentException(
                    "માત્ર ઈમેજ ફોર્મેટ (JPG, JPEG, PNG અથવા WEBP) માન્ય છે. PDF કે અન્ય ફાઈલ અપલોડ કરશો નહીં.");
        }

        String originalName = sanitizeFilename(file.getOriginalFilename(), detected.extension());
        return new ValidatedImage(bytes, detected.contentType(), detected.extension(), originalName);
    }

    private DetectedType detectImageType(byte[] b) {
        // JPEG: FF D8 FF
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return new DetectedType("image/jpeg", "jpg");
        }
        // PNG: 89 50 4E 47 0D 0A 1A 0A
        if (b.length >= 8
                && (b[0] & 0xFF) == 0x89
                && b[1] == 0x50
                && b[2] == 0x4E
                && b[3] == 0x47
                && b[4] == 0x0D
                && b[5] == 0x0A
                && b[6] == 0x1A
                && b[7] == 0x0A) {
            return new DetectedType("image/png", "png");
        }
        // WEBP: RIFF....WEBP
        if (b.length >= 12
                && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return new DetectedType("image/webp", "webp");
        }
        return null;
    }

    private String sanitizeFilename(String original, String fallbackExt) {
        if (original == null || original.isBlank()) {
            return "marksheet." + fallbackExt;
        }
        String base = original.replaceAll("[^A-Za-z0-9._-]", "_");
        if (base.length() > 100) {
            base = base.substring(base.length() - 100);
        }
        String lower = base.toLowerCase(Locale.ROOT);
        if (!lower.endsWith("." + fallbackExt) && !(fallbackExt.equals("jpg") && lower.endsWith(".jpeg"))) {
            return base + "." + fallbackExt;
        }
        return base;
    }

    private record DetectedType(String contentType, String extension) {
    }

    public record ValidatedImage(byte[] bytes, String contentType, String extension, String sanitizedFilename) {
    }
}
