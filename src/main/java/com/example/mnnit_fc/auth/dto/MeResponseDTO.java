package com.example.mnnit_fc.auth.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@AllArgsConstructor
@NoArgsConstructor
public class MeResponseDTO {
    private String registrationNumber;
    private String name;
    private String email;
    private String role;
    private Long profileId; // the player profile behind this account, for linking to the public player page
    private boolean superAdmin; // true for the super admin, who can make or remove other admins
}
