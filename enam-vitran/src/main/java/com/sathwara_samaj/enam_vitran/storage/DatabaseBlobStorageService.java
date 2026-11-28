package com.sathwara_samaj.enam_vitran.storage;

import com.sathwara_samaj.enam_vitran.model.MarksheetBlob;
import com.sathwara_samaj.enam_vitran.repository.MarksheetBlobRepository;
import java.io.ByteArrayInputStream;
import java.io.FileNotFoundException;
import java.io.IOException;
import java.io.InputStream;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class DatabaseBlobStorageService {

    private final MarksheetBlobRepository blobRepository;

    public void store(String key, byte[] bytes, String contentType) {
        MarksheetBlob blob = new MarksheetBlob();
        blob.setStorageKey(key);
        blob.setContentType(contentType);
        blob.setData(bytes);
        blobRepository.save(blob);
    }

    public InputStream loadStream(String key) throws IOException {
        MarksheetBlob blob = blobRepository.findByStorageKey(key)
                .orElseThrow(() -> new FileNotFoundException("માર્કશીટ ફાઈલ મળી નથી: " + key));
        return new ByteArrayInputStream(blob.getData());
    }
}
