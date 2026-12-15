package com.example.mnnit_fc.player;

import com.example.mnnit_fc.auth.dto.MeResponseDTO;
import com.example.mnnit_fc.player.entity.PlayerProfile;
import com.example.mnnit_fc.player.entity.User;
import com.example.mnnit_fc.player.repo.PlayerProfileRepository;
import com.example.mnnit_fc.player.repo.UserRepository;
import com.example.mnnit_fc.core.security.CustomUserDetails;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class UserService {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final PlayerProfileRepository playerProfileRepository;

    public User getUserById(String id){
        return userRepository.findById(id).orElseThrow(
                ()-> new RuntimeException("User not found by registration number : " + id)
        );
    }

    public User getUserByEmail(String email){
        return userRepository.findByEmail(email).orElseThrow(
                ()-> new RuntimeException("User not found by email : " + email)
        );
    }

    public User getCurrentUser() {
        Authentication authentication = SecurityContextHolder
                .getContext()
                .getAuthentication();

        //"Make sure the user is logged in,
        // and if their security profile is a CustomUserDetails object,
        // grab it, cast it,
        // and hand it to me in a variable called userDetails."
        if (authentication != null && authentication.getPrincipal() instanceof CustomUserDetails userDetails) {
            return userDetails.getUser();
        }

        throw new RuntimeException("User Not Authenticated");
    }

    public User getUserByEmailOrRegistrationNumber(String emailOrRegistrationNumber){
        return userRepository.findByEmailOrUserId(emailOrRegistrationNumber).orElseThrow(
               ()-> new RuntimeException("User not found by the given credentials : " + emailOrRegistrationNumber)
        );
    }

    public String getCurrentUserId() {
        return getCurrentUser().getUserId();
    }

    public MeResponseDTO getMe() {
        User user = getCurrentUser();
        return new MeResponseDTO(
                user.getUserId(),
                user.getName(),
                user.getEmail(),
                user.getRole().name(),
                // Profiles share the registration number; look it up rather than touching the lazy relation
                playerProfileRepository.findByRegistrationNumber(user.getUserId())
                        .map(PlayerProfile::getProfileId)
                        .orElse(null),
                user.isSuperAdmin()
        );
    }
}
