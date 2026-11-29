package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.repository.StudentSubmissionRepository;
import com.sathwara_samaj.enam_vitran.storage.MarksheetStorageService;
import jakarta.persistence.EntityManager;
import java.io.BufferedOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Streams all uploaded marksheets into a single ZIP file with minimal memory overhead.
 * Creates one folder per marksheet named after the student's registration number (submissionCode).
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ZipExportService {

    private static final int BATCH_SIZE = 250;

    private final StudentSubmissionRepository repository;
    private final MarksheetStorageService storageService;
    private final EntityManager entityManager;

    @Transactional(readOnly = true)
    public void writeAllMarksheetsZip(OutputStream outputStream) throws IOException {
        Map<String, Integer> registrationFolderCounts = new HashMap<>();
        byte[] buffer = new byte[32768];
        long totalExported = 0;

        try (ZipOutputStream zos = new ZipOutputStream(new BufferedOutputStream(outputStream, 32768))) {
            // Level 1 avoids re-compressing already-compressed JPEG/PNG/WEBP images while streaming fast.
            zos.setLevel(1);

            int pageIdx = 0;
            while (true) {
                Page<StudentSubmission> batch = repository.findAllByOrderByIdAsc(PageRequest.of(pageIdx, BATCH_SIZE));
                List<StudentSubmission> content = batch.getContent();
                if (content.isEmpty()) {
                    break;
                }

                for (StudentSubmission s : content) {
                    totalExported++;
                    String baseFolder = sanitizeRegistrationFolder(s.getSubmissionCode(), s.getId());
                    int occurrence = registrationFolderCounts.merge(baseFolder, 1, Integer::sum);
                    String folderName = occurrence == 1 ? baseFolder : baseFolder + "_" + occurrence;

                    zos.putNextEntry(new ZipEntry(folderName + "/"));
                    zos.closeEntry();

                    String ext = resolveExtension(s.getMarksheetContentType(), s.getMarksheetOriginalFilename());
                    String fileName = s.getSubmissionCode() + "_" + sanitizeAscii(s.getStudentName()) + "." + ext;
                    String entryPath = folderName + "/" + fileName;

                    try (InputStream in = storageService.loadStream(s.getMarksheetStorageType(), s.getMarksheetStorageKey())) {
                        zos.putNextEntry(new ZipEntry(entryPath));
                        int read;
                        while ((read = in.read(buffer)) != -1) {
                            zos.write(buffer, 0, read);
                        }
                        zos.closeEntry();
                    } catch (Exception ex) {
                        log.warn("Could not read marksheet for submission {}: {}", s.getId(), ex.getMessage());
                        zos.putNextEntry(new ZipEntry(folderName + "/ERROR_README.txt"));
                        zos.write(("Marksheet could not be retrieved for " + s.getSubmissionCode() + "\n")
                                .getBytes(StandardCharsets.UTF_8));
                        zos.closeEntry();
                    }
                }

                zos.flush();
                entityManager.clear();
                if (!batch.hasNext()) {
                    break;
                }
                pageIdx++;
            }

            if (totalExported == 0) {
                zos.putNextEntry(new ZipEntry("README.txt"));
                zos.write("હજુ સુધી કોઈ વિદ્યાર્થીની માર્કશીટ સબમિટ થયેલ નથી.\n".getBytes(StandardCharsets.UTF_8));
                zos.closeEntry();
            }
        }
    }

    private String sanitizeRegistrationFolder(String submissionCode, Long id) {
        if (submissionCode == null || submissionCode.isBlank()) {
            return id != null ? "submission_" + id : "unknown";
        }
        String cleaned = submissionCode.trim().replaceAll("[^A-Za-z0-9_-]", "_");
        return cleaned.isEmpty() ? (id != null ? "submission_" + id : "unknown") : cleaned;
    }

    private String sanitizeAscii(String s) {
        if (s == null || s.isBlank()) {
            return "marksheet";
        }
        String cleaned = s.trim().replaceAll("[^A-Za-z0-9_-]", "_");
        if (cleaned.isBlank() || cleaned.replace("_", "").isEmpty()) {
            return "marksheet";
        }
        return cleaned.length() > 30 ? cleaned.substring(0, 30) : cleaned;
    }

    private String resolveExtension(String contentType, String originalFilename) {
        if ("application/pdf".equalsIgnoreCase(contentType)) {
            return "pdf";
        }
        if ("image/png".equalsIgnoreCase(contentType)) {
            return "png";
        }
        if ("image/webp".equalsIgnoreCase(contentType)) {
            return "webp";
        }
        if ("image/gif".equalsIgnoreCase(contentType)) {
            return "gif";
        }
        if ("image/bmp".equalsIgnoreCase(contentType)) {
            return "bmp";
        }
        if ("image/heic".equalsIgnoreCase(contentType) || "image/heif".equalsIgnoreCase(contentType)) {
            return "heic";
        }
        if ("image/jpeg".equalsIgnoreCase(contentType)) {
            return "jpg";
        }
        if (originalFilename != null && originalFilename.contains(".")) {
            String ext = originalFilename.substring(originalFilename.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
            if (ext.equals("jpg") || ext.equals("jpeg") || ext.equals("png")
                    || ext.equals("webp") || ext.equals("pdf") || ext.equals("gif")
                    || ext.equals("bmp") || ext.equals("heic") || ext.equals("heif")) {
                return ext;
            }
        }
        return "jpg";
    }
}
