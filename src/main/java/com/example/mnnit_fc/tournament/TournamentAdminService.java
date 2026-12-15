package com.example.mnnit_fc.tournament;

import com.example.mnnit_fc.core.exception.NotFoundException;
import com.example.mnnit_fc.match.repo.MatchRepository;
import com.example.mnnit_fc.match.repo.MatchStatRepository;
import com.example.mnnit_fc.player.entity.PlayerProfile;
import com.example.mnnit_fc.player.repo.PlayerProfileRepository;
import com.example.mnnit_fc.team.entity.Team;
import com.example.mnnit_fc.team.entity.TeamRoster;
import com.example.mnnit_fc.team.repo.TeamRepository;
import com.example.mnnit_fc.team.repo.TeamRosterRepository;
import com.example.mnnit_fc.tournament.dto.AdminRequests.*;
import com.example.mnnit_fc.tournament.entity.Tournament;
import com.example.mnnit_fc.tournament.entity.TournamentAward;
import com.example.mnnit_fc.tournament.entity.TournamentGroup;
import com.example.mnnit_fc.tournament.repo.TournamentAwardRepository;
import com.example.mnnit_fc.tournament.repo.TournamentGroupRepository;
import com.example.mnnit_fc.tournament.repo.TournamentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;

/** Admin writes for tournaments, groups, teams, rosters and awards. Each method returns the tournament id. */
@Service
@RequiredArgsConstructor
@Transactional
public class TournamentAdminService {

    private final TournamentRepository tournamentRepository;
    private final TournamentGroupRepository groupRepository;
    private final TournamentAwardRepository awardRepository;
    private final TeamRepository teamRepository;
    private final TeamRosterRepository rosterRepository;
    private final MatchRepository matchRepository;
    private final PlayerProfileRepository profileRepository;
    private final MatchStatRepository statRepository;

    //Tournament

    public Long createTournament(TournamentRequest req) {
        Tournament t = new Tournament();
        apply(t, req);
        return tournamentRepository.save(t).getTournamentId();
    }

    public Long updateTournament(Long id, TournamentRequest req) {
        Tournament t = tournament(id);
        apply(t, req);
        return id;
    }

    // Delete a tournament and everything in it; one transaction, so it all goes or nothing does
    public String deleteTournament(Long id) {
        Tournament t = tournament(id);
        String name = t.getName();

        // Children first, so no foreign key points at something already gone
        statRepository.deleteAll(statRepository.findByMatch_Tournament_TournamentId(id));
        matchRepository.deleteAll(matchRepository.findByTournament_TournamentIdOrderByMatchDateAsc(id));
        awardRepository.deleteAll(awardRepository.findByTournament_TournamentId(id));
        rosterRepository.deleteAll(rosterRepository.findByTeam_Tournament_TournamentId(id));
        matchRepository.flush();

        // Champion points at a team, and groups link to teams: unhook both before teams are removed
        t.setChampion(null);
        for (TournamentGroup g : groupRepository.findByTournament_TournamentIdOrderByGroupNameAsc(id)) {
            if (g.getTeams() != null) g.getTeams().clear();
        }
        tournamentRepository.flush();

        // Teams and groups are deleted along with the tournament (cascade on Tournament)
        tournamentRepository.delete(t);
        return name;
    }

    private void apply(Tournament t, TournamentRequest req) {
        if (req.startDate() != null && req.endDate() != null && req.endDate().isBefore(req.startDate())) {
            throw new RuntimeException("End date can't be before the start date");
        }
        t.setName(req.name().trim());
        t.setStatus(req.status());
        t.setStartDate(req.startDate());
        t.setEndDate(req.endDate());
        if (req.championTeamId() == null) {
            t.setChampion(null);
        } else {
            Team champion = team(req.championTeamId());
            if (t.getTournamentId() == null || !champion.getTournament().getTournamentId().equals(t.getTournamentId())) {
                throw new RuntimeException("The champion must be a team in this tournament");
            }
            t.setChampion(champion);
        }
    }

    //Groups

    public Long createGroup(Long tournamentId, GroupRequest req) {
        TournamentGroup g = new TournamentGroup();
        g.setTournament(tournament(tournamentId));
        g.setGroupName(req.name().trim());
        g.setTeams(new ArrayList<>());
        groupRepository.save(g);
        return tournamentId;
    }

