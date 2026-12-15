package com.example.mnnit_fc.tournament;

import com.example.mnnit_fc.match.MatchAdminService;
import com.example.mnnit_fc.publicapi.PublicService;
import com.example.mnnit_fc.publicapi.dto.PublicDtos.TournamentDetail;
import com.example.mnnit_fc.tournament.dto.AdminRequests.*;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin")
@RequiredArgsConstructor
public class TournamentAdminController {

    private final TournamentAdminService tournaments;
    private final MatchAdminService matches;
    private final PublicService publicService;

    private TournamentDetail detail(Long tournamentId) {
        return publicService.tournament(tournamentId);
    }

    // Tournament
    @PostMapping("/tournaments")
    public TournamentDetail createTournament(@Valid @RequestBody TournamentRequest req) {
        return detail(tournaments.createTournament(req));
    }

    @PutMapping("/tournaments/{id}")
    public TournamentDetail updateTournament(@PathVariable Long id, @Valid @RequestBody TournamentRequest req) {
        return detail(tournaments.updateTournament(id, req));
    }

    // Super admin only (see SpringSecurity): removes the tournament with its teams, fixtures, results and awards
    @DeleteMapping("/tournaments/{id}")
    public Map<String, String> deleteTournament(@PathVariable Long id) {
        String name = tournaments.deleteTournament(id);
        return Map.of("message", name + " was deleted");
    }

    // Groups
    @PostMapping("/tournaments/{id}/groups")
    public TournamentDetail createGroup(@PathVariable Long id, @Valid @RequestBody GroupRequest req) {
        return detail(tournaments.createGroup(id, req));
    }

    @DeleteMapping("/groups/{groupId}")
    public TournamentDetail deleteGroup(@PathVariable Long groupId) {
        return detail(tournaments.deleteGroup(groupId));
    }

    // Teams and rosters
    @PostMapping("/tournaments/{id}/teams")
    public TournamentDetail createTeam(@PathVariable Long id, @Valid @RequestBody TeamRequest req) {
        return detail(tournaments.createTeam(id, req));
    }

    @PutMapping("/teams/{teamId}/group")
    public TournamentDetail setTeamGroup(@PathVariable Long teamId, @RequestBody TeamGroupRequest req) {
        return detail(tournaments.setTeamGroup(teamId, req));
    }

    @DeleteMapping("/teams/{teamId}")
    public TournamentDetail deleteTeam(@PathVariable Long teamId) {
        return detail(tournaments.deleteTeam(teamId));
    }

    @PostMapping("/teams/{teamId}/players")
    public TournamentDetail addPlayer(@PathVariable Long teamId, @Valid @RequestBody RosterRequest req) {
        return detail(tournaments.addToRoster(teamId, req));
    }

    @DeleteMapping("/teams/{teamId}/players/{profileId}")
    public TournamentDetail removePlayer(@PathVariable Long teamId, @PathVariable Long profileId) {
        return detail(tournaments.removeFromRoster(teamId, profileId));
    }

    // Matches
    @PostMapping("/tournaments/{id}/matches")
    public TournamentDetail createMatch(@PathVariable Long id, @Valid @RequestBody MatchRequest req) {
        return detail(matches.createMatch(id, req));
    }

    @PutMapping("/matches/{matchId}")
    public TournamentDetail updateMatch(@PathVariable Long matchId, @Valid @RequestBody MatchRequest req) {
        return detail(matches.updateMatch(matchId, req));
    }

    @GetMapping("/matches/{matchId}/stats")
    public List<PlayerStatRequest> matchStats(@PathVariable Long matchId) {
        return matches.stats(matchId);
    }

    @PutMapping("/matches/{matchId}/result")
    public TournamentDetail saveResult(@PathVariable Long matchId, @Valid @RequestBody MatchResultRequest req) {
        return detail(matches.saveResult(matchId, req));
    }

    @DeleteMapping("/matches/{matchId}")
    public TournamentDetail deleteMatch(@PathVariable Long matchId) {
        return detail(matches.deleteMatch(matchId));
    }

    // Awards
    @PostMapping("/tournaments/{id}/awards")
    public TournamentDetail addAward(@PathVariable Long id, @Valid @RequestBody AwardRequest req) {
        return detail(tournaments.addAward(id, req));
    }

    @DeleteMapping("/awards/{awardId}")
    public TournamentDetail deleteAward(@PathVariable Long awardId) {
        return detail(tournaments.deleteAward(awardId));
    }
}
