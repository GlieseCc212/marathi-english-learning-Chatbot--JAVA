package com.englishlearning.repository;

import com.englishlearning.model.PracticedPhrase;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface PracticedPhraseRepository extends JpaRepository<PracticedPhrase, Long> {
    
    // Find phrases by difficulty level
    List<PracticedPhrase> findByDifficultyOrderByPracticeDateDesc(String difficulty);
    
    // Find phrases practiced within a date range
    List<PracticedPhrase> findByPracticeDateBetweenOrderByPracticeDateDesc(
        LocalDateTime startDate, LocalDateTime endDate);
    
    // Get average accuracy for phrases by difficulty
    @Query("SELECT AVG(p.accuracy) FROM PracticedPhrase p WHERE p.difficulty = ?1")
    Double getAverageAccuracyByDifficulty(String difficulty);
    
    // Get most recently practiced phrases
    List<PracticedPhrase> findTop10ByOrderByPracticeDateDesc();
} 