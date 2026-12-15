package com.example.mnnit_fc.admin.dto;

// One approved member as the super admin sees them on the "Admins" page
public record MemberDTO(
        String registrationNumber,
        String name,
        String email,
        String role,          // ROLE_ADMIN or ROLE_PLAYER
        boolean superAdmin,   // the super admin can't be changed by anyone
        String academicBranch,
        Integer graduationYear
) {
}
