package com.example.mnnit_fc.practice;

import com.example.mnnit_fc.practice.repo.AttendanceRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class PracticeService {
    private final AttendanceRepository attendanceRepository;

    // Share of the player's recorded sessions they attended, 0–100, one decimal place.
    // Returns 0 when no attendance has been recorded for them yet.
    public double practicePercentage(Long playerId) {
        long recorded = attendanceRepository.countByPlayer_ProfileId(playerId);
        if (recorded == 0) {
            return 0.0;
        }
        long present = attendanceRepository.totalAttendance(playerId);
        return Math.round(present * 1000.0 / recorded) / 10.0;
    }
}
