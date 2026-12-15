package com.example.mnnit_fc.match.repo;

import com.example.mnnit_fc.core.enums.MatchStatus;
import com.example.mnnit_fc.match.entity.Match;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface MatchRepository extends JpaRepository<Match, Long> {

    List<Match> findByTournament_TournamentIdOrderByMatchDateAsc(Long tournamentId);

    List<Match> findByStatusOrderByMatchDateDesc(MatchStatus status, Pageable pageable);

    long countByTournament_TournamentId(Long tournamentId);

    long countByTournament_TournamentIdAndStatus(Long tournamentId, MatchStatus status);

    long countByStatus(MatchStatus status);

    @Query("SELECT COUNT(m) > 0 FROM Match m WHERE m.homeTeam.teamId = :teamId OR m.awayTeam.teamId = :teamId")
    boolean existsByTeam(@Param("teamId") Long teamId);

    // Live matches (whatever their date), then fixtures kicking off from now on (or with no date yet)
    @Query("""
        SELECT m FROM Match m
        WHERE m.status = com.example.mnnit_fc.core.enums.MatchStatus.LIVE
           OR ((m.status IS NULL OR m.status = com.example.mnnit_fc.core.enums.MatchStatus.SCHEDULED)
               AND (m.matchDate IS NULL OR m.matchDate >= :from))
        ORDER BY CASE WHEN m.status = com.example.mnnit_fc.core.enums.MatchStatus.LIVE THEN 0 ELSE 1 END,
                 m.matchDate ASC NULLS LAST
        """)
    List<Match> findUpcoming(@Param("from") LocalDateTime from, Pageable pageable);
}
