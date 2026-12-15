package com.example.mnnit_fc.tournament.repo;

import com.example.mnnit_fc.tournament.entity.TournamentAward;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TournamentAwardRepository extends JpaRepository<TournamentAward, Long> {

    List<TournamentAward> findByTournament_TournamentId(Long tournamentId);

    List<TournamentAward> findByPlayer_ProfileId(Long profileId);

    long countByTournament_TournamentId(Long tournamentId);
}
