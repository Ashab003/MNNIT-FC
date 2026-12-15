package com.example.mnnit_fc.match;

import com.example.mnnit_fc.core.enums.MatchStatus;
import com.example.mnnit_fc.core.exception.NotFoundException;
import com.example.mnnit_fc.match.entity.Match;
import com.example.mnnit_fc.match.entity.MatchStat;
import com.example.mnnit_fc.match.repo.MatchRepository;
import com.example.mnnit_fc.match.repo.MatchStatRepository;
import com.example.mnnit_fc.player.repo.PlayerProfileRepository;
import com.example.mnnit_fc.team.entity.Team;
import com.example.mnnit_fc.team.entity.TeamRoster;
import com.example.mnnit_fc.team.repo.TeamRepository;
import com.example.mnnit_fc.team.repo.TeamRosterRepository;
import com.example.mnnit_fc.tournament.dto.AdminRequests.MatchRequest;
import com.example.mnnit_fc.tournament.dto.AdminRequests.MatchResultRequest;
import com.example.mnnit_fc.tournament.dto.AdminRequests.PlayerStatRequest;
import com.example.mnnit_fc.tournament.entity.Tournament;
import com.example.mnnit_fc.tournament.entity.TournamentGroup;
import com.example.mnnit_fc.tournament.repo.TournamentGroupRepository;
import com.example.mnnit_fc.tournament.repo.TournamentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** Admin writes for fixtures and results. Each method returns the tournament id. */
@Service
@RequiredArgsConstructor
@Transactional
public class MatchAdminService {

    private final MatchRepository matchRepository;
    private final MatchStatRepository statRepository;
    private final TournamentRepository tournamentRepository;
    private final TournamentGroupRepository groupRepository;
    private final TeamRepository teamRepository;
    private final TeamRosterRepository rosterRepository;
    private final PlayerProfileRepository profileRepository;

    public Long createMatch(Long tournamentId, MatchRequest req) {
        Tournament t = tournamentRepository.findById(tournamentId)
                .orElseThrow(() -> new NotFoundException("Tournament not found: " + tournamentId));
        Match m = new Match();
        m.setTournament(t);
        m.setStatus(MatchStatus.SCHEDULED);
        applyFixture(m, req);
        matchRepository.save(m);
        return tournamentId;
    }

    public Long updateMatch(Long matchId, MatchRequest req) {
        Match m = match(matchId);
        applyFixture(m, req);
        return m.getTournament().getTournamentId();
    }

    private void applyFixture(Match m, MatchRequest req) {
        Long tournamentId = m.getTournament().getTournamentId();
        if (req.homeTeamId().equals(req.awayTeamId())) {
            throw new RuntimeException("A team can't play itself");
        }
        Team home = teamIn(tournamentId, req.homeTeamId());
        Team away = teamIn(tournamentId, req.awayTeamId());
        m.setHomeTeam(home);
        m.setAwayTeam(away);
        m.setMatchDate(req.matchDate());
        m.setMatchStage(req.stage());

        if ("GROUP_STAGE".equals(req.stage())) {
            if (req.groupId() == null) {
                throw new RuntimeException("Pick the group for a group-stage match");
            }
            TournamentGroup g = groupRepository.findById(req.groupId())
                    .orElseThrow(() -> new NotFoundException("Group not found: " + req.groupId()));
            if (!g.getTournament().getTournamentId().equals(tournamentId)) {
                throw new RuntimeException("That group belongs to a different tournament");
            }
            List<Long> groupTeams = g.getTeams() == null ? List.of() : g.getTeams().stream().map(Team::getTeamId).toList();
            if (!groupTeams.contains(home.getTeamId()) || !groupTeams.contains(away.getTeamId())) {
                throw new RuntimeException("Both teams must be in " + g.getGroupName() + " for a group-stage match");
            }
            m.setGroup(g);
            m.setKnockoutRound(null);
        } else {
            m.setGroup(null);
            m.setKnockoutRound(req.knockoutRound() == null || req.knockoutRound().isBlank() ? null : req.knockoutRound().trim());
        }
    }

    /** Saves the score and replaces the match's player stat lines. */
    public Long saveResult(Long matchId, MatchResultRequest req) {
        Match m = match(matchId);

        if (req.status() != MatchStatus.SCHEDULED && (req.homeScore() == null || req.awayScore() == null)) {
            throw new RuntimeException("Enter both scores for a live or completed match");
        }
        m.setStatus(req.status());
        m.setHomeScore(req.status() == MatchStatus.SCHEDULED ? null : req.homeScore());
        m.setAwayScore(req.status() == MatchStatus.SCHEDULED ? null : req.awayScore());

        List<PlayerStatRequest> lines = req.stats() == null ? List.of() : req.stats();

        // Only players on either team's roster can have a stat line, once each
        Map<Long, String> eligible = Stream.concat(
                        rosterRepository.findByTeam_TeamId(m.getHomeTeam().getTeamId()).stream(),
                        rosterRepository.findByTeam_TeamId(m.getAwayTeam().getTeamId()).stream())
                .map(TeamRoster::getPlayer)
                .collect(Collectors.toMap(p -> p.getProfileId(), p -> p.getPlayerName(), (a, b) -> a));
        Set<Long> seen = new HashSet<>();
        for (PlayerStatRequest line : lines) {
            if (!eligible.containsKey(line.profileId())) {
                throw new RuntimeException("Player #" + line.profileId() + " isn't on either team's roster");
            }
            if (!seen.add(line.profileId())) {
                throw new RuntimeException(eligible.get(line.profileId()) + " appears twice in the stats");
            }
        }

        statRepository.deleteByMatch_MatchId(matchId);
        statRepository.flush();
        for (PlayerStatRequest line : lines) {
            MatchStat s = new MatchStat();
            s.setMatch(m);
            s.setPlayer(profileRepository.getReferenceById(line.profileId()));
            s.setGoals(line.goals());
            s.setAssists(line.assists());
            s.setYellowCards(line.yellowCards());
            s.setRedCards(line.redCards());
            s.setMinutesPlayed(line.minutesPlayed());
            statRepository.save(s);
        }
        return m.getTournament().getTournamentId();
    }

    /** Current stat lines for the result form. */
    @Transactional(readOnly = true)
    public List<PlayerStatRequest> stats(Long matchId) {
        match(matchId);
        return statRepository.findByMatch_MatchId(matchId).stream()
                .map(s -> new PlayerStatRequest(s.getPlayer().getProfileId(), s.getGoals(), s.getAssists(),
                        s.getYellowCards(), s.getRedCards(), s.getMinutesPlayed()))
                .toList();
    }

    public Long deleteMatch(Long matchId) {
        Match m = match(matchId);
        Long tournamentId = m.getTournament().getTournamentId();
        statRepository.deleteByMatch_MatchId(matchId);
        matchRepository.delete(m);
        return tournamentId;
    }

    private Match match(Long id) {
        return matchRepository.findById(id).orElseThrow(() -> new NotFoundException("Match not found: " + id));
    }

    private Team teamIn(Long tournamentId, Long teamId) {
        Team team = teamRepository.findById(teamId).orElseThrow(() -> new NotFoundException("Team not found: " + teamId));
        if (!team.getTournament().getTournamentId().equals(tournamentId)) {
            throw new RuntimeException(team.getTeamName() + " isn't in this tournament");
        }
        return team;
    }
}
