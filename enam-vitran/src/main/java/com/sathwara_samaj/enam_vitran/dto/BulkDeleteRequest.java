package com.sathwara_samaj.enam_vitran.dto;

import java.util.List;

public record BulkDeleteRequest(List<Long> ids) {
}
