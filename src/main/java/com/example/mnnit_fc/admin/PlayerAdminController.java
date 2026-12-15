package com.example.mnnit_fc.admin;

import com.example.mnnit_fc.core.exception.NotFoundException;
import com.example.mnnit_fc.player.entity.PlayerProfile;
import com.example.mnnit_fc.player.repo.PlayerProfileRepository;
import com.example.mnnit_fc.tournament.dto.AdminRequests.AdminPlayer;
import com.example.mnnit_fc.tournament.dto.AdminRequests.CreateProfileRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.List;

//admin list of every player profile, and creating profiles for people without a login (alumni, guests)/
@RestController
@RequestMapping("/api/admin/players")
@RequiredArgsConstructor
public class PlayerAdminController {

    private final PlayerProfileRepository profileRepository;

    @GetMapping
    @Transactional(readOnly = true)
    public List<AdminPlayer> all() {
        return profileRepository.findAll().stream()
                .map(PlayerAdminController::toAdmin)
                .sorted(Comparator.comparing(AdminPlayer::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    @PostMapping
    @Transactional
    public AdminPlayer create(@Valid @RequestBody CreateProfileRequest req) {
        String regNo = req.registrationNumber().trim();
        if (profileRepository.findByRegistrationNumber(regNo).isPresent()) {
            throw new RuntimeException("A player with registration number " + regNo + " already exists");
        }
        PlayerProfile p = new PlayerProfile();
        p.setRegistrationNumber(regNo);
        p.setPlayerName(req.playerName().trim());
        p.setPosition(req.position());
        p.setPreferredFoot(req.preferredFoot());
        p.setJerseyNumber(req.jerseyNumber());
        p.setSquadStatus(req.squadStatus());
        return toAdmin(profileRepository.save(p));
    }

    @GetMapping("/{id}")
    @Transactional(readOnly = true)
    public AdminPlayer one(@PathVariable Long id) {
        return profileRepository.findById(id).map(PlayerAdminController::toAdmin)
                .orElseThrow(() -> new NotFoundException("Player not found: " + id));
    }

    private static AdminPlayer toAdmin(PlayerProfile p) {
        return new AdminPlayer(
                p.getProfileId(),
                p.getRegistrationNumber(),
                p.getPlayerName(),
                p.getPosition() == null ? null : p.getPosition().name(),
                p.getJerseyNumber(),
                p.getSquadStatus() == null ? null : p.getSquadStatus().name(),
                p.getUser() != null,
                p.getUser() == null || Boolean.TRUE.equals(p.getUser().getIsApproved())
        );
    }
}
