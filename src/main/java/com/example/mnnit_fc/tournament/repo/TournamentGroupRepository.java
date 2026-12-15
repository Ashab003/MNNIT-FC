package com.example.mnnit_fc.tournament.repo;

import com.example.mnnit_fc.tournament.entity.TournamentGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TournamentGroupRepository extends JpaRepository<TournamentGroup, Long> {

    List<TournamentGroup> findByTournament_TournamentIdOrderByGroupNameAsc(Long tournamentId);
}
