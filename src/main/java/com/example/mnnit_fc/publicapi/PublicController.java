package com.example.mnnit_fc.publicapi;

import com.example.mnnit_fc.publicapi.dto.PublicDtos.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** Read-only data for the public site. No login needed (see SpringSecurity). */
@RestController
@RequestMapping("/api/public")
@RequiredArgsConstructor
public class PublicController {

    private final PublicService publicService;

    @GetMapping("/home")
    public Home home() {
        return publicService.home();
    }

    @GetMapping("/tournaments")
    public List<TournamentSummary> tournaments() {
        return publicService.tournaments();
    }

    @GetMapping("/tournaments/{id}")
    public TournamentDetail tournament(@PathVariable Long id) {
        return publicService.tournament(id);
    }

    @GetMapping("/players")
    public List<PlayerCard> players() {
        return publicService.players();
    }

    @GetMapping("/players/{id}")
    public PlayerDetail player(@PathVariable Long id) {
        return publicService.player(id);
    }

    @GetMapping("/awards")
    public List<AwardView> awards() {
        return publicService.awards();
    }
}
