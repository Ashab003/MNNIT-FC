package com.example.mnnit_fc.publicapi;

import com.example.mnnit_fc.core.enums.MatchStatus;
import com.example.mnnit_fc.match.entity.Match;
import com.example.mnnit_fc.match.repo.MatchRepository;
import com.example.mnnit_fc.player.entity.PlayerProfile;
import com.example.mnnit_fc.publicapi.dto.PublicDtos.*;
import com.example.mnnit_fc.team.entity.Team;
import com.example.mnnit_fc.team.repo.TeamRepository;
import com.example.mnnit_fc.tournament.entity.Tournament;
import com.example.mnnit_fc.tournament.entity.TournamentAward;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

/** Turns entities into the public view records. Call inside a transaction (lazy relations). */
@Component
@RequiredArgsConstructor
public class ViewMapper {

    private final TeamRepository teamRepository;
    private final MatchRepository matchRepository;

    public TeamRef team(Team team) {
        return team == null ? null : new TeamRef(team.getTeamId(), team.getTeamName());
    }

    public PlayerRef player(PlayerProfile p) {
        return p == null ? null : new PlayerRef(p.getProfileId(), p.getPlayerName(), name(p.getPosition()), p.getJerseyNumber());
    }

    public TournamentSummary summary(Tournament t) {
        Long id = t.getTournamentId();
        return new TournamentSummary(
                id,
                t.getName(),
                t.getStatus(),
                t.getStartDate(),
                t.getEndDate(),
                teamRepository.countByTournament_TournamentId(id),
                matchRepository.countByTournament_TournamentId(id),
                matchRepository.countByTournament_TournamentIdAndStatus(id, MatchStatus.COMPLETED),
                team(t.getChampion())
        );
    }

    public MatchView match(Match m) {
        MatchStatus status = m.getStatus() == null ? MatchStatus.SCHEDULED : m.getStatus();
        return new MatchView(
                m.getMatchId(),
                m.getTournament().getTournamentId(),
                m.getTournament().getName(),
                team(m.getHomeTeam()),
                team(m.getAwayTeam()),
                m.getHomeScore(),
                m.getAwayScore(),
                status.name(),
                m.getMatchDate(),
                m.getMatchStage(),
                m.getGroup() == null ? null : m.getGroup().getGroupId(),
                m.getGroup() == null ? null : m.getGroup().getGroupName(),
                m.getKnockoutRound()
        );
    }

    public AwardView award(TournamentAward a) {
        return new AwardView(
                a.getAwardId(),
                a.getAwardName(),
                a.getTournament().getTournamentId(),
                a.getTournament().getName(),
                player(a.getPlayer())
        );
    }

    private static String name(Enum<?> e) {
        return e == null ? null : e.name();
    }
}
