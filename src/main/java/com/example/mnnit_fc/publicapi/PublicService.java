package com.example.mnnit_fc.publicapi;

import com.example.mnnit_fc.core.enums.MatchStatus;
import com.example.mnnit_fc.core.exception.NotFoundException;
import com.example.mnnit_fc.match.entity.Match;
import com.example.mnnit_fc.match.entity.MatchStat;
import com.example.mnnit_fc.match.repo.MatchRepository;
import com.example.mnnit_fc.match.repo.MatchStatRepository;
import com.example.mnnit_fc.player.entity.PlayerProfile;
import com.example.mnnit_fc.player.entity.User;
import com.example.mnnit_fc.player.repo.PlayerProfileRepository;
import com.example.mnnit_fc.publicapi.dto.PublicDtos.*;
import com.example.mnnit_fc.team.entity.Team;
import com.example.mnnit_fc.team.entity.TeamRoster;
import com.example.mnnit_fc.team.repo.TeamRepository;
import com.example.mnnit_fc.team.repo.TeamRosterRepository;
import com.example.mnnit_fc.tournament.entity.Tournament;
import com.example.mnnit_fc.tournament.entity.TournamentAward;
import com.example.mnnit_fc.tournament.entity.TournamentGroup;
import com.example.mnnit_fc.tournament.repo.TournamentAwardRepository;
import com.example.mnnit_fc.tournament.repo.TournamentGroupRepository;
import com.example.mnnit_fc.tournament.repo.TournamentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class PublicService {

    private final TournamentRepository tournamentRepository;
    private final TournamentGroupRepository groupRepository;
    private final TournamentAwardRepository awardRepository;
    private final TeamRepository teamRepository;
    private final TeamRosterRepository rosterRepository;
    private final MatchRepository matchRepository;
    private final MatchStatRepository statRepository;
    private final PlayerProfileRepository profileRepository;
    private final ViewMapper map;

    // Ongoing first, then upcoming, then finished; newest first inside each.
    private static int statusRank(String status) {
        if (status == null) return 3;
        return switch (status) {
            case "ONGOING", "ACTIVE" -> 0;
            case "UPCOMING" -> 1;
            case "COMPLETED" -> 2;
            default -> 3;
        };
    }

    private static final Comparator<Tournament> TOURNAMENT_ORDER = Comparator
            .comparingInt((Tournament t) -> statusRank(t.getStatus()))
            .thenComparing(t -> Optional.ofNullable(t.getStartDate()).orElse(LocalDateTime.MIN), Comparator.reverseOrder());

    // ---------- Home ----------

    public Home home() {
        List<Tournament> tournaments = tournamentRepository.findAll().stream().sorted(TOURNAMENT_ORDER).toList();

        List<TournamentSummary> ongoing = tournaments.stream()
                .filter(t -> statusRank(t.getStatus()) == 0).map(map::summary).toList();
        List<TournamentSummary> upcoming = tournaments.stream()
                .filter(t -> statusRank(t.getStatus()) == 1).map(map::summary).toList();
        List<TournamentSummary> champions = tournaments.stream()
                .filter(t -> "COMPLETED".equals(t.getStatus()) && t.getChampion() != null)
                .sorted(Comparator.comparing((Tournament t) -> Optional.ofNullable(t.getEndDate()).orElse(LocalDateTime.MIN)).reversed())
                .map(map::summary).toList();

        List<MatchView> upcomingMatches = matchRepository.findUpcoming(LocalDateTime.now().minusHours(3), PageRequest.of(0, 6))
                .stream().map(map::match).toList();
        List<MatchView> recentResults = matchRepository.findByStatusOrderByMatchDateDesc(MatchStatus.COMPLETED, PageRequest.of(0, 6))
                .stream().map(map::match).toList();

        List<AwardView> recentAwards = awardRepository.findAll().stream()
                .sorted(Comparator.comparing(
                        (TournamentAward a) ->
                                Optional.ofNullable(a.getTournament().getEndDate()).orElse(LocalDateTime.MIN)).reversed()
                        .thenComparing(TournamentAward::getAwardId, Comparator.reverseOrder()))
                .limit(8).map(map::award).toList();

        List<PlayerCard> allPlayers = players();
        List<PlayerCard> topScorers = allPlayers.stream()
                .filter(p -> p.goals() > 0)
                .sorted(Comparator.comparingLong(PlayerCard::goals).reversed().thenComparing(PlayerCard::assists, Comparator.reverseOrder()))
                .limit(5).toList();

        List<Match> completed = matchRepository.findByStatusOrderByMatchDateDesc(MatchStatus.COMPLETED, Pageable.unpaged());
        long goals = completed.stream()
                .mapToLong(m -> Optional.ofNullable(m.getHomeScore()).orElse(0) + Optional.ofNullable(m.getAwayScore()).orElse(0))
                .sum();
        ClubCounts counts = new ClubCounts(allPlayers.size(), tournaments.size(), completed.size(), goals);

        return new Home(counts, ongoing, upcoming, upcomingMatches, recentResults, champions, recentAwards, topScorers);
    }

    // ---------- Tournaments ----------

    public List<TournamentSummary> tournaments() {
        return tournamentRepository.findAll().stream().sorted(TOURNAMENT_ORDER).map(map::summary).toList();
    }

    public TournamentDetail tournament(Long id) {
        Tournament t = tournamentRepository.findById(id)
                .orElseThrow(() -> new NotFoundException("Tournament not found: " + id));

        List<Team> teams = teamRepository.findByTournament_TournamentIdOrderByTeamNameAsc(id);
        List<TournamentGroup> groups = groupRepository.findByTournament_TournamentIdOrderByGroupNameAsc(id);
        List<Match> matches = matchRepository.findByTournament_TournamentIdOrderByMatchDateAsc(id);
        List<TeamRoster> rosters = rosterRepository.findByTeam_Tournament_TournamentId(id);

        // Which group each team is in (a team sits in at most one group per tournament)
        Map<Long, TournamentGroup> groupOfTeam = new HashMap<>();
        for (TournamentGroup g : groups) {
            for (Team team : Optional.ofNullable(g.getTeams()).orElse(List.of())) {
                groupOfTeam.put(team.getTeamId(), g);
            }
        }

        Map<Long, List<PlayerRef>> playersByTeam = rosters.stream().collect(Collectors.groupingBy(
                r -> r.getTeam().getTeamId(),
                Collectors.mapping(r -> map.player(r.getPlayer()), Collectors.toList())));

        List<TeamView> teamViews = teams.stream().map(team -> {
            TournamentGroup g = groupOfTeam.get(team.getTeamId());
            List<PlayerRef> players = new ArrayList<>(playersByTeam.getOrDefault(team.getTeamId(), List.of()));
            players.sort(Comparator.comparing(PlayerRef::jerseyNumber, Comparator.nullsLast(Comparator.naturalOrder())));
            return new TeamView(team.getTeamId(), team.getTeamName(),
                    g == null ? null : g.getGroupId(), g == null ? null : g.getGroupName(), players);
        }).toList();

        List<GroupView> groupViews = groups.stream()
                .map(g -> new GroupView(g.getGroupId(), g.getGroupName(), standings(g, matches)))
                .toList();

        List<AwardView> awards = awardRepository.findByTournament_TournamentId(id).stream().map(map::award).toList();

        // Top scorers in this tournament, with the team they played for
        Map<Long, String> teamOfPlayer = rosters.stream().collect(Collectors.toMap(
                r -> r.getPlayer().getProfileId(), r -> r.getTeam().getTeamName(), (a, b) -> a));
        Map<Long, List<MatchStat>> statsByPlayer = statRepository.findByMatch_Tournament_TournamentId(id).stream()
                .collect(Collectors.groupingBy(s -> s.getPlayer().getProfileId()));
        List<ScorerView> scorers = statsByPlayer.values().stream()
                .map(lines -> {
                    PlayerProfile p = lines.get(0).getPlayer();
                    int goals = lines.stream().mapToInt(s -> Optional.ofNullable(s.getGoals()).orElse(0)).sum();
                    int assists = lines.stream().mapToInt(s -> Optional.ofNullable(s.getAssists()).orElse(0)).sum();
                    return new ScorerView(map.player(p), teamOfPlayer.get(p.getProfileId()), lines.size(), goals, assists);
                })
                .filter(s -> s.goals() > 0 || s.assists() > 0)
                .sorted(Comparator.comparingInt(ScorerView::goals).reversed()
                        .thenComparing(ScorerView::assists, Comparator.reverseOrder())
                        .thenComparing(s -> s.player().name()))
                .limit(10)
                .toList();

        return new TournamentDetail(map.summary(t), groupViews, teamViews,
                matches.stream().map(map::match).toList(), awards, scorers);
    }

    /** League table from completed group-stage matches: 3 points a win, 1 a draw. */
    private List<StandingRow> standings(TournamentGroup group, List<Match> matches) {
        Map<Long, int[]> rows = new LinkedHashMap<>(); // P W D L GF GA
        Map<Long, Team> teams = new HashMap<>();
        for (Team team : Optional.ofNullable(group.getTeams()).orElse(List.of())) {
            rows.put(team.getTeamId(), new int[6]);
            teams.put(team.getTeamId(), team);
        }
        for (Match m : matches) {
            if (m.getStatus() != MatchStatus.COMPLETED || m.getGroup() == null
                    || !m.getGroup().getGroupId().equals(group.getGroupId())
                    || m.getHomeScore() == null || m.getAwayScore() == null) continue;
            int[] home = rows.get(m.getHomeTeam().getTeamId());
            int[] away = rows.get(m.getAwayTeam().getTeamId());
            if (home == null || away == null) continue;
            int hs = m.getHomeScore(), as = m.getAwayScore();
            home[0]++; away[0]++;
            home[4] += hs; home[5] += as;
            away[4] += as; away[5] += hs;
            if (hs > as) { home[1]++; away[3]++; }
            else if (hs < as) { away[1]++; home[3]++; }
            else { home[2]++; away[2]++; }
        }
        return rows.entrySet().stream()
                .map(e -> {
                    int[] r = e.getValue();
                    return new StandingRow(map.team(teams.get(e.getKey())), r[0], r[1], r[2], r[3], r[4], r[5], r[4] - r[5], r[1] * 3 + r[2]);
                })
                .sorted(Comparator.comparingInt(StandingRow::points).reversed()
                        .thenComparing(StandingRow::goalDifference, Comparator.reverseOrder())
                        .thenComparing(StandingRow::goalsFor, Comparator.reverseOrder())
                        .thenComparing(r -> r.team().name()))
                .toList();
    }

    // ---------- Players ----------

    public List<PlayerCard> players() {
        Map<Long, long[]> totals = new HashMap<>();
        for (Object[] row : statRepository.careerTotals()) {
            totals.put((Long) row[0], new long[]{((Number) row[1]).longValue(), ((Number) row[2]).longValue(), ((Number) row[3]).longValue()});
        }
        return profileRepository.findAll().stream()
                .filter(PublicService::isPublic)
                .map(p -> card(p, totals.getOrDefault(p.getProfileId(), new long[3])))
                .sorted(Comparator.comparing(PlayerCard::name, String.CASE_INSENSITIVE_ORDER))
                .toList();
    }

    public PlayerDetail player(Long profileId) {
        PlayerProfile p = profileRepository.findById(profileId)
                .filter(PublicService::isPublic)
                .orElseThrow(() -> new NotFoundException("Player not found: " + profileId));

        List<MatchStat> lines = statRepository.findByPlayer_ProfileId(profileId);
        long goals = lines.stream().mapToLong(s -> Optional.ofNullable(s.getGoals()).orElse(0)).sum();
        long assists = lines.stream().mapToLong(s -> Optional.ofNullable(s.getAssists()).orElse(0)).sum();
        int yellows = lines.stream().mapToInt(s -> Optional.ofNullable(s.getYellowCards()).orElse(0)).sum();
        int reds = lines.stream().mapToInt(s -> Optional.ofNullable(s.getRedCards()).orElse(0)).sum();

        List<AwardView> awards = awardRepository.findByPlayer_ProfileId(profileId).stream().map(map::award).toList();

        List<PlayerTournament> tournaments = rosterRepository.findByPlayer_ProfileId(profileId).stream()
                .map(r -> {
                    Tournament t = r.getTeam().getTournament();
                    boolean won = t.getChampion() != null && t.getChampion().getTeamId().equals(r.getTeam().getTeamId());
                    return new PlayerTournament(t.getTournamentId(), t.getName(), t.getStatus(), r.getTeam().getTeamName(), won);
                })
                .toList();

        return new PlayerDetail(card(p, new long[]{lines.size(), goals, assists}), yellows, reds, awards, tournaments);
    }

    // Sign-ups still waiting for approval stay off the public site. Profiles without an account (alumni) are shown.
    private static boolean isPublic(PlayerProfile p) {
        return p.getUser() == null || Boolean.TRUE.equals(p.getUser().getIsApproved());
    }

    private PlayerCard card(PlayerProfile p, long[] totals) {
        User u = p.getUser();
        return new PlayerCard(
                p.getProfileId(),
                p.getPlayerName(),
                p.getPosition() == null ? null : p.getPosition().name(),
                p.getJerseyNumber(),
                p.getPreferredFoot() == null ? null : p.getPreferredFoot().name(),
                p.getSquadStatus() == null ? null : p.getSquadStatus().name(),
                u == null || u.getAcademicBranch() == null ? null : u.getAcademicBranch().name(),
                u == null ? null : u.getGraduationYear(),
                totals[0], totals[1], totals[2]
        );
    }

    // ---------- Awards ----------

    public List<AwardView> awards() {
        return awardRepository.findAll().stream()
                .sorted(Comparator.comparing(
                        (TournamentAward a) ->
                                Optional.ofNullable(a.getTournament().getEndDate()).orElse(LocalDateTime.MIN)).reversed())
                .map(map::award)
                .toList();
    }
}
