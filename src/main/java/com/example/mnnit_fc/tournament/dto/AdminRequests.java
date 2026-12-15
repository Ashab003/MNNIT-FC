package com.example.mnnit_fc.tournament.dto;

import com.example.mnnit_fc.core.enums.MatchStatus;
import com.example.mnnit_fc.core.enums.Position;
import com.example.mnnit_fc.core.enums.PreferredFoot;
import com.example.mnnit_fc.core.enums.SquadStatus;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;

import java.time.LocalDateTime;
import java.util.List;

/** Request bodies for the admin tournament / match / player tools. */
public final class AdminRequests {

    private AdminRequests() {
    }

    public record TournamentRequest(
            @NotBlank(message = "Tournament name is required") String name,
            @NotBlank @Pattern(regexp = "UPCOMING|ONGOING|COMPLETED", message = "Status must be UPCOMING, ONGOING or COMPLETED") String status,
            LocalDateTime startDate,
            LocalDateTime endDate,
            Long championTeamId
    ) {
    }

    public record GroupRequest(@NotBlank(message = "Group name is required") String name) {
    }

    public record TeamRequest(@NotBlank(message = "Team name is required") String name, Long groupId) {
    }

    /** Move a team into a group, or out of all groups when groupId is null. */
    public record TeamGroupRequest(Long groupId) {
    }

    public record RosterRequest(@NotNull(message = "Player is required") Long profileId) {
    }

    public record MatchRequest(
            @NotNull(message = "Home team is required") Long homeTeamId,
            @NotNull(message = "Away team is required") Long awayTeamId,
            LocalDateTime matchDate,
            @NotBlank @Pattern(regexp = "GROUP_STAGE|KNOCKOUT", message = "Stage must be GROUP_STAGE or KNOCKOUT") String stage,
            Long groupId,
            String knockoutRound
    ) {
    }

    public record PlayerStatRequest(
            @NotNull Long profileId,
            @Min(0) int goals,
            @Min(0) int assists,
            @Min(0) int yellowCards,
            @Min(0) @Max(1) int redCards,
            @Min(0) @Max(200) Integer minutesPlayed
    ) {
    }

    /** Score + status, and the full list of player stat lines (replaces any saved before). */
    public record MatchResultRequest(
            @Min(0) Integer homeScore,
            @Min(0) Integer awayScore,
            @NotNull(message = "Status is required") MatchStatus status,
            @Valid List<PlayerStatRequest> stats
    ) {
    }

    public record AwardRequest(
            @NotBlank(message = "Award name is required") String awardName,
            @NotNull(message = "Player is required") Long profileId
    ) {
    }

    /** A player profile without a login, e.g. an alumnus for past tournaments or a guest player. */
    public record CreateProfileRequest(
            @NotBlank(message = "Registration number is required") String registrationNumber,
            @NotBlank(message = "Name is required") String playerName,
            @NotNull(message = "Position is required") Position position,
            @NotNull(message = "Preferred foot is required") PreferredFoot preferredFoot,
            @Min(1) @Max(99) Integer jerseyNumber,
            @NotNull(message = "Squad status is required") SquadStatus squadStatus
    ) {
    }

    /** Admin's view of a profile: includes registration number and whether it has a login. */
    public record AdminPlayer(
            Long id,
            String registrationNumber,
            String name,
            String position,
            Integer jerseyNumber,
            String squadStatus,
            boolean hasAccount,
            boolean approved
    ) {
    }
}
