package com.englishlearning.repository;

import com.englishlearning.model.AccentPracticeResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AccentPracticeRepository extends JpaRepository<AccentPracticeResult, Long> {
    
    // Find all results ordered by date
    List<AccentPracticeResult> findAllByOrderByPracticeDateDesc();
    
    // Find results between dates
    List<AccentPracticeResult> findByPracticeDateBetweenOrderByPracticeDateAsc(
        LocalDateTime startDate, LocalDateTime endDate);
    
    // Get average accuracy by date range
    @Query("SELECT AVG(a.accuracy) FROM AccentPracticeResult a WHERE a.practiceDate BETWEEN ?1 AND ?2 GROUP BY DATE(a.practiceDate)")
    List<Double> getAverageAccuracyByDateRange(LocalDateTime startDate, LocalDateTime endDate);
    
    // Get daily practice counts
    @Query("SELECT COUNT(a) FROM AccentPracticeResult a WHERE a.practiceDate BETWEEN ?1 AND ?2 GROUP BY DATE(a.practiceDate)")
    List<Long> getDailyPracticeCounts(LocalDateTime startDate, LocalDateTime endDate);
} 