package com.example.mnnit_fc.admin.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@AllArgsConstructor
@NoArgsConstructor
public class PendingRequestDTO {
    private String registrationNumber;
    private String name;
    private String email;
    private String phoneNumber;
    private String academicBranch;
    private Integer graduationYear;
    private String position;
    private String preferredFoot;
    private Integer jerseyNumber;
    private String squadStatus;
}
