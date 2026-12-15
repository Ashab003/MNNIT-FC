package com.example.mnnit_fc.team.repo;

import com.example.mnnit_fc.team.entity.Team;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface TeamRepository extends JpaRepository<Team, Long> {

    List<Team> findByTournament_TournamentIdOrderByTeamNameAsc(Long tournamentId);

    long countByTournament_TournamentId(Long tournamentId);
}
