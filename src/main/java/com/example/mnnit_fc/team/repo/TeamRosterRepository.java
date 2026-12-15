package com.example.mnnit_fc.team.repo;

import com.example.mnnit_fc.team.entity.TeamRoster;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface TeamRosterRepository extends JpaRepository<TeamRoster, Long> {

    List<TeamRoster> findByTeam_TeamId(Long teamId);

    List<TeamRoster> findByTeam_Tournament_TournamentId(Long tournamentId);

    List<TeamRoster> findByPlayer_ProfileId(Long profileId);

    Optional<TeamRoster> findByTeam_TeamIdAndPlayer_ProfileId(Long teamId, Long profileId);

    // A player can only be on one team per tournament
    boolean existsByTeam_Tournament_TournamentIdAndPlayer_ProfileId(Long tournamentId, Long profileId);
}
