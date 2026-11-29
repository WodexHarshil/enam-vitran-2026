package com.sathwara_samaj.enam_vitran.service;

import com.sathwara_samaj.enam_vitran.model.StudentSubmission;
import com.sathwara_samaj.enam_vitran.model.StudentType;
import com.sathwara_samaj.enam_vitran.repository.StudentSubmissionRepository;
import com.sathwara_samaj.enam_vitran.repository.StudentSubmissionSpecifications;
import jakarta.persistence.EntityManager;
import java.io.BufferedOutputStream;
import java.io.BufferedWriter;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Memory-efficient streaming OOXML (.xlsx) exporter built without heavyweight external dependencies.
 * Capable of streaming 10,000+ rows in under ~20 MB RAM with real clickable per-record marksheet links.
 */
@Service
@RequiredArgsConstructor
public class ExcelExportService {

    private static final int BATCH_SIZE = 500;
    private static final ZoneId IST_ZONE = ZoneId.of("Asia/Kolkata");
    private static final DateTimeFormatter DATE_FMT =
            DateTimeFormatter.ofPattern("dd-MM-yyyy HH:mm").withZone(IST_ZONE);

    private static final String[] HEADERS = {
        "ક્રમ",
        "રજીસ્ટ્રેશન નં.",
        "વિદ્યાર્થીની અટક",
        "વિદ્યાર્થીનું નામ",
        "પિતાનું નામ",
        "પિતાનો મોબાઈલ નંબર",
        "હાલનું સંપૂર્ણ સરનામું",
        "વિભાગ",
        "ધોરણ",
        "ટકાવારી (%)",
        "પર્સેન્ટાઈલ",
        "ડિગ્રી",
        "કોર્સ",
        "સીજીપીએ",
        "ગ્રેડ",
        "પરિણામનું વર્ષ",
        "માર્કશીટ (જુઓ / ડાઉનલોડ)",
        "સબમિટ તારીખ"
    };

    private static final int[] COL_WIDTHS = {
        8, 18, 16, 18, 18, 18, 36, 12, 12, 14, 14, 22, 28, 14, 14, 16, 28, 20
    };

    private final StudentSubmissionRepository repository;
    private final EntityManager entityManager;

