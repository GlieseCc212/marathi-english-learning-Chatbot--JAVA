package com.englishlearning.repository;

import com.englishlearning.model.Progress;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface ProgressRepository extends JpaRepository<Progress, Long> {
    
    // Find progress by session type and date range
    List<Progress> findBySessionTypeAndPracticeDateBetweenOrderByPracticeDateAsc(
        String sessionType, LocalDateTime startDate, LocalDateTime endDate);
    
    // Get average accuracy by session type for last N days
    @Query("SELECT AVG(p.accuracy) FROM Progress p WHERE p.sessionType = ?1 AND p.practiceDate >= ?2")
    Double getAverageAccuracyForPeriod(String sessionType, LocalDateTime startDate);
    
    // Get total practice time by session type for last N days
    @Query("SELECT SUM(p.practiceTimeSeconds) FROM Progress p WHERE p.sessionType = ?1 AND p.practiceDate >= ?2")
    Integer getTotalPracticeTimeForPeriod(String sessionType, LocalDateTime startDate);
    
    // Get daily practice statistics
    @Query("SELECT DATE(p.practiceDate) as date, " +
           "SUM(p.practiceTimeSeconds) as totalTime, " +
           "AVG(p.accuracy) as avgAccuracy " +
           "FROM Progress p " +
           "WHERE p.sessionType = ?1 AND p.practiceDate >= ?2 " +
           "GROUP BY DATE(p.practiceDate) " +
           "ORDER BY date ASC")
    List<Object[]> getDailyStatistics(String sessionType, LocalDateTime startDate);
} 