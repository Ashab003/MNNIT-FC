package com.example.mnnit_fc.admin;

import com.example.mnnit_fc.admin.dto.MemberDTO;
import com.example.mnnit_fc.core.enums.Role;
import com.example.mnnit_fc.core.exception.NotFoundException;
import com.example.mnnit_fc.player.entity.User;
import com.example.mnnit_fc.player.repo.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;

// What only the super admin can do: make players admins and turn admins back into players
@Service
@RequiredArgsConstructor
@Slf4j
public class SuperAdminService {

    private final UserRepository userRepository;

    //approved members: super admin first, then admins, then players, each by name
    @Transactional(readOnly = true)
    public List<MemberDTO> members() {
        return userRepository.findByIsApprovedTrue().stream()
                .sorted(Comparator.comparing((User u) -> !u.isSuperAdmin())
                        .thenComparing(u -> u.getRole() != Role.ROLE_ADMIN)
                        .thenComparing(User::getName, String.CASE_INSENSITIVE_ORDER))
                .map(SuperAdminService::toDto)
                .toList();
    }

    //change one member's role, takes effect on their next request
    @Transactional
    public MemberDTO changeRole(String registrationNumber, Role role) {
        User user = userRepository.findByUserId(registrationNumber)
                .orElseThrow(() -> new NotFoundException("No member with registration number " + registrationNumber));

        //super admin is protected, which also stops the super admin demoting themselves
        if (user.isSuperAdmin()) {
            throw new RuntimeException("The super admin's role can't be changed");
        }
        //only approved members can be admins
        if (!Boolean.TRUE.equals(user.getIsApproved())) {
            throw new RuntimeException("Approve " + user.getName() + " before changing their role");
        }

        if (user.getRole() != role) {
            user.setRole(role);
            userRepository.save(user);
            log.info("Role of {} ({}) changed to {}", user.getName(), registrationNumber, role);
        }
        return toDto(user);
    }

    private static MemberDTO toDto(User u) {
        return new MemberDTO(
                u.getUserId(),
                u.getName(),
                u.getEmail(),
                u.getRole().name(),
                u.isSuperAdmin(),
                u.getAcademicBranch() == null ? null : u.getAcademicBranch().name(),
                u.getGraduationYear()
        );
    }
}