    public Long deleteGroup(Long groupId) {
        TournamentGroup g = group(groupId);
        Long tournamentId = g.getTournament().getTournamentId();
        boolean hasMatches = matchRepository.findByTournament_TournamentIdOrderByMatchDateAsc(tournamentId).stream()
                .anyMatch(m -> m.getGroup() != null && m.getGroup().getGroupId().equals(groupId));
        if (hasMatches) {
            throw new RuntimeException("This group has fixtures. Delete or move them first.");
        }
        groupRepository.delete(g);
        return tournamentId;
    }

    //Teams

    public Long createTeam(Long tournamentId, TeamRequest req) {
        Tournament t = tournament(tournamentId);
        Team team = new Team();
        team.setTournament(t);
        team.setTeamName(req.name().trim());
        teamRepository.save(team);
        if (req.groupId() != null) {
            moveToGroup(team, req.groupId());
        }
        return tournamentId;
    }

    public Long setTeamGroup(Long teamId, TeamGroupRequest req) {
        Team team = team(teamId);
        moveToGroup(team, req.groupId());
        return team.getTournament().getTournamentId();
    }

    private void moveToGroup(Team team, Long groupId) {
        Long tournamentId = team.getTournament().getTournamentId();
        // A team belongs to at most one group: take it out of the others first
        for (TournamentGroup g : groupRepository.findByTournament_TournamentIdOrderByGroupNameAsc(tournamentId)) {
            if (g.getTeams() != null) {
                g.getTeams().removeIf(t -> t.getTeamId().equals(team.getTeamId()));
            }
        }
        if (groupId != null) {
            TournamentGroup target = group(groupId);
            if (!target.getTournament().getTournamentId().equals(tournamentId)) {
                throw new RuntimeException("That group belongs to a different tournament");
            }
            if (target.getTeams() == null) target.setTeams(new ArrayList<>());
            target.getTeams().add(team);
        }
    }

    public Long deleteTeam(Long teamId) {
        Team team = team(teamId);
        Long tournamentId = team.getTournament().getTournamentId();
        if (matchRepository.existsByTeam(teamId)) {
            throw new RuntimeException("This team has fixtures. Delete those first.");
        }
        Tournament t = team.getTournament();
        if (t.getChampion() != null && t.getChampion().getTeamId().equals(teamId)) {
            t.setChampion(null);
        }
        moveToGroup(team, null);
        rosterRepository.deleteAll(rosterRepository.findByTeam_TeamId(teamId));
        teamRepository.delete(team);
        return tournamentId;
    }

    //Rosters

    public Long addToRoster(Long teamId, RosterRequest req) {
        Team team = team(teamId);
        PlayerProfile player = profile(req.profileId());
        Long tournamentId = team.getTournament().getTournamentId();
        if (rosterRepository.existsByTeam_Tournament_TournamentIdAndPlayer_ProfileId(tournamentId, player.getProfileId())) {
            throw new RuntimeException(player.getPlayerName() + " is already on a team in this tournament");
        }
        TeamRoster entry = new TeamRoster();
        entry.setTeam(team);
        entry.setPlayer(player);
        rosterRepository.save(entry);
        return tournamentId;
    }

    public Long removeFromRoster(Long teamId, Long profileId) {
        TeamRoster entry = rosterRepository.findByTeam_TeamIdAndPlayer_ProfileId(teamId, profileId)
                .orElseThrow(() -> new NotFoundException("That player isn't on this team"));
        Long tournamentId = entry.getTeam().getTournament().getTournamentId();
        rosterRepository.delete(entry);
        return tournamentId;
    }

    //Awards

    public Long addAward(Long tournamentId, AwardRequest req) {
        TournamentAward award = new TournamentAward();
        award.setTournament(tournament(tournamentId));
        award.setPlayer(profile(req.profileId()));
        award.setAwardName(req.awardName().trim());
        awardRepository.save(award);
        return tournamentId;
    }

    public Long deleteAward(Long awardId) {
        TournamentAward award = awardRepository.findById(awardId)
                .orElseThrow(() -> new NotFoundException("Award not found: " + awardId));
        Long tournamentId = award.getTournament().getTournamentId();
        awardRepository.delete(award);
        return tournamentId;
    }

    //Lookups

    private Tournament tournament(Long id) {
        return tournamentRepository.findById(id).orElseThrow(() -> new NotFoundException("Tournament not found: " + id));
    }

    private TournamentGroup group(Long id) {
        return groupRepository.findById(id).orElseThrow(() -> new NotFoundException("Group not found: " + id));
    }

    private Team team(Long id) {
        return teamRepository.findById(id).orElseThrow(() -> new NotFoundException("Team not found: " + id));
    }

    private PlayerProfile profile(Long id) {
        return profileRepository.findById(id).orElseThrow(() -> new NotFoundException("Player not found: " + id));
    }
}
