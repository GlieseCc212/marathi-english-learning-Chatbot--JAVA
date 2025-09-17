package com.englishlearning.service;

import com.englishlearning.model.Progress;
import com.englishlearning.model.PracticedPhrase;
import com.englishlearning.repository.ProgressRepository;
import com.englishlearning.repository.PracticedPhraseRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Service
public class ProgressService {

    @Autowired
    private ProgressRepository progressRepository;

    @Autowired
    private PracticedPhraseRepository practicedPhraseRepository;

    public Progress saveProgress(Progress progress) {
        return progressRepository.save(progress);
    }

    public PracticedPhrase savePracticedPhrase(PracticedPhrase phrase) {
        return practicedPhraseRepository.save(phrase);
    }

    public Map<String, Object> getProgressStats(String sessionType, int days) {
        LocalDateTime startDate = LocalDateTime.now().minus(days, ChronoUnit.DAYS);
        Map<String, Object> stats = new HashMap<>();

        // Get average accuracy
        Double avgAccuracy = progressRepository.getAverageAccuracyForPeriod(sessionType, startDate);
        stats.put("averageAccuracy", avgAccuracy != null ? Math.round(avgAccuracy * 10.0) / 10.0 : 0.0);

        // Get total practice time
        Integer totalTime = progressRepository.getTotalPracticeTimeForPeriod(sessionType, startDate);
        stats.put("totalPracticeTime", totalTime != null ? totalTime : 0);

        // Get daily statistics
        List<Object[]> dailyStats = progressRepository.getDailyStatistics(sessionType, startDate);
        Map<String, Object> dailyData = new HashMap<>();
        
        for (Object[] stat : dailyStats) {
            Map<String, Object> dayStats = new HashMap<>();
            dayStats.put("totalTime", stat[1]);
            dayStats.put("avgAccuracy", stat[2] != null ? Math.round((Double) stat[2] * 10.0) / 10.0 : 0.0);
            dailyData.put(stat[0].toString(), dayStats);
        }
        stats.put("dailyStats", dailyData);

        // Add recent phrases data
        List<PracticedPhrase> recentPhrases = practicedPhraseRepository.findTop10ByOrderByPracticeDateDesc();
        stats.put("recentPhrases", recentPhrases);

        return stats;
    }

    public Progress recordSession(String sessionType, String difficulty, int accuracy, int durationSeconds) {
        Progress progress = new Progress();
        progress.setSessionType(sessionType);
        progress.setDifficulty(difficulty);
        progress.setAccuracy(accuracy);
        progress.setPracticeTimeSeconds(durationSeconds);
        progress.setPracticeDate(LocalDateTime.now());
        return saveProgress(progress);
    }

    public PracticedPhrase recordPracticedPhrase(String targetPhrase, String spokenPhrase, 
                                                int accuracy, String difficulty) {
        PracticedPhrase phrase = new PracticedPhrase();
        phrase.setTargetPhrase(targetPhrase);
        phrase.setSpokenPhrase(spokenPhrase);
        phrase.setAccuracy(accuracy);
        phrase.setDifficulty(difficulty);
        return savePracticedPhrase(phrase);
    }

    public List<PracticedPhrase> getRecentPhrases() {
        return practicedPhraseRepository.findTop10ByOrderByPracticeDateDesc();
    }

    public Map<String, Object> getPhraseStats(String difficulty) {
        Map<String, Object> stats = new HashMap<>();
        Double avgAccuracy = practicedPhraseRepository.getAverageAccuracyByDifficulty(difficulty);
        List<PracticedPhrase> recentPhrases = practicedPhraseRepository.findByDifficultyOrderByPracticeDateDesc(difficulty);
        
        stats.put("averageAccuracy", avgAccuracy != null ? Math.round(avgAccuracy * 10.0) / 10.0 : 0.0);
        stats.put("recentPhrases", recentPhrases);
        
        return stats;
    }
} 