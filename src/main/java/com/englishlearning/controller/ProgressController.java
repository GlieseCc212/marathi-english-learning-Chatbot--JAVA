package com.englishlearning.controller;

import com.englishlearning.model.Progress;
import com.englishlearning.model.PracticedPhrase;
import com.englishlearning.service.ProgressService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

    @Autowired
    private ProgressService progressService;

    @PostMapping("/record")
    public ResponseEntity<Progress> recordProgress(@RequestBody Map<String, Object> request) {
        try {
            String sessionType = (String) request.get("sessionType");
            String difficulty = (String) request.get("difficulty");
            int accuracy = ((Number) request.get("accuracy")).intValue();
            int duration = ((Number) request.get("duration")).intValue();

            Progress progress = progressService.recordSession(sessionType, difficulty, accuracy, duration);
            return ResponseEntity.ok(progress);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @PostMapping("/phrases/record")
    public ResponseEntity<PracticedPhrase> recordPracticedPhrase(@RequestBody Map<String, Object> request) {
        try {
            String targetPhrase = (String) request.get("targetPhrase");
            String spokenPhrase = (String) request.get("spokenPhrase");
            int accuracy = ((Number) request.get("accuracy")).intValue();
            String difficulty = (String) request.get("difficulty");

            PracticedPhrase phrase = progressService.recordPracticedPhrase(
                targetPhrase, spokenPhrase, accuracy, difficulty);
            return ResponseEntity.ok(phrase);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/stats/{sessionType}")
    public ResponseEntity<Map<String, Object>> getStats(
            @PathVariable String sessionType,
            @RequestParam(defaultValue = "7") int days) {
        try {
            Map<String, Object> stats = progressService.getProgressStats(sessionType, days);
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/phrases/recent")
    public ResponseEntity<List<PracticedPhrase>> getRecentPhrases() {
        try {
            List<PracticedPhrase> phrases = progressService.getRecentPhrases();
            return ResponseEntity.ok(phrases);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/phrases/stats/{difficulty}")
    public ResponseEntity<Map<String, Object>> getPhraseStats(@PathVariable String difficulty) {
        try {
            Map<String, Object> stats = progressService.getPhraseStats(difficulty);
            return ResponseEntity.ok(stats);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }
} 