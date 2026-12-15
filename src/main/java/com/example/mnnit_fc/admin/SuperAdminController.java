package com.example.mnnit_fc.admin;

import com.example.mnnit_fc.admin.dto.MemberDTO;
import com.example.mnnit_fc.admin.dto.RoleChangeRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;

// Super admin only (enforced in SpringSecurity): manage who is an admin
@RestController
@RequestMapping("/api/super-admin")
@RequiredArgsConstructor
public class SuperAdminController {

    private final SuperAdminService superAdminService;

    // List approved members with their roles
    @GetMapping("/members")
    public List<MemberDTO> members() {
        return superAdminService.members();
    }

    // Make a member an admin (ROLE_ADMIN) or a player again (ROLE_PLAYER)
    @PutMapping("/members/{registrationNumber}/role")
    public MemberDTO changeRole(@PathVariable String registrationNumber, @Valid @RequestBody RoleChangeRequest request) {
        return superAdminService.changeRole(registrationNumber, request.role());
    }
}
