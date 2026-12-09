package org.delcom.naomispringboothabittracker.domain.port;

public interface FileStoragePort {
    String storeImage(String folder, String originalFilename, byte[] bytes);
}