    @Transactional(readOnly = true)
    public void writeExcel(
            OutputStream outputStream,
            String viewerBaseUrl,
            StudentType studentType,
            Integer standard,
            String degree,
            String course,
            Integer resultYear,
            String search,
            String sortBy,
            String sortDir
    ) throws IOException {
        String cleanBaseUrl = viewerBaseUrl.replaceAll("/+$", "");
        Specification<StudentSubmission> spec = StudentSubmissionSpecifications.withFilters(
                studentType, standard, degree, course, resultYear, search
        );
        Sort sort = SubmissionService.buildSort(sortBy, sortDir);

        Path sheetBodyTemp = Files.createTempFile("ev-sheet-", ".xml");
        Path linksTemp = Files.createTempFile("ev-links-", ".xml");
        Path relsTemp = Files.createTempFile("ev-rels-", ".xml");

        long totalRows = 0;
        long linkIndex = 0;

        try {
            try (BufferedWriter sheetWriter = Files.newBufferedWriter(sheetBodyTemp, StandardCharsets.UTF_8);
                 BufferedWriter linksWriter = Files.newBufferedWriter(linksTemp, StandardCharsets.UTF_8);
                 BufferedWriter relsWriter = Files.newBufferedWriter(relsTemp, StandardCharsets.UTF_8)) {

                sheetWriter.write("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>");
                sheetWriter.write("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" "
                        + "xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">");
                sheetWriter.write("<sheetViews><sheetView workbookViewId=\"0\">"
                        + "<pane ySplit=\"1\" topLeftCell=\"A2\" activePane=\"bottomLeft\" state=\"frozen\"/>"
                        + "</sheetView></sheetViews>");
                sheetWriter.write("<sheetFormatPr defaultRowHeight=\"20\"/>");
                sheetWriter.write("<cols>");
                for (int i = 0; i < COL_WIDTHS.length; i++) {
                    int colNum = i + 1;
                    sheetWriter.write("<col min=\"" + colNum + "\" max=\"" + colNum + "\" width=\"" + COL_WIDTHS[i] + "\" customWidth=\"1\"/>");
                }
                sheetWriter.write("</cols>");
                sheetWriter.write("<sheetData>");

                // Header row (Row 1)
                sheetWriter.write("<row r=\"1\" ht=\"26\" customHeight=\"1\">");
                for (int c = 0; c < HEADERS.length; c++) {
                    writeTextCell(sheetWriter, colRef(c) + "1", 1, HEADERS[c], false);
                }
                sheetWriter.write("</row>");

                relsWriter.write("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>");
                relsWriter.write("<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">");

                int pageIdx = 0;
                long rowNum = 1;
                while (true) {
                    Page<StudentSubmission> batch = repository.findAll(spec, PageRequest.of(pageIdx, BATCH_SIZE, sort));
                    List<StudentSubmission> content = batch.getContent();
                    if (content.isEmpty()) {
                        break;
                    }
                    for (StudentSubmission s : content) {
                        rowNum++;
                        totalRows++;
                        linkIndex++;
                        String rId = "rId" + linkIndex;
                        String marksheetUrl = cleanBaseUrl + "/marksheet/" + s.getId() + "?token=" + s.getMarksheetToken();

                        sheetWriter.write("<row r=\"" + rowNum + "\">");
                        writeNumberCell(sheetWriter, "A" + rowNum, 4, String.valueOf(totalRows));
                        writeTextCell(sheetWriter, "B" + rowNum, 2, s.getSubmissionCode(), true);
                        writeTextCell(sheetWriter, "C" + rowNum, 2, s.getStudentSurname(), true);
                        writeTextCell(sheetWriter, "D" + rowNum, 2, s.getStudentName(), true);
                        writeTextCell(sheetWriter, "E" + rowNum, 2, s.getFatherName(), true);
                        writeTextCell(sheetWriter, "F" + rowNum, 2, s.getFatherMobile(), true);
                        writeTextCell(sheetWriter, "G" + rowNum, 2, s.getAddress(), true);
                        writeTextCell(sheetWriter, "H" + rowNum, 2,
                                s.getStudentType() == StudentType.SCHOOL ? "શાળા" : "કોલેજ", false);

                        if (s.getStudentType() == StudentType.SCHOOL) {
                            writeTextCell(sheetWriter, "I" + rowNum, 2,
                                    s.getSchoolStandard() != null ? "ધોરણ " + s.getSchoolStandard() : "-", false);
                            writeOptionalDecimalCell(sheetWriter, "J" + rowNum, s.getSchoolPercentage());
                            writeOptionalDecimalCell(sheetWriter, "K" + rowNum, s.getSchoolPercentile());
                            writeTextCell(sheetWriter, "L" + rowNum, 2, "-", false);
                            writeTextCell(sheetWriter, "M" + rowNum, 2, "-", false);
                            writeTextCell(sheetWriter, "N" + rowNum, 2, "-", false);
                        } else {
                            writeTextCell(sheetWriter, "I" + rowNum, 2, "-", false);
                            writeTextCell(sheetWriter, "J" + rowNum, 2, "-", false);
                            writeTextCell(sheetWriter, "K" + rowNum, 2, "-", false);
                            writeTextCell(sheetWriter, "L" + rowNum, 2, s.resolveDisplayDegree(), true);
                            writeTextCell(sheetWriter, "M" + rowNum, 2, s.resolveDisplayCourse(), true);
                            writeOptionalDecimalCell(sheetWriter, "N" + rowNum, s.getCollegeCgpa());
                        }

                        String gradeVal = s.getGrade() != null && !s.getGrade().isBlank() ? s.getGrade().trim() : "-";
                        writeTextCell(sheetWriter, "O" + rowNum, 2, gradeVal, !"-".equals(gradeVal));
                        writeTextCell(sheetWriter, "P" + rowNum, 2, s.resolveDisplayResultYear(), false);
                        writeTextCell(sheetWriter, "Q" + rowNum, 3, "માર્કશીટ જુઓ / ડાઉનલોડ કરો", false);
                        writeTextCell(sheetWriter, "R" + rowNum, 2, DATE_FMT.format(s.getCreatedAt()), false);
                        sheetWriter.write("</row>");

                        String escapedUrl = xmlEscape(marksheetUrl);
                        linksWriter.write("<hyperlink ref=\"Q" + rowNum + "\" r:id=\"" + rId
                                + "\" tooltip=\"આ વિદ્યાર્થીની માર્કશીટ જોવા અને ડાઉનલોડ કરવા ક્લિક કરો\"/>");
                        relsWriter.write("<Relationship Id=\"" + rId + "\" "
                                + "Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink\" "
                                + "Target=\"" + escapedUrl + "\" TargetMode=\"External\"/>");
                    }
                    entityManager.clear();
                    if (!batch.hasNext()) {
                        break;
                    }
                    pageIdx++;
                }

                sheetWriter.write("</sheetData>");
                sheetWriter.write("<autoFilter ref=\"A1:R" + (totalRows + 1) + "\"/>");
                relsWriter.write("</Relationships>");
            }

            // Package into standard OOXML zip
            try (ZipOutputStream zos = new ZipOutputStream(new BufferedOutputStream(outputStream, 32768))) {
                zos.setLevel(6);

                writeStaticEntry(zos, "[Content_Types].xml", contentTypesXml(linkIndex > 0));
                writeStaticEntry(zos, "_rels/.rels", rootRelsXml());
                writeStaticEntry(zos, "xl/workbook.xml", workbookXml());
                writeStaticEntry(zos, "xl/_rels/workbook.xml.rels", workbookRelsXml());
                writeStaticEntry(zos, "xl/styles.xml", stylesXml());

                if (linkIndex > 0) {
                    zos.putNextEntry(new ZipEntry("xl/worksheets/_rels/sheet1.xml.rels"));
                    copyFileToStream(relsTemp, zos);
                    zos.closeEntry();
                }

                zos.putNextEntry(new ZipEntry("xl/worksheets/sheet1.xml"));
                copyFileToStream(sheetBodyTemp, zos);
                if (linkIndex > 0) {
                    zos.write("<hyperlinks>".getBytes(StandardCharsets.UTF_8));
                    copyFileToStream(linksTemp, zos);
                    zos.write("</hyperlinks>".getBytes(StandardCharsets.UTF_8));
                }
                zos.write("</worksheet>".getBytes(StandardCharsets.UTF_8));
                zos.closeEntry();
            }
        } finally {
            Files.deleteIfExists(sheetBodyTemp);
            Files.deleteIfExists(linksTemp);
            Files.deleteIfExists(relsTemp);
        }
    }

    private void writeOptionalDecimalCell(BufferedWriter w, String ref, BigDecimal val) throws IOException {
        if (val == null) {
            writeTextCell(w, ref, 2, "-", false);
        } else {
            writeNumberCell(w, ref, 4, val.toPlainString());
        }
    }

    private void writeNumberCell(BufferedWriter w, String ref, int styleIdx, String numericVal) throws IOException {
        w.write("<c r=\"" + ref + "\" s=\"" + styleIdx + "\"><v>" + numericVal + "</v></c>");
    }

    private void writeTextCell(BufferedWriter w, String ref, int styleIdx, String value, boolean guardFormula)
            throws IOException {
        String safe = sanitizeText(value, guardFormula);
        w.write("<c r=\"" + ref + "\" s=\"" + styleIdx + "\" t=\"inlineStr\"><is><t xml:space=\"preserve\">"
                + xmlEscape(safe) + "</t></is></c>");
    }

    private static String sanitizeText(String raw, boolean guardFormula) {
        if (raw == null || raw.isEmpty()) {
            return "";
        }
        StringBuilder sb = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char ch = raw.charAt(i);
            if (ch == '\t' || ch == '\n' || ch == '\r' || ch >= 0x20) {
                sb.append(ch);
            }
        }
        String cleaned = sb.toString();
        if (guardFormula && !cleaned.isEmpty()) {
            char first = cleaned.charAt(0);
            if (first == '=' || first == '+' || first == '-' || first == '@' || first == '\t' || first == '\r') {
                return "'" + cleaned;
            }
        }
        return cleaned;
    }

    private static String xmlEscape(String s) {
        StringBuilder out = new StringBuilder(s.length() + 16);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '&' -> out.append("&amp;");
                case '<' -> out.append("&lt;");
                case '>' -> out.append("&gt;");
                case '"' -> out.append("&quot;");
                case '\'' -> out.append("&apos;");
                default -> out.append(c);
            }
        }
        return out.toString();
    }

    private static String colRef(int indexZeroBased) {
        return String.valueOf((char) ('A' + indexZeroBased));
    }

    private static void writeStaticEntry(ZipOutputStream zos, String name, String xml) throws IOException {
        zos.putNextEntry(new ZipEntry(name));
        zos.write(xml.getBytes(StandardCharsets.UTF_8));
        zos.closeEntry();
    }

    private static void copyFileToStream(Path file, OutputStream out) throws IOException {
        byte[] buf = new byte[32768];
        try (InputStream in = Files.newInputStream(file)) {
            int read;
            while ((read = in.read(buf)) != -1) {
                out.write(buf, 0, read);
            }
        }
    }

    private static String contentTypesXml(boolean hasSheetRels) {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Types xmlns=\"http://schemas.openxmlformats.org/package/2006/content-types\">"
                + "<Default Extension=\"rels\" ContentType=\"application/vnd.openxmlformats-package.relationships+xml\"/>"
                + "<Default Extension=\"xml\" ContentType=\"application/xml\"/>"
                + "<Override PartName=\"/xl/workbook.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml\"/>"
                + "<Override PartName=\"/xl/worksheets/sheet1.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml\"/>"
                + "<Override PartName=\"/xl/styles.xml\" ContentType=\"application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml\"/>"
                + "</Types>";
    }

    private static String rootRelsXml() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument\" Target=\"xl/workbook.xml\"/>"
                + "</Relationships>";
    }

    private static String workbookXml() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<workbook xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\" "
                + "xmlns:r=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships\">"
                + "<sheets><sheet name=\"વિદ્યાર્થીઓની યાદી\" sheetId=\"1\" r:id=\"rId1\"/></sheets>"
                + "</workbook>";
    }

    private static String workbookRelsXml() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<Relationships xmlns=\"http://schemas.openxmlformats.org/package/2006/relationships\">"
                + "<Relationship Id=\"rId1\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet\" Target=\"worksheets/sheet1.xml\"/>"
                + "<Relationship Id=\"rId2\" Type=\"http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles\" Target=\"styles.xml\"/>"
                + "</Relationships>";
    }

    private static String stylesXml() {
        return "<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>"
                + "<styleSheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">"
                + "<fonts count=\"3\">"
                + "<font><sz val=\"11\"/><name val=\"Calibri\"/></font>"
                + "<font><b/><sz val=\"11\"/><color rgb=\"FFFFFFFF\"/><name val=\"Calibri\"/></font>"
                + "<font><u/><sz val=\"11\"/><color rgb=\"FF0563C1\"/><name val=\"Calibri\"/></font>"
                + "</fonts>"
                + "<fills count=\"3\">"
                + "<fill><patternFill patternType=\"none\"/></fill>"
                + "<fill><patternFill patternType=\"gray125\"/></fill>"
                + "<fill><patternFill patternType=\"solid\"><fgColor rgb=\"FF1E3A8A\"/></patternFill></fill>"
                + "</fills>"
                + "<borders count=\"2\">"
                + "<border><left/><right/><top/><bottom/><diagonal/></border>"
                + "<border>"
                + "<left style=\"thin\"><color rgb=\"FFCBD5E1\"/></left>"
                + "<right style=\"thin\"><color rgb=\"FFCBD5E1\"/></right>"
                + "<top style=\"thin\"><color rgb=\"FFCBD5E1\"/></top>"
                + "<bottom style=\"thin\"><color rgb=\"FFCBD5E1\"/></bottom>"
                + "<diagonal/>"
                + "</border>"
                + "</borders>"
                + "<cellStyleXfs count=\"1\"><xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\"/></cellStyleXfs>"
                + "<cellXfs count=\"5\">"
                + "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"0\" xfId=\"0\"/>"
                + "<xf numFmtId=\"0\" fontId=\"1\" fillId=\"2\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyFill=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment horizontal=\"center\" vertical=\"center\" wrapText=\"1\"/></xf>"
                + "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\"/></xf>"
                + "<xf numFmtId=\"0\" fontId=\"2\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyFont=\"1\" applyBorder=\"1\" applyAlignment=\"1\"><alignment vertical=\"center\"/></xf>"
                + "<xf numFmtId=\"0\" fontId=\"0\" fillId=\"0\" borderId=\"1\" xfId=\"0\" applyBorder=\"1\" applyAlignment=\"1\"><alignment horizontal=\"right\" vertical=\"center\"/></xf>"
                + "</cellXfs>"
                + "</styleSheet>";
    }
}
