package com.sathwara_samaj.enam_vitran.storage;

import com.sathwara_samaj.enam_vitran.model.StorageType;
import java.io.IOException;
import java.io.InputStream;

public interface MarksheetStorageService {

    StorageType store(String key, byte[] bytes, String contentType) throws IOException;

    InputStream loadStream(StorageType storageType, String key) throws IOException;

    void delete(StorageType storageType, String key) throws IOException;
}
