package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.config.AppProperties;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
@RequiredArgsConstructor
public class ImageValidationService {

    private static final Set<String> HEIC_BRANDS = Set.of(
            "heic", "heix", "hevc", "hevx", "mif1", "msf1", "heis", "hevm"
    );

    private final AppProperties appProperties;

    public ValidatedImage validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw new IllegalArgumentException("મૂળ માર્કશીટનો ફોટો અથવા ફાઈલ અપલોડ કરવી ફરજિયાત છે.");
        }

        long maxSize = appProperties.getMaxMarksheetSizeBytes();
        if (maxSize > 0 && file.getSize() > maxSize) {
            throw new IllegalArgumentException("માર્કશીટ ફાઈલનું કદ નિર્ધારિત મર્યાદાથી વધુ છે.");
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
        if (maxSize > 0 && bytes.length > maxSize) {
            throw new IllegalArgumentException("માર્કશીટ ફાઈલનું કદ નિર્ધારિત મર્યાદાથી વધુ છે.");
        }

        DetectedType detected = detectMarksheetType(bytes);
        if (detected == null) {
            throw new IllegalArgumentException(
                    "અમાન્ય ફાઈલ ફોર્મેટ! કૃપા કરીને માત્ર માર્કશીટનો ફોટો અથવા પીડીએફ ફાઈલ અપલોડ કરો.");
        }

        String originalName = sanitizeFilename(file.getOriginalFilename(), detected.extension());
        return new ValidatedImage(bytes, detected.contentType(), detected.extension(), originalName);
    }

    private DetectedType detectMarksheetType(byte[] b) {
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
        // GIF: GIF87a / GIF89a
        if (b.length >= 6
                && b[0] == 'G' && b[1] == 'I' && b[2] == 'F'
                && b[3] == '8' && (b[4] == '7' || b[4] == '9') && b[5] == 'a') {
            return new DetectedType("image/gif", "gif");
        }
        // BMP: BM
        if (b.length >= 2 && b[0] == 'B' && b[1] == 'M') {
            return new DetectedType("image/bmp", "bmp");
        }
        // PDF: %PDF-
        if (b.length >= 5
                && b[0] == '%' && b[1] == 'P' && b[2] == 'D' && b[3] == 'F' && b[4] == '-') {
            return new DetectedType("application/pdf", "pdf");
        }
        // HEIC / HEIF ISO BMFF ftyp box
        if (b.length >= 12 && b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p') {
            String brand = new String(b, 8, 4, StandardCharsets.US_ASCII).toLowerCase(Locale.ROOT);
            if (HEIC_BRANDS.contains(brand)) {
                return new DetectedType("image/heic", "heic");
            }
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
