package com.example.mnnit_fc.publicapi.dto;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Read-only views served on the public site (and reused by admin screens).
 * They never carry private details: no email, phone, date of birth or registration number.
 */
public final class PublicDtos {

    private PublicDtos() {
    }

    public record TeamRef(Long id, String name) {
    }

    public record PlayerRef(Long id, String name, String position, Integer jerseyNumber) {
    }

    public record TournamentSummary(
            Long id,
            String name,
            String status,
            LocalDateTime startDate,
            LocalDateTime endDate,
            long teamCount,
            long matchCount,
            long completedMatches,
            TeamRef champion
    ) {
    }

    public record MatchView(
            Long id,
            Long tournamentId,
            String tournamentName,
            TeamRef home,
            TeamRef away,
            Integer homeScore,
            Integer awayScore,
            String status,
            LocalDateTime matchDate,
            String stage,
            Long groupId,
            String groupName,
            String knockoutRound
    ) {
    }

    public record StandingRow(
            TeamRef team,
            int played,
            int won,
            int drawn,
            int lost,
            int goalsFor,
            int goalsAgainst,
            int goalDifference,
            int points
    ) {
    }

    public record GroupView(Long id, String name, List<StandingRow> standings) {
    }

    public record TeamView(Long id, String name, Long groupId, String groupName, List<PlayerRef> players) {
    }

    public record AwardView(Long id, String awardName, Long tournamentId, String tournamentName, PlayerRef player) {
    }

    public record ScorerView(PlayerRef player, String teamName, int appearances, int goals, int assists) {
    }

    public record TournamentDetail(
            TournamentSummary summary,
            List<GroupView> groups,
            List<TeamView> teams,
            List<MatchView> matches,
            List<AwardView> awards,
            List<ScorerView> topScorers
    ) {
    }

    public record PlayerCard(
            Long id,
            String name,
            String position,
            Integer jerseyNumber,
            String preferredFoot,
            String squadStatus,
            String academicBranch,
            Integer graduationYear,
            long appearances,
            long goals,
            long assists
    ) {
    }

    public record PlayerTournament(Long tournamentId, String tournamentName, String status, String teamName, boolean champion) {
    }

    public record PlayerDetail(
            PlayerCard player,
            int yellowCards,
            int redCards,
            List<AwardView> awards,
            List<PlayerTournament> tournaments
    ) {
    }

    public record ClubCounts(long players, long tournaments, long matchesPlayed, long goals) {
    }

    public record Home(
            ClubCounts counts,
            List<TournamentSummary> ongoing,
            List<TournamentSummary> upcoming,
            List<MatchView> upcomingMatches,
            List<MatchView> recentResults,
            List<TournamentSummary> champions,
            List<AwardView> recentAwards,
            List<PlayerCard> topScorers
    ) {
    }
}
